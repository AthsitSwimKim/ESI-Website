<?php
declare(strict_types=1);
namespace Esi\Admin;

use PDO;

/** Customer credentials have their own namespace and one-ticket authorization scope. */
final class TicketAccess
{
    public function __construct(private PDO $pdo, private array $config) {}
    public static function token(): string { return rtrim(strtr(base64_encode(random_bytes(32)), '+/', '-_'), '='); }
    public function cookieName(string $id): string { return substr($this->config['cookie_name'], 0, 40) . '_ticket_' . $id; }
    public function csrf(string $token): string { return hash_hmac('sha256', 'ticket-session-csrf:' . $token, $this->config['internal_key']); }
    public function anonymousCookie(string $token, ?int $issuedAt = null): string
    {
        $value = $token . '.' . ($issuedAt ?? time());
        return $value . '.' . hash_hmac('sha256', 'ticket-anonymous-csrf:' . $value, $this->config['internal_key']);
    }
    public function anonymous(?string $value): ?string
    {
        if ($value === null || !preg_match('/^([A-Za-z0-9_-]{43})\.(\d{10})\.([a-f0-9]{64})$/D', $value, $m)
            || (int) $m[2] < time() - 900 || (int) $m[2] > time() + 30) return null;
        return hash_equals($this->anonymousCookie($m[1], (int) $m[2]), $value) ? $m[1] : null;
    }
    private function one(string $sql, array $values): ?array
    {
        $q = $this->pdo->prepare($sql); $q->execute($values); return $q->fetch() ?: null;
    }
    public function session(string $ticketId, ?string $token, bool $lock = false): ?array
    {
        if ($token === null || !preg_match('/^[A-Za-z0-9_-]{43}$/D', $token)) return null;
        $row = $this->one('SELECT s.*,t.access_version AS current_access_version FROM ticket_customer_sessions s JOIN service_tickets t ON t.id=s.ticket_id WHERE s.ticket_id=? AND s.session_token_hash=?' . ($lock ? ' FOR UPDATE' : ''), [$ticketId, hash('sha256', $token, true)]);
        if ($row === null || $row['revoked_at'] !== null || (int) $row['access_version'] !== (int) $row['current_access_version']
            || strtotime($row['expires_at'] . ' UTC') <= time() || strtotime($row['last_seen_at'] . ' UTC') + ($this->config['ticket_idle_timeout'] ?? 86400) <= time()
            || !hash_equals($row['csrf_token_hash'], hash('sha256', $this->csrf($token), true))) return null;
        if (strtotime($row['last_seen_at'] . ' UTC') + 60 <= time()) {
            $q = $this->pdo->prepare('UPDATE ticket_customer_sessions SET last_seen_at=? WHERE id=? AND revoked_at IS NULL');
            $q->execute([gmdate('Y-m-d H:i:s'), $row['id']]);
        }
        return ['ticketId' => (string) $row['ticket_id'], 'id' => (string) $row['id'], 'csrfToken' => $this->csrf($token)];
    }
    public function exchange(string $token): array
    {
        if (!preg_match('/^[A-Za-z0-9_-]{43}$/D', $token)) throw new TicketError('ACCESS_UNAVAILABLE', 401);
        $hash = hash('sha256', $token, true);
        $candidate = $this->one('SELECT ticket_id FROM ticket_access_tokens WHERE token_hash=?', [$hash]);
        if ($candidate === null) throw new TicketError('ACCESS_UNAVAILABLE', 401);
        $this->pdo->beginTransaction();
        try {
            $ticket = $this->one('SELECT * FROM service_tickets WHERE id=? FOR UPDATE', [$candidate['ticket_id']]);
            $grant = $this->one('SELECT a.*,o.last_error_code AS origin_code FROM ticket_access_tokens a JOIN ticket_notification_outbox o ON o.id=a.outbox_id AND o.ticket_id=a.ticket_id WHERE a.token_hash=? AND a.ticket_id=? FOR UPDATE', [$hash, $candidate['ticket_id']]);
            if ($ticket === null || $grant === null || $grant['used_at'] !== null || $grant['revoked_at'] !== null
                || strtotime($grant['expires_at'] . ' UTC') <= time() || (int) $grant['access_version'] !== (int) $ticket['access_version']
                || strcasecmp($grant['recipient_email'], $ticket['contact_email']) !== 0) throw new TicketError('ACCESS_UNAVAILABLE', 401);
            $now = gmdate('Y-m-d H:i:s');
            $expires = time() + ($this->config['ticket_session_ttl'] ?? 604800);
            $sessionToken = self::token(); $csrf = $this->csrf($sessionToken);
            $q = $this->pdo->prepare('INSERT INTO ticket_customer_sessions (ticket_id,access_token_id,session_token_hash,csrf_token_hash,access_version,created_at,last_seen_at,expires_at) VALUES (?,?,?,?,?,?,?,?)');
            $q->execute([$ticket['id'], $grant['id'], hash('sha256', $sessionToken, true), hash('sha256', $csrf, true), $ticket['access_version'], $now, $now, gmdate('Y-m-d H:i:s', $expires)]);
            $q = $this->pdo->prepare('UPDATE ticket_access_tokens SET used_at=? WHERE id=? AND used_at IS NULL'); $q->execute([$now, $grant['id']]);
            // An Admin-issued bearer link authorizes access but does not prove mailbox ownership.
            if ($grant['origin_code'] !== 'MANUAL_LINK') {
                $q = $this->pdo->prepare('UPDATE service_tickets SET contact_verified_at=COALESCE(contact_verified_at,?) WHERE id=?'); $q->execute([$now, $ticket['id']]);
            }
            $this->pdo->commit();
            return ['ticketId' => (string) $ticket['id'], 'reference' => TicketService::reference($ticket), 'token' => $sessionToken, 'csrfToken' => $csrf, 'expires' => $expires];
        } catch (\Throwable $error) { if ($this->pdo->inTransaction()) $this->pdo->rollBack(); throw $error; }
    }
}

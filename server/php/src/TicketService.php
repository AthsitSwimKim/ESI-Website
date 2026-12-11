<?php
declare(strict_types=1);
namespace Esi\Admin;

use PDO;
use Throwable;

require_once __DIR__ . '/TicketFiles.php';
require_once __DIR__ . '/TicketAccess.php';

/** Business commands lock the Ticket first; SQL never exposes private DTOs to customers. */
final class TicketService
{
    private TicketFiles $files;
    private array $createdFiles = [];
    public function __construct(private PDO $pdo, private array $config) { $this->files = new TicketFiles($config); }
    public static function reference(array $ticket): string { return 'ST-' . $ticket['ticket_year'] . '-' . str_pad((string) $ticket['id'], 6, '0', STR_PAD_LEFT); }
    public static function parseReference(string $reference): array
    {
        if (!preg_match('/^ST-(20[0-9]{2})-([0-9]{6,20})$/D', $reference, $m)) throw new TicketError('NOT_FOUND', 404);
        $id = ltrim($m[2], '0');
        if ($id === '' || strlen($id) > 20 || (strlen($id) === 20 && strcmp($id, '18446744073709551615') > 0)) throw new TicketError('NOT_FOUND', 404);
        return [$m[1], $id];
    }
    public static function text(mixed $value, int $max, bool $required = true, bool $multiline = false): string
    {
        if (!is_string($value) || !preg_match('//u', $value)) throw new TicketError('INVALID_REQUEST');
        $value = trim(str_replace(["\r\n", "\r"], "\n", $value));
        if (($required && $value === '') || preg_match_all('/./us', $value) > $max
            || preg_match($multiline ? '/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/' : '/[\x00-\x1f\x7f]/', $value)) throw new TicketError('INVALID_REQUEST');
        return $value;
    }
    private static function key(mixed $value): string
    {
        if (!is_string($value) || !preg_match('/^[A-Za-z0-9_-]{16,128}$/D', $value)) throw new TicketError('INVALID_REQUEST');
        return hash('sha256', $value, true);
    }
    private function rows(string $sql, array $args = []): array { $q = $this->pdo->prepare($sql); $q->execute($args); return $q->fetchAll(); }
    private function one(string $sql, array $args = []): ?array { return $this->rows($sql, $args)[0] ?? null; }
    private function run(string $sql, array $args = []): void { $q = $this->pdo->prepare($sql); $q->execute($args); }
    private function insert(string $table, array $values): string
    {
        $this->run('INSERT INTO ' . $table . ' (`' . implode('`,`', array_keys($values)) . '`) VALUES (' . implode(',', array_fill(0, count($values), '?')) . ')', array_values($values));
        return $this->pdo->lastInsertId();
    }
    private function transaction(callable $action): mixed
    {
        for ($attempt = 0; ; $attempt++) {
            $this->createdFiles = [];
            $this->pdo->beginTransaction();
            $commitStarted = false;
            try { $result = $action(); $commitStarted = true; $this->pdo->commit(); $this->createdFiles = []; return $result; }
            catch (Throwable $error) {
                $rolledBack = false;
                try { if ($this->pdo->inTransaction()) { $this->pdo->rollBack(); $rolledBack = !$commitStarted; } } catch (Throwable) { /* Unknown outcome: retain files. */ }
                if (!$commitStarted && $error instanceof \PDOException && ($error->errorInfo[1] ?? 0) === 1213) $rolledBack = true;
                // If COMMIT's network acknowledgement is lost, its outcome is unknown.
                // Keep files for reconciliation rather than delete possibly committed data.
                if ($rolledBack) foreach ($this->createdFiles as $key) { try { $this->files->discard($key); } catch (Throwable) {} }
                $this->createdFiles = [];
                // A same-key concurrent intake can deadlock on an absent-key gap lock in
                // MySQL 5.5. Retry the whole rolled-back command, never an individual write.
                if ($rolledBack && $error instanceof \PDOException && in_array($error->errorInfo[1] ?? 0, [1205, 1213], true) && $attempt < 2) { usleep(random_int(20000, 60000)); continue; }
                throw $error;
            }
        }
    }
    private function fingerprint(array $body, array $files): string
    {
        return hash('sha256', json_encode([$body, array_map(fn($f) => [$f['name'], bin2hex($f['sha256']), $f['size'], $f['width'], $f['height']], $files)], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE), true);
    }
    private function ticket(string $id, bool $lock = false): array
    {
        if (!preg_match('/^[1-9][0-9]{0,19}$/D', $id)) throw new TicketError('NOT_FOUND', 404);
        return $this->one('SELECT * FROM service_tickets WHERE id=?' . ($lock ? ' FOR UPDATE' : ''), [$id]) ?? throw new TicketError('NOT_FOUND', 404);
    }
    private function byReference(string $reference, bool $lock = false): array
    {
        [$year, $id] = self::parseReference($reference);
        $ticket = $this->ticket($id, $lock);
        if ((string) $ticket['ticket_year'] !== $year || self::reference($ticket) !== $reference) throw new TicketError('NOT_FOUND', 404);
        return $ticket;
    }
    private function adminScope(array $ticket, array $actor): void
    {
        if (!isset($actor['id']) || !in_array($actor['role'] ?? '', ['admin', 'editor'], true)) throw new TicketError('FORBIDDEN', 403);
        if ($actor['role'] === 'editor' && (string) ($ticket['assigned_to'] ?? '') !== (string) $actor['id']) throw new TicketError('NOT_FOUND', 404);
    }
    private function receipt(string $id, string $key, string $fingerprint): ?array
    {
        $event = $this->one('SELECT id,message_id,request_fingerprint FROM ticket_events WHERE ticket_id=? AND request_key_hash=?', [$id, $key]);
        if ($event !== null && !hash_equals($event['request_fingerprint'], $fingerprint)) throw new TicketError('REQUEST_CONFLICT', 409);
        return $event;
    }
    private function event(array $ticket, string $type, string $actorKind, ?int $actorId, string $key, string $fp, array $details = [], ?string $messageId = null): string
    {
        $actor = $actorId === null ? null : $this->one('SELECT display_name FROM admin_users WHERE id=?', [$actorId]);
        return $this->insert('ticket_events', ['ticket_id' => $ticket['id'], 'message_id' => $messageId, 'actor_kind' => $actorKind, 'actor_admin_id' => $actorId, 'actor_name_snapshot' => $actor['display_name'] ?? $ticket['contact_name'],
            'event_type' => $type, 'details_json' => json_encode($details, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE), 'request_key_hash' => $key, 'request_fingerprint' => $fp, 'created_at' => gmdate('Y-m-d H:i:s')]);
    }
    private function attach(string $id, ?string $messageId, array $files, ?int $actorId): void
    {
        foreach ($files as $file) {
            $key = $this->files->store($file); $this->createdFiles[] = $key;
            $this->insert('ticket_attachments', ['ticket_id' => $id, 'message_id' => $messageId, 'storage_key' => $key, 'original_name' => $file['name'], 'mime_type' => $file['mime'],
                'byte_size' => $file['size'], 'pixel_width' => $file['width'], 'pixel_height' => $file['height'], 'sha256' => $file['sha256'], 'uploaded_by_admin_id' => $actorId, 'file_state' => 'ready', 'created_at' => gmdate('Y-m-d H:i:s')]);
        }
    }
    private function notification(array $ticket, string $eventId, ?string $messageId, string $template, string $kind = 'customer', ?string $email = null, bool $manual = false): string
    {
        $email ??= $kind === 'customer' ? $ticket['contact_email'] : ($this->config['ticket_team_email'] ?? '');
        if (!is_string($email) || !filter_var($email, FILTER_VALIDATE_EMAIL)) return '';
        $now = gmdate('Y-m-d H:i:s');
        return $this->insert('ticket_notification_outbox', ['ticket_id' => $ticket['id'], 'event_id' => $eventId, 'message_id' => $messageId, 'recipient_kind' => $kind,
            'recipient_email' => $email, 'recipient_access_version' => $kind === 'customer' ? $ticket['access_version'] : null, 'template_code' => $template,
            'dedupe_hash' => hash('sha256', $eventId . ':' . $kind . ':' . strtolower($email) . ':' . $template, true), 'delivery_state' => $manual ? 'cancelled' : 'pending',
            'attempts' => $manual ? 1 : 0, 'available_at' => $now, 'access_deadline_at' => $kind === 'customer' ? gmdate('Y-m-d H:i:s', time() + ($this->config['ticket_link_ttl'] ?? 86400)) : null,
            'last_error_code' => $manual ? 'MANUAL_LINK' : null, 'created_at' => $now]);
    }
    public function intake(array $body, array $files): array
    {
        if (count($files) > 5 || (isset($body['website']) && $body['website'] !== '')) throw new TicketError('INVALID_REQUEST');
        $clean = [];
        foreach (['name' => 120, 'company' => 180, 'email' => 254, 'phone' => 40, 'site' => 180, 'subject' => 180, 'details' => 5000] as $field => $max) $clean[$field] = self::text($body[$field] ?? '', $max, $field !== 'site', $field === 'details');
        $clean['email'] = strtolower($clean['email']);
        if (!filter_var($clean['email'], FILTER_VALIDATE_EMAIL)) throw new TicketError('INVALID_REQUEST');
        $clean['system'] = self::text($body['system'] ?? '', 64);
        $clean['impact'] = self::text($body['impact'] ?? '', 20);
        if (!in_array($clean['system'], ['industrial-network', 'cctv-security', 'access-control', 'communication', 'paga', 'radio', 'video-wall', 'other'], true)
            || !in_array($clean['impact'], ['question', 'partial', 'unavailable'], true)) throw new TicketError('INVALID_REQUEST');
        $key = self::key($body['requestKey'] ?? null); $fp = $this->fingerprint($clean, $files);
        try {
            return $this->transaction(function () use ($clean, $files, $key, $fp): array {
                $existing = $this->one('SELECT * FROM service_tickets WHERE intake_key_hash=? FOR UPDATE', [$key]);
                if ($existing !== null) {
                    if (!hash_equals($existing['intake_fingerprint'], $fp)) throw new TicketError('REQUEST_CONFLICT', 409);
                    return ['reference' => self::reference($existing), 'notification' => 'disabled'];
                }
                $now = gmdate('Y-m-d H:i:s');
                $id = $this->insert('service_tickets', ['ticket_year' => (int) (new \DateTimeImmutable('now', new \DateTimeZone('Asia/Bangkok')))->format('Y'),
                    'contact_name' => $clean['name'], 'company_name' => $clean['company'], 'contact_email' => $clean['email'], 'contact_phone' => $clean['phone'], 'site_name' => $clean['site'] ?: null,
                    'system_slug' => $clean['system'], 'impact' => $clean['impact'], 'status' => 'new', 'subject' => $clean['subject'], 'description' => $clean['details'], 'access_version' => 1, 'lock_version' => 0,
                    'created_at' => $now, 'updated_at' => $now, 'last_public_activity_at' => $now, 'intake_key_hash' => $key, 'intake_fingerprint' => $fp]);
                $ticket = $this->ticket($id); $this->attach($id, null, $files, null);
                $event = $this->event($ticket, 'created', 'customer', null, $key, $fp);
                $this->notification($ticket, $event, null, 'ticket_received');
                $this->notification($ticket, $event, null, 'ticket_received', 'team');
                return ['reference' => self::reference($ticket), 'notification' => 'disabled'];
            });
        } catch (\PDOException $error) {
            // Concurrent insert with the same intake key may lose the unique-key race.
            if (($error->errorInfo[1] ?? null) !== 1062) throw $error;
            $existing = $this->one('SELECT * FROM service_tickets WHERE intake_key_hash=?', [$key]);
            if ($existing === null || !hash_equals($existing['intake_fingerprint'], $fp)) throw new TicketError('REQUEST_CONFLICT', 409);
            return ['reference' => self::reference($existing), 'notification' => 'disabled'];
        }
    }
    private function images(array $ticket, ?string $messageId, bool $customer): array
    {
        $rows = $this->rows('SELECT id,original_name,pixel_width,pixel_height FROM ticket_attachments WHERE ticket_id=? AND ' . ($messageId === null ? 'message_id IS NULL' : 'message_id=?') . ' AND file_state=? ORDER BY id', $messageId === null ? [$ticket['id'], 'ready'] : [$ticket['id'], $messageId, 'ready']);
        $prefix = $customer ? '/api/service-ticket/customer/' . self::reference($ticket) : '/api/admin/service-tickets/' . $ticket['id'];
        return array_map(fn($r) => ['id' => (string) $r['id'], 'name' => $r['original_name'], 'url' => $prefix . '/attachments/' . $r['id'], 'width' => (int) $r['pixel_width'], 'height' => (int) $r['pixel_height']], $rows);
    }
    private function messages(array $ticket, bool $customer): array
    {
        $rows = $this->rows("SELECT id,message_type,author_name_snapshot,body,created_at FROM ticket_messages WHERE ticket_id=? AND message_type IN ('customer_message','staff_reply') ORDER BY id", [$ticket['id']]);
        return array_map(fn($r) => ['id' => (string) $r['id'], 'author' => $r['message_type'] === 'customer_message' ? 'customer' : 'team', 'authorName' => $r['author_name_snapshot'], 'body' => $r['body'], 'createdAt' => self::iso($r['created_at']), 'images' => $this->images($ticket, (string) $r['id'], $customer)], $rows);
    }
    private static function iso(string $date): string { return str_replace(' ', 'T', $date) . 'Z'; }
    public function customerDetail(string $reference, string $token): array
    {
        $ticket = $this->byReference($reference); $access = new TicketAccess($this->pdo, $this->config);
        if ($access->session((string) $ticket['id'], $token) === null) throw new TicketError('ACCESS_REQUIRED', 401);
        return ['reference' => self::reference($ticket), 'subject' => $ticket['subject'], 'description' => $ticket['description'], 'status' => $ticket['status'], 'impact' => $ticket['impact'], 'system' => $ticket['system_slug'],
            'createdAt' => self::iso($ticket['created_at']), 'lastPublicActivityAt' => self::iso($ticket['last_public_activity_at']), 'contact' => ['name' => $ticket['contact_name'], 'company' => $ticket['company_name'], 'email' => $ticket['contact_email'], 'site' => $ticket['site_name'] ?? ''],
            'images' => $this->images($ticket, null, true), 'messages' => $this->messages($ticket, true)];
    }
    public function adminList(array $actor): array
    {
        if (!in_array($actor['role'] ?? '', ['admin', 'editor'], true)) throw new TicketError('FORBIDDEN', 403);
        $tickets = $this->rows('SELECT t.id,t.ticket_year,t.created_at,t.status,t.system_slug,t.impact,t.subject,t.lock_version,t.contact_name,t.company_name,t.contact_email,t.contact_phone,t.site_name,u.id AS assignee_id,u.display_name AS assignee_name FROM service_tickets t LEFT JOIN admin_users u ON u.id=t.assigned_to' . ($actor['role'] === 'editor' ? ' WHERE t.assigned_to=?' : '') . ' ORDER BY t.created_at DESC,t.id DESC', $actor['role'] === 'editor' ? [$actor['id']] : []);
        // Collection cards/filtering need summaries; history and attachments load from /:id.
        return ['tickets' => array_map(fn($t) => ['id' => (string) $t['id'], 'number' => self::reference($t), 'createdAt' => self::iso($t['created_at']), 'status' => $t['status'], 'system' => $t['system_slug'], 'impact' => $t['impact'], 'subject' => $t['subject'], 'details' => '', 'lockVersion' => (int) $t['lock_version'],
            'contact' => ['name' => $t['contact_name'], 'company' => $t['company_name'], 'email' => $t['contact_email'], 'phone' => $t['contact_phone'], 'site' => $t['site_name'] ?? ''],
            'assignee' => $t['assignee_id'] === null ? null : ['id' => (string) $t['assignee_id'], 'name' => $t['assignee_name']], 'images' => [], 'messages' => [], 'notes' => [], 'activity' => [], 'emailState' => 'disabled'], $tickets),
            'assignees' => array_map(fn($r) => ['id' => (string) $r['id'], 'name' => $r['display_name']], $this->rows('SELECT id,display_name FROM admin_users WHERE is_active=1 AND role IN (\'admin\',\'editor\')' . ($actor['role'] === 'editor' ? ' AND id=?' : '') . ' ORDER BY display_name', $actor['role'] === 'editor' ? [$actor['id']] : []))];
    }
    public function adminDetail(string $id, array $actor): array { $t = $this->ticket($id); $this->adminScope($t, $actor); return $this->adminDto($t); }
    private function adminDto(array $t): array
    {
        $assignee = $t['assigned_to'] === null ? null : $this->one('SELECT id,display_name FROM admin_users WHERE id=?', [$t['assigned_to']]);
        $notes = $this->rows("SELECT id,author_name_snapshot,body,created_at FROM ticket_messages WHERE ticket_id=? AND message_type='internal_note' ORDER BY id", [$t['id']]);
        $events = $this->rows('SELECT id,event_type,details_json,created_at,actor_name_snapshot AS display_name FROM ticket_events WHERE ticket_id=? ORDER BY id DESC', [$t['id']]);
        $mail = $this->one('SELECT delivery_state FROM ticket_notification_outbox WHERE ticket_id=? ORDER BY id DESC LIMIT 1', [$t['id']]);
        return ['id' => (string) $t['id'], 'number' => self::reference($t), 'createdAt' => self::iso($t['created_at']), 'status' => $t['status'], 'system' => $t['system_slug'], 'impact' => $t['impact'], 'subject' => $t['subject'], 'details' => $t['description'], 'lockVersion' => (int) $t['lock_version'],
            'contact' => ['name' => $t['contact_name'], 'company' => $t['company_name'], 'email' => $t['contact_email'], 'phone' => $t['contact_phone'], 'site' => $t['site_name'] ?? ''],
            'assignee' => $assignee === null ? null : ['id' => (string) $assignee['id'], 'name' => $assignee['display_name']], 'images' => $this->images($t, null, false), 'messages' => $this->messages($t, false),
            'notes' => array_map(fn($r) => ['id' => (string) $r['id'], 'author' => $r['author_name_snapshot'], 'body' => $r['body'], 'createdAt' => self::iso($r['created_at'])], $notes),
            'activity' => array_map(fn($r) => ['id' => (string) $r['id'], 'author' => $r['display_name'] ?? '', 'body' => $r['event_type'], 'createdAt' => self::iso($r['created_at']), 'type' => $r['event_type'], 'details' => json_decode($r['details_json'], true, 16, JSON_THROW_ON_ERROR)], $events), 'emailState' => 'disabled', 'notificationState' => $mail['delivery_state'] ?? null];
    }
    private function message(array $ticket, string $type, string $name, string $body, ?int $admin, string $key, string $fp): string
    {
        return $this->insert('ticket_messages', ['ticket_id' => $ticket['id'], 'message_type' => $type, 'author_admin_id' => $admin, 'author_name_snapshot' => $name, 'body' => $body,
            'request_key_hash' => hash('sha256', $key . ':' . $type, true), 'request_fingerprint' => $fp, 'created_at' => gmdate('Y-m-d H:i:s')]);
    }
    public function customerReply(string $reference, string $token, array $body, array $files): array
    {
        $text = self::text($body['body'] ?? '', 5000, false, true);
        if (($text === '' && $files === []) || count($files) > 5) throw new TicketError('INVALID_REQUEST');
        $key = self::key($body['requestKey'] ?? null); $fp = $this->fingerprint(['customer', $text], $files);
        $messageId = $this->transaction(function () use ($reference, $token, $text, $files, $key, $fp): string {
            $ticket = $this->byReference($reference, true);
            if ((new TicketAccess($this->pdo, $this->config))->session((string) $ticket['id'], $token, true) === null) throw new TicketError('ACCESS_REQUIRED', 401);
            $receipt = $this->receipt((string) $ticket['id'], $key, $fp);
            if ($receipt !== null) return (string) $receipt['message_id'];
            if ($ticket['status'] === 'closed') throw new TicketError('TICKET_CLOSED', 409);
            $message = $this->message($ticket, 'customer_message', $ticket['contact_name'], $text, null, $key, $fp);
            $this->attach((string) $ticket['id'], $message, $files, null);
            $status = $ticket['status'] === 'waiting_customer' ? 'in_progress' : $ticket['status']; $now = gmdate('Y-m-d H:i:s');
            $this->run('UPDATE service_tickets SET status=?,lock_version=lock_version+1,updated_at=?,last_public_activity_at=? WHERE id=?', [$status, $now, $now, $ticket['id']]);
            $event = $this->event($ticket, 'customer_replied', 'customer', null, $key, $fp, ['status' => ['before' => $ticket['status'], 'after' => $status]], $message);
            $this->notification($ticket, $event, $message, 'customer_replied', 'team');
            return $message;
        });
        return ['messageId' => $messageId, 'ticket' => $this->customerDetail($reference, $token)];
    }
    public function adminUpdate(string $id, array $actor, array $body, array $files): array
    {
        $key = self::key($body['requestKey'] ?? null);
        $public = self::text($body['publicReply'] ?? '', 5000, false, true);
        $note = self::text($body['internalNote'] ?? $body['note'] ?? '', 5000, false, true);
        $reason = self::text($body['reason'] ?? '', 1000, false, true);
        $status = $body['status'] ?? null; $assignee = $body['assigneeId'] ?? null;
        $impact = $body['impact'] ?? null;
        if (!is_int($body['lockVersion'] ?? null) || $body['lockVersion'] < 0 || !in_array($status, ['new', 'in_progress', 'waiting_customer', 'closed'], true)
            || ($assignee !== null && (!is_string($assignee) || !preg_match('/^[1-9][0-9]{0,9}$/D', $assignee)))
            || ($impact !== null && !in_array($impact, ['question', 'partial', 'unavailable'], true)) || count($files) > 5) throw new TicketError('INVALID_REQUEST');
        $fp = $this->fingerprint(['admin', (string) $actor['id'], $body['lockVersion'], $status, $assignee, $impact, $public, $note, $reason], $files);
        $this->transaction(function () use ($id, $actor, $body, $status, $assignee, $impact, $public, $note, $reason, $files, $key, $fp): void {
            $ticket = $this->ticket($id, true); $this->adminScope($ticket, $actor);
            if ($this->receipt($id, $key, $fp) !== null) return;
            if ((int) $ticket['lock_version'] !== $body['lockVersion']) throw new TicketError('VERSION_CONFLICT', 409);
            if ($actor['role'] !== 'admin' && (string) ($ticket['assigned_to'] ?? '') !== (string) ($assignee ?? '')) throw new TicketError('FORBIDDEN', 403);
            if ($assignee !== null && $this->one("SELECT id FROM admin_users WHERE id=? AND is_active=1 AND role IN ('admin','editor')", [$assignee]) === null) throw new TicketError('INVALID_ASSIGNEE');
            if ($status === 'closed' && $ticket['status'] !== 'closed' && $public === '') throw new TicketError('CLOSING_SUMMARY_REQUIRED');
            if ($ticket['status'] === 'closed' && $status !== 'closed' && ($status !== 'in_progress' || $reason === '')) throw new TicketError('REOPEN_REASON_REQUIRED');
            if ($ticket['status'] === 'closed' && $status === 'closed' && ($public !== '' || $files !== [])) throw new TicketError('TICKET_CLOSED', 409);
            if ($status === 'waiting_customer' && $ticket['status'] !== 'waiting_customer' && $public === '' && $files === []) throw new TicketError('PUBLIC_REPLY_REQUIRED');
            $nextImpact = $impact ?? $ticket['impact'];
            $changed = $ticket['status'] !== $status || (string) ($ticket['assigned_to'] ?? '') !== (string) ($assignee ?? '') || $ticket['impact'] !== $nextImpact;
            if (!$changed && $public === '' && $note === '' && $files === []) throw new TicketError('NO_CHANGES');
            $message = null;
            if ($public !== '' || $files !== []) {
                $message = $this->message($ticket, 'staff_reply', $actor['displayName'], $public, (int) $actor['id'], $key, $fp);
                $this->attach($id, $message, $files, (int) $actor['id']);
            }
            if ($note !== '') $this->message($ticket, 'internal_note', $actor['displayName'], $note, (int) $actor['id'], $key, $fp);
            $publicActivity = $message !== null || $ticket['status'] !== $status || $ticket['impact'] !== $nextImpact;
            $now = gmdate('Y-m-d H:i:s');
            $this->run('UPDATE service_tickets SET status=?,impact=?,assigned_to=?,lock_version=lock_version+1,updated_at=?,last_public_activity_at=?,closed_at=?,closed_by=? WHERE id=?',
                [$status, $nextImpact, $assignee, $now, $publicActivity ? $now : $ticket['last_public_activity_at'], $status === 'closed' ? ($ticket['closed_at'] ?? $now) : null,
                    $status === 'closed' ? ($ticket['closed_by'] ?? $actor['id']) : null, $id]);
            $details = ['status' => ['before' => $ticket['status'], 'after' => $status], 'impact' => ['before' => $ticket['impact'], 'after' => $nextImpact], 'assignee' => ['before' => $ticket['assigned_to'] === null ? null : (string) $ticket['assigned_to'], 'after' => $assignee]];
            if ($reason !== '') $details['reason'] = $reason;
            $event = $this->event($ticket, 'updated', 'admin', (int) $actor['id'], $key, $fp, $details, $message);
            if ($publicActivity) $this->notification($ticket, $event, $message, $status === 'closed' ? 'ticket_closed' : ($message !== null ? 'staff_replied' : 'ticket_updated'));
        });
        return $this->adminDetail($id, $actor);
    }
    public function manualAccessLink(string $id, array $actor, array $body): array
    {
        if (($actor['role'] ?? '') !== 'admin') throw new TicketError('FORBIDDEN', 403);
        $key = self::key($body['requestKey'] ?? null); $fp = $this->fingerprint(['manual_link', (string) $actor['id']], []);
        return $this->transaction(function () use ($id, $actor, $key, $fp): array {
            $ticket = $this->ticket($id, true); $this->adminScope($ticket, $actor);
            if ($this->receipt($id, $key, $fp) !== null) throw new TicketError('LINK_ALREADY_ISSUED', 409);
            $event = $this->event($ticket, 'access_link_created', 'admin', (int) $actor['id'], $key, $fp);
            $outbox = $this->notification($ticket, $event, null, 'access_link', 'customer', null, true);
            $token = TicketAccess::token(); $expires = gmdate('Y-m-d H:i:s', time() + ($this->config['ticket_link_ttl'] ?? 86400));
            $this->insert('ticket_access_tokens', ['ticket_id' => $id, 'outbox_id' => $outbox, 'attempt_no' => 1, 'token_hash' => hash('sha256', $token, true), 'recipient_email' => $ticket['contact_email'],
                'access_version' => $ticket['access_version'], 'created_at' => gmdate('Y-m-d H:i:s'), 'expires_at' => $expires]);
            return ['reference' => self::reference($ticket), 'token' => $token, 'expiresAt' => self::iso($expires)];
        });
    }
    public function revokeAccess(string $id, array $actor, array $body): void
    {
        if (($actor['role'] ?? '') !== 'admin') throw new TicketError('FORBIDDEN', 403);
        $key = self::key($body['requestKey'] ?? null); $fp = $this->fingerprint(['revoke', (string) $actor['id']], []);
        $this->transaction(function () use ($id, $actor, $key, $fp): void {
            $ticket = $this->ticket($id, true); $this->adminScope($ticket, $actor);
            if ($this->receipt($id, $key, $fp) !== null) return;
            $now = gmdate('Y-m-d H:i:s');
            $this->run('UPDATE service_tickets SET access_version=access_version+1 WHERE id=?', [$id]);
            $this->run('UPDATE ticket_access_tokens SET revoked_at=? WHERE ticket_id=? AND revoked_at IS NULL', [$now, $id]);
            $this->run('UPDATE ticket_customer_sessions SET revoked_at=? WHERE ticket_id=? AND revoked_at IS NULL', [$now, $id]);
            $this->run("UPDATE ticket_notification_outbox SET delivery_state='cancelled',lease_owner=NULL,locked_until=NULL,last_error_code='ACCESS_REVOKED' WHERE ticket_id=? AND recipient_kind='customer' AND delivery_state IN ('pending','processing')", [$id]);
            $this->event($ticket, 'access_revoked', 'admin', (int) $actor['id'], $key, $fp);
        });
    }
    public function requestLink(array $body): void
    {
        $reference = self::text($body['reference'] ?? '', 40); $email = strtolower(self::text($body['email'] ?? '', 254));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) return;
        try { $this->transaction(function () use ($reference, $email): void {
            $ticket = $this->byReference($reference, true);
            if (strcasecmp($ticket['contact_email'], $email) !== 0) return;
            $nonce = random_bytes(32); $event = $this->event($ticket, 'access_link_requested', 'customer', null, $nonce, hash('sha256', $nonce, true));
            $this->notification($ticket, $event, null, 'access_link');
        }); } catch (TicketError $error) { if ($error->errorCode !== 'NOT_FOUND') throw $error; }
    }
    /** Authorization precedes every byte read, including parent-message visibility. */
    public function attachment(string $id, string $attachmentId, ?array $actor, ?string $token): array
    {
        $ticket = $this->ticket($id);
        if ($actor !== null) $this->adminScope($ticket, $actor);
        elseif ($token === null || (new TicketAccess($this->pdo, $this->config))->session($id, $token) === null) throw new TicketError('ACCESS_REQUIRED', 401);
        $file = $this->one('SELECT a.*,m.message_type FROM ticket_attachments a LEFT JOIN ticket_messages m ON m.id=a.message_id AND m.ticket_id=a.ticket_id WHERE a.id=? AND a.ticket_id=?', [$attachmentId, $id]);
        if ($file === null || $file['file_state'] !== 'ready' || ($actor === null && $file['message_id'] !== null && !in_array($file['message_type'], ['customer_message', 'staff_reply'], true))) throw new TicketError('IMAGE_UNAVAILABLE', 404);
        $path = $this->files->path($file['storage_key']);
        if (filesize($path) !== (int) $file['byte_size'] || !hash_equals($file['sha256'], hash_file('sha256', $path, true))) throw new TicketError('IMAGE_UNAVAILABLE', 404);
        return ['path' => $path, 'mime' => $file['mime_type'], 'size' => (int) $file['byte_size']];
    }
}

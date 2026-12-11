<?php
declare(strict_types=1);

namespace Esi\Admin;

use PDO;
use RuntimeException;

function ticketSmtpSettings(array $mail): array
{
    foreach (['host', 'username', 'password', 'from_email', 'from_name', 'encryption'] as $key) {
        if (!is_string($mail[$key] ?? null) || trim($mail[$key]) === '' || preg_match('/[\x00-\x1f\x7f]/', $mail[$key])) {
            throw new RuntimeException('SMTP_SETTINGS_INCOMPLETE');
        }
    }
    $recipients = $mail['team_recipients'] ?? null;
    if (!preg_match('/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/iD', $mail['host'])
        || !is_int($mail['port'] ?? null) || $mail['port'] < 1 || $mail['port'] > 65535
        || !in_array($mail['encryption'], ['starttls', 'tls'], true)
        || !filter_var($mail['from_email'], FILTER_VALIDATE_EMAIL)
        || !is_array($recipients) || !array_is_list($recipients) || count($recipients) !== 1
        || !is_string($recipients[0]) || !filter_var($recipients[0], FILTER_VALIDATE_EMAIL)) {
        throw new RuntimeException('SMTP_SETTINGS_INVALID');
    }
    $scheme = $mail['encryption'] === 'tls' ? 'smtps' : 'smtp';
    $mail['url'] = $scheme . '://' . $mail['host'] . ':' . $mail['port'];
    return $mail;
}

function ticketTeamMailSettings(array $mail): array
{
    $transport = $mail['transport'] ?? 'smtp';
    if ($transport === 'smtp') return ticketSmtpSettings($mail);
    $sender = $mail['from_email'] ?? null;
    $name = $mail['from_name'] ?? null;
    if ($transport !== 'local'
        || !is_string($sender) || !preg_match('/^[a-z0-9][a-z0-9._+-]*@esi-th\.com$/iD', $sender)
        || ($mail['team_recipients'] ?? null) !== [$sender]
        || !is_string($name) || trim($name) === '' || preg_match('/[\x00-\x1f\x7f]/', $name)) {
        throw new RuntimeException('TICKET_LOCAL_MAIL_SETTINGS_INVALID');
    }
    return $mail;
}

/** Return an internal error code, or null after the mail transport accepts the message. */
function sendTicketTeamMail(array $mail, string $subject, string $body, string $messageKey, int $timeout = 25): ?string
{
    $from = $mail['from_email'];
    $to = $mail['team_recipients'][0];
    $messageId = '<esi-ticket-' . $messageKey . '@' . substr(strrchr($from, '@'), 1) . '>';
    $formattedFrom = '=?UTF-8?B?' . base64_encode($mail['from_name']) . '?= <' . $from . '>';
    $encodedSubject = '=?UTF-8?B?' . base64_encode($subject) . '?=';
    $encodedBody = chunk_split(base64_encode($body), 76, "\r\n");
    if (($mail['transport'] ?? 'smtp') === 'local') {
        if (PHP_OS_FAMILY !== 'Linux' || !function_exists('mail') || trim((string) ini_get('sendmail_path')) === '') {
            return 'LOCAL_MAIL_UNAVAILABLE';
        }
        // Local Sendmail accepts only the verified company mailbox as both sender and recipient.
        $headers = ['Date' => gmdate(DATE_RFC2822), 'Message-ID' => $messageId, 'From' => $formattedFrom,
            'MIME-Version' => '1.0', 'Content-Type' => 'text/plain; charset=UTF-8', 'Content-Transfer-Encoding' => 'base64'];
        return mail($to, $encodedSubject, $encodedBody, $headers, '-f' . $from) ? null : 'LOCAL_MAIL_REJECTED';
    }

    if (!extension_loaded('curl')) return 'PHP_CURL_SMTP_UNAVAILABLE';
    $message = implode("\r\n", [
        'Date: ' . gmdate(DATE_RFC2822),
        'Message-ID: ' . $messageId,
        'From: ' . $formattedFrom,
        'To: <' . $to . '>',
        'Subject: ' . $encodedSubject,
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: base64',
        '',
        $encodedBody,
    ]);

    $offset = 0;
    $connection = curl_init($mail['url']);
    if ($connection === false) return 'SMTP_CONFIGURATION_FAILED';
    try {
        $configured = curl_setopt_array($connection, [
            CURLOPT_USE_SSL => CURLUSESSL_ALL,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_SSL_VERIFYHOST => 2,
            CURLOPT_PROXY => '',
            CURLOPT_USERNAME => $mail['username'],
            CURLOPT_PASSWORD => $mail['password'],
            CURLOPT_CONNECTTIMEOUT => min(10, $timeout),
            CURLOPT_TIMEOUT => $timeout,
            CURLOPT_MAIL_FROM => '<' . $from . '>',
            CURLOPT_MAIL_RCPT => ['<' . $to . '>'],
            CURLOPT_UPLOAD => true,
            CURLOPT_READFUNCTION => static function ($connection, $stream, int $length) use ($message, &$offset): string {
                $part = substr($message, $offset, $length);
                $offset += strlen($part);
                return $part;
            },
            CURLOPT_INFILESIZE => strlen($message),
            CURLOPT_RETURNTRANSFER => true,
        ]);
        if (!$configured) return 'SMTP_CONFIGURATION_FAILED';
        $result = curl_exec($connection);
        $response = (int) curl_getinfo($connection, CURLINFO_RESPONSE_CODE);
        if ($result !== false && $response >= 200 && $response < 300) return null;
        if ($response >= 400 && $response < 600) return 'SMTP_REPLY_' . $response;
        return 'SMTP_TRANSPORT_' . curl_errno($connection);
    } finally {
        curl_close($connection);
    }
}

/** Process only new-ticket alerts for the configured team inbox. */
function processTicketTeamMail(PDO $pdo, string $recipient, string $enabledFrom, string $adminUrl, callable $send, ?string $ticketId = null, bool $manual = false): array
{
    $scope = "recipient_kind='team' AND template_code='ticket_received' AND recipient_email=? AND created_at>=?";
    $params = [$recipient, $enabledFrom];
    if ($ticketId !== null) {
        $scope .= ' AND ticket_id=?';
        $params[] = $ticketId;
    }
    $expired = $pdo->prepare("UPDATE ticket_notification_outbox SET delivery_state='failed',
        lease_owner=NULL, locked_until=NULL, last_error_code='LEASE_EXPIRED'
        WHERE $scope AND delivery_state='processing' AND locked_until<=UTC_TIMESTAMP() AND attempts>=5");
    $expired->execute($params);
    $available = '';
    if (!$manual) {
        // A freshly committed Ticket is ready even if the web and database clocks differ.
        $available = $ticketId === null
            ? ' AND available_at<=UTC_TIMESTAMP()'
            : ' AND (attempts=0 OR available_at<=UTC_TIMESTAMP())';
    }
    $claim = $pdo->prepare("UPDATE ticket_notification_outbox SET delivery_state='processing', attempts=attempts+1,
        lease_owner=?, locked_until=DATE_ADD(UTC_TIMESTAMP(), INTERVAL 90 SECOND)
        WHERE $scope AND attempts<5 AND ((delivery_state='pending'$available)
            OR (delivery_state='processing' AND locked_until<=UTC_TIMESTAMP())) ORDER BY id LIMIT 1");
    $load = $pdo->prepare("SELECT o.id, o.attempts, o.dedupe_hash, t.id AS ticket_id, t.ticket_year
        FROM ticket_notification_outbox o JOIN service_tickets t ON t.id=o.ticket_id
        WHERE o.lease_owner=? AND o.delivery_state='processing' AND o.locked_until>UTC_TIMESTAMP()");
    $settle = $pdo->prepare("UPDATE ticket_notification_outbox SET delivery_state=?,
        available_at=TIMESTAMPADD(SECOND, ?, UTC_TIMESTAMP()),
        accepted_at=CASE WHEN ? = 'accepted' THEN UTC_TIMESTAMP() ELSE NULL END,
        lease_owner=NULL, locked_until=NULL, last_error_code=? WHERE id=? AND attempts=?
        AND delivery_state='processing' AND lease_owner=? AND locked_until>UTC_TIMESTAMP()");
    $summary = ['accepted' => 0, 'retried' => 0, 'failed' => $expired->rowCount()];
    $limit = $ticketId === null ? 5 : 1;
    for ($index = 0; $index < $limit; $index++) {
        $lease = bin2hex(random_bytes(16));
        $claim->execute([$lease, ...$params]);
        if ($claim->rowCount() !== 1) break;
        $load->execute([$lease]);
        $job = $load->fetch(PDO::FETCH_ASSOC);
        $load->closeCursor();
        if (!$job) throw new RuntimeException('TICKET_MAIL_LEASE_LOST');

        $reference = 'ST-' . $job['ticket_year'] . '-' . str_pad((string) $job['ticket_id'], 6, '0', STR_PAD_LEFT);
        $error = $send(
            'ESI Service Ticket ใหม่ ' . $reference,
            "มีคำขอ Service Ticket ใหม่ หมายเลข $reference\r\nเปิดดูรายละเอียดใน Admin $adminUrl/" . $job['ticket_id'] . "\r\n",
            bin2hex($job['dedupe_hash']),
        );
        $attempt = (int) $job['attempts'];
        $state = $error === null ? 'accepted' : ($attempt >= 5 ? 'failed' : 'pending');
        $retryAfter = $state === 'pending' ? 60 * (2 ** ($attempt - 1)) : 0;
        $settle->execute([$state, $retryAfter, $state, $error, $job['id'], $attempt, $lease]);
        if ($settle->rowCount() !== 1) throw new RuntimeException('TICKET_MAIL_LEASE_LOST');
        $summary[$state === 'pending' ? 'retried' : $state]++;
    }
    return $summary;
}

function webTicketTeamMailSettings(array $config): ?array
{
    $configFile = getenv('ESI_ADMIN_CONFIG');
    if ($config['environment'] !== 'production' || !$configFile) return null;
    $path = dirname($configFile) . '/ticket-mail.php';
    if (!is_file($path)) return null;
    $mail = require $path;
    if (($mail['enabled'] ?? false) !== true) return null;
    $mail = ticketTeamMailSettings($mail);
    $recipient = $mail['team_recipients'][0];
    $from = $mail['deliver_from_utc'] ?? '';
    $start = is_string($from) ? \DateTimeImmutable::createFromFormat('!Y-m-d H:i:s', $from, new \DateTimeZone('UTC')) : false;
    if (!$start || $start->format('Y-m-d H:i:s') !== $from
        || (($mail['transport'] ?? 'smtp') === 'smtp' && strcasecmp($recipient, $config['ticket_team_email']) !== 0)) {
        throw new RuntimeException('TICKET_MAIL_SETTINGS_INVALID');
    }
    return $mail;
}

function ticketTeamMailStatus(PDO $pdo, array $mail, string $ticketId): ?array
{
    $statement = $pdo->prepare("SELECT delivery_state, attempts, locked_until<=UTC_TIMESTAMP() AS expired
        FROM ticket_notification_outbox WHERE ticket_id=? AND recipient_kind='team' AND template_code='ticket_received'
            AND recipient_email=? AND created_at>=? ORDER BY id DESC LIMIT 1");
    $statement->execute([$ticketId, $mail['team_recipients'][0], $mail['deliver_from_utc']]);
    $job = $statement->fetch(PDO::FETCH_ASSOC);
    if (!$job) return null;
    $status = $job['delivery_state'];
    if ($status === 'processing' && $job['expired']) $status = (int) $job['attempts'] < 5 ? 'pending' : 'failed';
    return ['state' => $status, 'canRetry' => $status === 'pending' && (int) $job['attempts'] < 5];
}

function sendWebTicketTeamMail(PDO $pdo, array $config, array $mail, string $ticketId, bool $manual): void
{
    processTicketTeamMail($pdo, $mail['team_recipients'][0], $mail['deliver_from_utc'],
        $config['allowed_origins'][0] . '/admin-portal-update/service-tickets',
        static fn (string $subject, string $body, string $key): ?string => sendTicketTeamMail($mail, $subject, $body, $key, 8),
        $ticketId, $manual);
}

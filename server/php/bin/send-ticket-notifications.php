<?php
declare(strict_types=1);

use function Esi\Admin\{connectDatabase, loadConfig, processTicketTeamMail, sendTicketTeamMail, ticketTeamMailSettings};

if (PHP_SAPI !== 'cli') { http_response_code(404); exit(1); }
ini_set('display_errors', '0');
require_once __DIR__ . '/../src/Config.php';
require_once __DIR__ . '/../src/Store.php';
require_once __DIR__ . '/../src/TicketTeamMail.php';

$mode = $argv[1] ?? 'run';
$root = dirname(__DIR__);
$stage = 'TICKET_MAIL_CONFIGURATION_ERROR';
try {
    if (!in_array($mode, ['check', 'test', 'run'], true)) throw new RuntimeException('TICKET_MAIL_COMMAND_INVALID');
    $mailFile = $argv[2] ?? $root . '/ticket-mail.php';
    $mail = is_file($mailFile) ? require $mailFile : ['enabled' => false];
    if ($mode === 'run' && ($mail['enabled'] ?? false) !== true) {
        echo "Ticket team mail is disabled.\n";
        exit;
    }
    $mail = ticketTeamMailSettings($mail);
    $smtp = ($mail['transport'] ?? 'smtp') === 'smtp';
    if ($smtp && (!extension_loaded('curl') || !in_array($mail['encryption'] === 'tls' ? 'smtps' : 'smtp', curl_version()['protocols'], true))) {
        $stage = 'PHP_CURL_SMTP_UNAVAILABLE';
        throw new RuntimeException($stage);
    }
    if ($mode === 'check') {
        echo "Mail settings are complete. No message sent.\n";
        exit;
    }
    if ($mode === 'test') {
        $stage = 'TICKET_MAIL_TEST_FAILED';
        $error = sendTicketTeamMail($mail, 'ทดสอบแจ้งเตือน ESI Service Ticket', "อีเมลทดสอบจากระบบ ESI Service Ticket\r\n", bin2hex(random_bytes(16)));
        if ($error !== null) { fwrite(STDERR, $error . "\n"); exit(1); }
        echo "Mail transport accepted the test message.\n";
        exit;
    }

    $stage = 'TICKET_MAIL_CONFIGURATION_ERROR';
    $from = $mail['deliver_from_utc'] ?? '';
    $start = is_string($from) ? DateTimeImmutable::createFromFormat('!Y-m-d H:i:s', $from, new DateTimeZone('UTC')) : false;
    if (!$start || $start->format('Y-m-d H:i:s') !== $from) throw new RuntimeException('TICKET_MAIL_START_REQUIRED');
    define('ESI_ADMIN_PUBLIC_ROOT', dirname($root) . '/httpdocs');
    $config = loadConfig($root . '/config.php');
    $recipient = $mail['team_recipients'][0];
    if ($config['environment'] !== 'production' || ($smtp && strcasecmp($recipient, $config['ticket_team_email']) !== 0)) {
        throw new RuntimeException('TICKET_MAIL_RECIPIENT_MISMATCH');
    }
    $stage = 'TICKET_MAIL_WORKER_ERROR';
    $summary = processTicketTeamMail(connectDatabase($config), $recipient, $from,
        $config['allowed_origins'][0] . '/admin-portal-update/service-tickets',
        static fn (string $subject, string $body, string $key): ?string => sendTicketTeamMail($mail, $subject, $body, $key));
    echo json_encode($summary, JSON_THROW_ON_ERROR), "\n";
    exit($summary['retried'] || $summary['failed'] ? 1 : 0);
} catch (Throwable) {
    fwrite(STDERR, $stage . "\n");
    exit(1);
}

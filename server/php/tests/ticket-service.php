<?php
declare(strict_types=1);
// Isolated CLI integration tests. This file is never routed by HTTP.
if (PHP_SAPI !== 'cli' || getenv('ESI_TICKET_TEST') !== '1') exit(1);
require_once __DIR__ . '/../src/Http.php';
require_once __DIR__ . '/../src/TicketService.php';
require_once __DIR__ . '/../src/TicketTeamMail.php';
use function Esi\Admin\{processTicketTeamMail, ticketTeamMailSettings};
use Esi\Admin\TicketService;
use Esi\Admin\TicketAccess;
use Esi\Admin\TicketFiles;
use Esi\Admin\TicketError;
use Esi\Admin\TicketRateLimiter;
$checks = 0;
function check(bool $value, string $label): void { global $checks; if (!$value) throw new RuntimeException('Check failed: ' . $label); $checks++; }
function fails(callable $operation, string $code): void {
    try { $operation(); throw new RuntimeException('Expected rejection: ' . $code); }
    catch (TicketError $error) { check($error->errorCode === $code, 'rejection ' . $code . ' got ' . $error->errorCode); }
}
function keyFor(string $value): string { return 'isolated-ticket-' . $value; }
/** Server commits successfully, but the caller cannot observe its acknowledgement. */
final class CommitAcknowledgementLostPdo extends PDO
{
    private bool $simulate = true;
    public function commit(): bool {
        $result = parent::commit();
        if ($this->simulate) { $this->simulate = false; throw new PDOException('TEST_COMMIT_ACK_LOST'); }
        return $result;
    }
}
final class FailAfterFileStagingPdo extends PDO
{
    public function prepare(string $query, array $options = []): PDOStatement|false {
        if (str_starts_with($query, 'INSERT INTO ticket_events ')) throw new RuntimeException('TEST_EVENT_FAILURE');
        return parent::prepare($query, $options);
    }
}
final class CountCollectionQueriesPdo extends PDO
{
    public int $selects = 0;
    public function prepare(string $query, array $options = []): PDOStatement|false {
        if (str_starts_with($query, 'SELECT ')) $this->selects++;
        return parent::prepare($query, $options);
    }
}
try {
    $config = \Esi\Admin\loadConfig();
    if ($config['environment'] !== 'development' || $config['database_target'] !== 'local' || $config['database_dsn_parts']['dbname'] !== 'esi_dev') throw new RuntimeException('Only isolated local esi_dev allowed');
    $pdo = \Esi\Admin\connectDatabase($config); $service = new TicketService($pdo, $config); $access = new TicketAccess($pdo, $config);
    $user = $pdo->query("SELECT id,display_name FROM admin_users WHERE username='esi_dev_admin'")->fetch();
    $admin = ['id' => (int) $user['id'], 'displayName' => $user['display_name'], 'role' => 'admin'];
    $mode = $argv[1] ?? 'checks';
    if ($mode === 'worker') {
        $fixture = json_decode(getenv('ESI_TICKET_RACE') ?: '', true, 32, JSON_THROW_ON_ERROR);
        try {
            if ($fixture['kind'] === 'intake') $result = $service->intake($fixture['draft'], []);
            elseif ($fixture['kind'] === 'reply') $result = $service->customerReply($fixture['reference'], $fixture['token'], ['body' => $fixture['body'], 'requestKey' => $fixture['key']], []);
            else $result = $service->adminUpdate($fixture['id'], $admin, ['lockVersion' => $fixture['version'], 'status' => $fixture['status'], 'assigneeId' => null, 'publicReply' => $fixture['body'], 'requestKey' => $fixture['key']], []);
            echo json_encode(['ok' => true, 'messageId' => $result['messageId'] ?? null, 'reference' => $result['reference'] ?? null], JSON_THROW_ON_ERROR);
        } catch (TicketError $error) { echo json_encode(['ok' => false, 'error' => $error->errorCode], JSON_THROW_ON_ERROR); }
        exit;
    }
    if ($mode === 'verify-race') {
        $fixture = json_decode(getenv('ESI_TICKET_RACE') ?: '', true, 32, JSON_THROW_ON_ERROR);
        $q = $pdo->prepare('SELECT COUNT(*) FROM ticket_messages WHERE ticket_id=? AND body=?'); $q->execute([$fixture['id'], 'Concurrent same-key reply']);
        check((int) $q->fetchColumn() === 1, 'same-key concurrent reply writes one message');
        $q = $pdo->prepare("SELECT COUNT(*) FROM ticket_events WHERE ticket_id=? AND event_type='customer_replied'"); $q->execute([$fixture['id']]);
        check((int) $q->fetchColumn() === 1, 'one concurrent receipt');
        $q = $pdo->prepare('SELECT COUNT(*) FROM service_tickets WHERE intake_key_hash=?'); $q->execute([hash('sha256', $fixture['intakeKey'], true)]);
        check((int) $q->fetchColumn() === 1, 'one concurrent intake');
        echo json_encode(['checks' => $checks], JSON_THROW_ON_ERROR); exit;
    }
    $draft = ['name' => 'ทดสอบลูกค้า 😀', 'company' => 'บริษัททดสอบในฐานแยก', 'email' => 'ticket-test@example.test', 'phone' => '000-000-0000', 'site' => '', 'system' => 'cctv-security', 'impact' => 'partial', 'subject' => 'Isolated integration test', 'details' => 'Plain text <script>must remain text</script>', 'requestKey' => keyFor('intake-main')];
    $file = TicketFiles::validate(dirname(__DIR__, 3) . '/public/images/solutions/cctv-security-1.webp', 'รูป CCTV.webp');
    check($file['width'] > 0 && $file['height'] > 0, 'real image decoding');
    $receipt = $service->intake($draft, [$file]); $ref = $receipt['reference']; [, $id] = TicketService::parseReference($ref);
    check(preg_match('/^ST-20[0-9]{2}-[0-9]{6,}$/D', $ref) === 1, 'reference shape');
    check($receipt['notification'] === 'disabled', 'mail disabled truthful');
    check($service->intake($draft, [$file]) === $receipt, 'intake idempotent');
    check((int) $pdo->query('SELECT COUNT(*) FROM service_tickets')->fetchColumn() === 1, 'one intake record');
    $lostPdo = new CommitAcknowledgementLostPdo($config['dsn'], $config['username'], $config['password'], \Esi\Admin\databasePdoOptions($config));
    \Esi\Admin\initializeDatabaseSession($lostPdo, $config);
    $lostService = new TicketService($lostPdo, $config);
    $lostDraft = [...$draft, 'requestKey' => keyFor('lost-commit')];
    try { $lostService->intake($lostDraft, [$file]); throw new RuntimeException('Check failed: lost acknowledgement must report retryable failure'); }
    catch (PDOException $error) { check($error->getMessage() === 'TEST_COMMIT_ACK_LOST', 'simulated acknowledgement failure observed'); }
    $q = $pdo->prepare('SELECT id FROM service_tickets WHERE intake_key_hash=?'); $q->execute([hash('sha256', $lostDraft['requestKey'], true)]); $committedId = (string) $q->fetchColumn();
    check($committedId !== '', 'unknown-outcome SQL record was committed');
    $lostDto = $service->adminDetail($committedId, $admin);
    check(count($lostDto['images']) === 1 && is_file($service->attachment($committedId, $lostDto['images'][0]['id'], $admin, null)['path']), 'committed attachment survives lost COMMIT acknowledgement');
    check($lostService->intake($lostDraft, [$file])['reference'] === $lostDto['number'], 'same-key retry recovers committed receipt');
    $q = $pdo->prepare('SELECT COUNT(*) FROM ticket_attachments WHERE ticket_id=?'); $q->execute([$committedId]); check((int) $q->fetchColumn() === 1, 'recovered receipt does not duplicate attachment');
    $failingPdo = new FailAfterFileStagingPdo($config['dsn'], $config['username'], $config['password'], \Esi\Admin\databasePdoOptions($config));
    \Esi\Admin\initializeDatabaseSession($failingPdo, $config);
    $storedBefore = count(glob($config['ticket_storage_directory'] . '/files/*') ?: []);
    try { (new TicketService($failingPdo, $config))->intake([...$draft, 'requestKey' => keyFor('rollback-files')], [$file]); throw new RuntimeException('Check failed: SQL failure expected'); }
    catch (RuntimeException $error) { check($error->getMessage() === 'TEST_EVENT_FAILURE', 'simulated receipt insert failure'); }
    check(count(glob($config['ticket_storage_directory'] . '/files/*') ?: []) === $storedBefore, 'confirmed rollback removes only newly staged files');
    $q = $pdo->prepare('SELECT COUNT(*) FROM service_tickets WHERE intake_key_hash=?'); $q->execute([hash('sha256', keyFor('rollback-files'), true)]); check((int) $q->fetchColumn() === 0, 'receipt failure rolls back whole intake');
    fails(fn() => $service->intake([...$draft, 'subject' => 'Different'], [$file]), 'REQUEST_CONFLICT');
    fails(fn() => $service->intake([...$draft, 'requestKey' => keyFor('bad-system'), 'system' => 'unknown'], []), 'INVALID_REQUEST');
    fails(fn() => $service->intake([...$draft, 'requestKey' => keyFor('bad-body'), 'details' => str_repeat('ก', 5001)], []), 'INVALID_REQUEST');
    fails(fn() => $service->intake([...$draft, 'requestKey' => keyFor('bad-null'), 'subject' => "bad\0value"], []), 'INVALID_REQUEST');
    $ticket = $service->adminDetail($id, $admin);
    check($ticket['lockVersion'] === 0 && count($ticket['images']) === 1, 'initial Admin DTO');
    check($ticket['contact']['name'] === $draft['name'], 'UTF8 Thai and emoji');
    check(!str_contains(json_encode($ticket, JSON_THROW_ON_ERROR), 'storage_key'), 'storage key not serialized');
    fails(fn() => $service->customerDetail($ref, TicketAccess::token()), 'ACCESS_REQUIRED');
    $imageId = $ticket['images'][0]['id']; $image = $service->attachment($id, $imageId, $admin, null);
    check(is_file($image['path']) && $image['mime'] === 'image/webp', 'private original accessible to Admin');
    $pdo->exec("INSERT INTO admin_users(username,display_name,password_hash,role,is_active,created_at,updated_at) VALUES('ticket_editor','Test Editor','unusable','editor',1,UTC_TIMESTAMP(),UTC_TIMESTAMP()),('ticket_other','Other Editor','unusable','editor',1,UTC_TIMESTAMP(),UTC_TIMESTAMP())");
    $editorId = (string) $pdo->query("SELECT id FROM admin_users WHERE username='ticket_editor'")->fetchColumn();
    $otherId = (string) $pdo->query("SELECT id FROM admin_users WHERE username='ticket_other'")->fetchColumn();
    $editor = ['id' => (int) $editorId, 'displayName' => 'Test Editor', 'role' => 'editor']; $other = ['id' => (int) $otherId, 'displayName' => 'Other Editor', 'role' => 'editor'];
    check($service->adminList($editor)['tickets'] === [], 'unassigned editor sees no tickets/counts');
    fails(fn() => $service->adminDetail($id, $editor), 'NOT_FOUND');
    $beforePublic = $pdo->query('SELECT last_public_activity_at FROM service_tickets WHERE id=' . $id)->fetchColumn();
    $ticket = $service->adminUpdate($id, $admin, ['lockVersion' => 0, 'status' => 'new', 'assigneeId' => $editorId, 'internalNote' => 'PRIVATE-INTERNAL-NOTE', 'requestKey' => keyFor('assign')], []);
    check($ticket['lockVersion'] === 1 && count($ticket['notes']) === 1, 'assign and internal note in one version');
    check($pdo->query('SELECT last_public_activity_at FROM service_tickets WHERE id=' . $id)->fetchColumn() === $beforePublic, 'private mutation does not change public time');
    check(count($service->adminList($editor)['tickets']) === 1 && $service->adminList($other)['tickets'] === [], 'editor scope and totals');
    check(count($service->adminList($editor)['assignees']) === 1, 'editor assignment choices restricted to self');
    $summaryPdo = new CountCollectionQueriesPdo($config['dsn'], $config['username'], $config['password'], \Esi\Admin\databasePdoOptions($config));
    \Esi\Admin\initializeDatabaseSession($summaryPdo, $config);
    $summary = (new TicketService($summaryPdo, $config))->adminList($admin);
    check($summaryPdo->selects <= 3, 'collection query count bounded independently of tickets');
    check(!str_contains(json_encode($summary, JSON_THROW_ON_ERROR), 'PRIVATE-INTERNAL-NOTE'), 'summary excludes message/history payload');
    fails(fn() => $service->adminUpdate($id, $editor, ['lockVersion' => 1, 'status' => 'new', 'assigneeId' => $otherId, 'requestKey' => keyFor('reassign')], []), 'FORBIDDEN');
    fails(fn() => $service->adminUpdate($id, $admin, ['lockVersion' => 0, 'status' => 'in_progress', 'assigneeId' => $editorId, 'requestKey' => keyFor('stale')], []), 'VERSION_CONFLICT');
    $changes = ['lockVersion' => 1, 'status' => 'waiting_customer', 'assigneeId' => $editorId, 'publicReply' => 'Please attach another picture.', 'internalNote' => 'SECOND-PRIVATE-NOTE', 'requestKey' => keyFor('staff-reply')];
    $ticket = $service->adminUpdate($id, $editor, $changes, []);
    check($ticket['lockVersion'] === 2 && count($ticket['messages']) === 1 && count($ticket['notes']) === 2, 'public and private messages atomic');
    check($service->adminUpdate($id, $editor, $changes, [])['lockVersion'] === 2, 'Admin retry does not duplicate');
    fails(fn() => $service->manualAccessLink($id, $editor, ['requestKey' => keyFor('forbid-link')]), 'FORBIDDEN');
    $link = $service->manualAccessLink($id, $admin, ['requestKey' => keyFor('manual-link')]);
    fails(fn() => $service->manualAccessLink($id, $admin, ['requestKey' => keyFor('manual-link')]), 'LINK_ALREADY_ISSUED');
    $session = $access->exchange($link['token']); $token = $session['token'];
    check($pdo->query('SELECT contact_verified_at FROM service_tickets WHERE id=' . $id)->fetchColumn() === null, 'manual link not mailbox proof');
    fails(fn() => $access->exchange($link['token']), 'ACCESS_UNAVAILABLE');
    check($access->session($id, $token)['csrfToken'] === $session['csrfToken'], 'stable session CSRF after reload');
    check($access->csrf($token) !== hash_hmac('sha256', 'session-csrf:' . $token, $config['internal_key']), 'customer CSRF namespace separate');
    $customer = $service->customerDetail($ref, $token);
    check(!str_contains(json_encode($customer, JSON_THROW_ON_ERROR), 'PRIVATE') && !isset($customer['lockVersion'], $customer['activity'], $customer['notes']), 'public DTO whitelist');
    check($service->attachment($id, $imageId, null, $token)['mime'] === 'image/webp', 'customer sees authorized initial image');
    // A private-note attachment exists in SQL but cannot pass the customer download boundary.
    $privateMessage = $pdo->query("SELECT id FROM ticket_messages WHERE ticket_id=$id AND message_type='internal_note' LIMIT 1")->fetchColumn();
    $privateKey = (new TicketFiles($config))->store($file);
    $q = $pdo->prepare('INSERT INTO ticket_attachments(ticket_id,message_id,storage_key,original_name,mime_type,byte_size,pixel_width,pixel_height,sha256,uploaded_by_admin_id,file_state,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,UTC_TIMESTAMP())');
    $q->execute([$id, $privateMessage, $privateKey, 'PRIVATE.webp', $file['mime'], $file['size'], $file['width'], $file['height'], $file['sha256'], $admin['id'], 'ready']); $privateImage = $pdo->lastInsertId();
    fails(fn() => $service->attachment($id, $privateImage, null, $token), 'IMAGE_UNAVAILABLE');
    check($service->attachment($id, $privateImage, $admin, null)['mime'] === 'image/webp', 'Admin may read internal-note image');
    $reply = ['body' => 'รูปเพิ่มเติมจากลูกค้า', 'requestKey' => keyFor('customer-reply')];
    $sent = $service->customerReply($ref, $token, $reply, [$file]);
    check($sent['ticket']['status'] === 'in_progress', 'waiting reply reopens work automatically');
    check($service->customerReply($ref, $token, $reply, [$file])['messageId'] === $sent['messageId'], 'customer reply idempotent');
    fails(fn() => $service->customerReply($ref, $token, [...$reply, 'body' => 'different'], [$file]), 'REQUEST_CONFLICT');
    $imageOnly = $service->customerReply($ref, $token, ['body' => '', 'requestKey' => keyFor('image-only')], [$file]);
    check($imageOnly['ticket']['messages'][2]['body'] === '' && count($imageOnly['ticket']['messages'][2]['images']) === 1, 'image-only reply');
    $otherReceipt = $service->intake([...$draft, 'requestKey' => keyFor('other-ticket')], [$file]); [, $otherTicketId] = TicketService::parseReference($otherReceipt['reference']);
    fails(fn() => $service->customerDetail($otherReceipt['reference'], $token), 'ACCESS_REQUIRED');
    $otherImage = $service->adminDetail($otherTicketId, $admin)['images'][0]['id'];
    fails(fn() => $service->attachment($id, $otherImage, null, $token), 'IMAGE_UNAVAILABLE');
    $ticket = $service->adminDetail($id, $admin);
    fails(fn() => $service->adminUpdate($id, $admin, ['lockVersion' => $ticket['lockVersion'], 'status' => 'closed', 'assigneeId' => $editorId, 'requestKey' => keyFor('no-summary')], []), 'CLOSING_SUMMARY_REQUIRED');
    $closed = $service->adminUpdate($id, $admin, ['lockVersion' => $ticket['lockVersion'], 'status' => 'closed', 'assigneeId' => $editorId, 'publicReply' => 'Resolution summary', 'requestKey' => keyFor('close')], []);
    fails(fn() => $service->customerReply($ref, $token, ['body' => 'after close', 'requestKey' => keyFor('after-close')], []), 'TICKET_CLOSED');
    fails(fn() => $service->adminUpdate($id, $admin, ['lockVersion' => $closed['lockVersion'], 'status' => 'in_progress', 'assigneeId' => $editorId, 'requestKey' => keyFor('reopen-no-reason')], []), 'REOPEN_REASON_REQUIRED');
    $service->adminUpdate($id, $admin, ['lockVersion' => $closed['lockVersion'], 'status' => 'in_progress', 'assigneeId' => $editorId, 'reason' => 'Additional work requested', 'requestKey' => keyFor('reopen')], []);
    $expires = gmdate('Y-m-d H:i:s', time() - 10); $q = $pdo->prepare('UPDATE ticket_customer_sessions SET expires_at=? WHERE ticket_id=?'); $q->execute([$expires, $id]);
    fails(fn() => $service->customerDetail($ref, $token), 'ACCESS_REQUIRED');
    $fresh = $access->exchange($service->manualAccessLink($id, $admin, ['requestKey' => keyFor('fresh-session')])['token']);
    $service->revokeAccess($id, $admin, ['requestKey' => keyFor('revoke')]); $service->revokeAccess($id, $admin, ['requestKey' => keyFor('revoke')]);
    fails(fn() => $service->customerDetail($ref, $fresh['token']), 'ACCESS_REQUIRED');
    check((int) $pdo->query("SELECT COUNT(*) FROM ticket_notification_outbox WHERE delivery_state='accepted'")->fetchColumn() === 0, 'no mail accepted/sent');
    check((int) $pdo->query("SELECT COUNT(*) FROM ticket_notification_outbox WHERE ticket_id=$id AND recipient_kind='customer' AND delivery_state IN ('pending','processing')")->fetchColumn() === 0, 'revoke cancels customer queue');
    $limiter = new TicketRateLimiter($config);
    for ($i = 0; $i < 5; $i++) $limiter->consume('intake', 'isolated-ip', 'rate@example.test');
    fails(fn() => $limiter->consume('intake', 'other-ip', 'rate@example.test'), 'RATE_LIMITED');
    fails(fn() => $limiter->consume('intake', 'another-ip', ' RATE@EXAMPLE.TEST '), 'RATE_LIMITED');
    $anonymous = TicketAccess::token(); $cookie = $access->anonymousCookie($anonymous);
    check($access->anonymous($cookie) === $anonymous && $access->anonymous($cookie . 'x') === null, 'anonymous CSRF integrity');
    check($access->anonymous($access->anonymousCookie($anonymous, time() - 901)) === null, 'anonymous expiry');

    $localAddress = 'ticket-qa@esi-th.com';
    $localSettings = ['transport' => 'local', 'from_email' => $localAddress, 'from_name' => 'ESI Ticket QA', 'team_recipients' => [$localAddress]];
    check(ticketTeamMailSettings($localSettings) === $localSettings, 'local mail uses one company mailbox without a password');
    try {
        ticketTeamMailSettings(array_replace($localSettings, ['team_recipients' => ['outside@example.test']]));
        $rejectsExternalLocalMail = false;
    } catch (RuntimeException $error) {
        $rejectsExternalLocalMail = $error->getMessage() === 'TICKET_LOCAL_MAIL_SETTINGS_INVALID';
    }
    check($rejectsExternalLocalMail, 'local mail rejects mismatched or external recipients');

    $teamAddress = 'team@example.test';
    $teamService = new TicketService($pdo, array_replace($config, ['ticket_team_email' => $teamAddress]));
    $old = $teamService->intake([...$draft, 'requestKey' => keyFor('mail-old')], []);
    [, $oldId] = TicketService::parseReference($old['reference']);
    $backdate = $pdo->prepare('UPDATE ticket_notification_outbox SET created_at=? WHERE ticket_id=?');
    $backdate->execute([gmdate('Y-m-d H:i:s', time() - 86400), $oldId]);
    $mailDraft = [...$draft, 'requestKey' => keyFor('mail-new')];
    $freshTicket = $teamService->intake($mailDraft, []);
    check($teamService->intake($mailDraft, []) === $freshTicket, 'repeated intake does not queue another notice');
    [, $mailTicketId] = TicketService::parseReference($freshTicket['reference']);
    $future = $pdo->prepare("UPDATE ticket_notification_outbox SET available_at=TIMESTAMPADD(MINUTE, 5, UTC_TIMESTAMP()) WHERE ticket_id=? AND recipient_kind='team'");
    $future->execute([$mailTicketId]);
    $cutoff = gmdate('Y-m-d H:i:s', time() - 10);
    $adminUrl = 'https://example.test/admin-portal-update/service-tickets';
    $messages = [];
    $sender = static function (string $subject, string $body, string $key) use (&$messages): ?string {
        $messages[] = [$subject, $body, $key];
        return count($messages) === 1 ? 'SMTP_REPLY_451' : null;
    };
    check(processTicketTeamMail($pdo, $teamAddress, $cutoff, $adminUrl, $sender, $mailTicketId) === ['accepted' => 0, 'retried' => 1, 'failed' => 0], 'a new web Ticket sends despite PHP clock leading the database');
    check(count($messages) === 1 && str_contains($messages[0][0], $freshTicket['reference'])
        && str_contains($messages[0][1], $adminUrl . '/' . $mailTicketId)
        && !str_contains($messages[0][1], $draft['email']), 'team alert has only the reference and Admin link');
    check(processTicketTeamMail($pdo, $teamAddress, $cutoff, $adminUrl, $sender, $mailTicketId) === ['accepted' => 0, 'retried' => 0, 'failed' => 0], 'web retry respects database-clock backoff');
    check(processTicketTeamMail($pdo, $teamAddress, $cutoff, $adminUrl, $sender, $otherTicketId, true) === ['accepted' => 0, 'retried' => 0, 'failed' => 0], 'manual retry only claims the specified Ticket');
    check(processTicketTeamMail($pdo, $teamAddress, $cutoff, $adminUrl, $sender, $mailTicketId, true) === ['accepted' => 1, 'retried' => 0, 'failed' => 0]
        && $messages[0][2] === $messages[1][2], 'manual retry can bypass backoff and delivers with the same message ID');
    check(processTicketTeamMail($pdo, $teamAddress, $cutoff, $adminUrl, $sender) === ['accepted' => 0, 'retried' => 0, 'failed' => 0]
        && count($messages) === 2, 'accepted alerts, old jobs and customer mail are not sent');

    // Return credentials only to this parent test process in memory; the runner never logs them.
    $raceReceipt = $service->intake([...$draft, 'requestKey' => keyFor('race-ticket')], []); [, $raceId] = TicketService::parseReference($raceReceipt['reference']);
    $raceSession = $access->exchange($service->manualAccessLink($raceId, $admin, ['requestKey' => keyFor('race-link')])['token']);
    echo json_encode(['checks' => $checks, 'draft' => $draft, 'race' => ['id' => $raceId, 'reference' => $raceReceipt['reference'], 'token' => $raceSession['token']]], JSON_THROW_ON_ERROR);
} catch (Throwable $error) {
    // Test-only labels are safe. Never print PDO messages, config, or secret values.
    fwrite(STDERR, 'Ticket service checks failed (' . get_class($error) . '): ' . ($error instanceof TicketError ? $error->errorCode : ($error instanceof RuntimeException && str_starts_with($error->getMessage(), 'Check failed:') ? $error->getMessage() : 'isolated test failure')) . "\n"); exit(1);
}

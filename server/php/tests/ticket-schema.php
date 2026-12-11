<?php
declare(strict_types=1);
require_once __DIR__ . '/../src/Config.php';
require_once __DIR__ . '/../src/Store.php';
require_once __DIR__ . '/../src/TicketSchema.php';
if (PHP_SAPI !== 'cli') exit(1);
$config = \Esi\Admin\loadConfig();
if ($config['database_target'] !== 'local' || $config['database_dsn_parts']['dbname'] !== 'esi_dev' || !str_contains(str_replace('\\', '/', $config['private_directory']), '/schema-tests/')) throw new RuntimeException('Isolated schema test only');
$pdo = \Esi\Admin\connectDatabase($config);
$sql = file_get_contents(dirname(__DIR__, 3) . '/database/005_service_ticket_schema.sql');
if (($argv[1] ?? '') === 'empty-fixture') {
    // This guarded disposable runtime may auto-install all tables on startup.
    // Reset only empty Ticket tables to exercise absent/partial migration paths.
    $tables = $pdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
    foreach (\Esi\Admin\TicketSchema::TABLES as $table) if (in_array($table, $tables, true) && (int)$pdo->query('SELECT COUNT(*) FROM `' . $table . '`')->fetchColumn() !== 0) throw new RuntimeException('Nonempty fixture must not be reset');
    foreach (array_reverse(\Esi\Admin\TicketSchema::TABLES) as $table) if (in_array($table, $tables, true)) $pdo->exec('DROP TABLE `' . $table . '`');
    echo "Only empty Ticket tables reset inside the isolated schema-tests runtime.\n";
    exit;
}
if (($argv[1] ?? '') === 'partial') {
    if (!preg_match('/CREATE TABLE `service_tickets` \(.*?\) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;/s', $sql, $m)) throw new RuntimeException('Source missing');
    $pdo->exec($m[0]);
    echo "Simulated interrupted additive migration: first table only.\n";
    exit;
}
if (($argv[1] ?? '') === 'drift') { $pdo->exec('ALTER TABLE service_tickets MODIFY contact_phone VARCHAR(41) NOT NULL'); echo "Isolated drift fixture applied.\n"; exit; }
$checks = 0;
function check(bool $condition, string $label): void { global $checks; if (!$condition) throw new RuntimeException($label); $checks++; }
function insert(string $table, array $values): string {
    global $pdo;
    $columns = implode(',', array_map(static fn ($key) => '`' . $key . '`', array_keys($values)));
    $statement = $pdo->prepare('INSERT INTO `' . $table . '` (' . $columns . ') VALUES (' . implode(',', array_fill(0, count($values), '?')) . ')');
    $statement->execute(array_values($values));
    return $pdo->lastInsertId();
}
function rejects(callable $action, string $label): void {
    try { $action(); } catch (PDOException $error) { check($error->getCode() === '23000', $label); return; }
    throw new RuntimeException('Expected ownership/unique rejection: ' . $label);
}
$schema = new \Esi\Admin\TicketSchema($pdo, $sql);
check($schema->inventory()['state'] === 'installed', 'All metadata exactly matches DDL');
$fk = $pdo->query("SELECT COUNT(*) FROM information_schema.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA=DATABASE() AND TABLE_NAME IN ('service_tickets','ticket_messages','ticket_attachments','ticket_events','ticket_notification_outbox','ticket_access_tokens','ticket_customer_sessions')")->fetchColumn();
check((int) $fk === 17, 'All seventeen foreign keys exist');
$now = '2026-11-16 00:00:00'; $hash = static fn ($value) => hash('sha256', $value, true);
$pdo->beginTransaction();
try {
    $ticket = ['ticket_year'=>2026,'contact_name'=>'ทดสอบ 🛠','company_name'=>'QA example','contact_email'=>'qa@example.test','contact_phone'=>'0000000000','system_slug'=>'other','impact'=>'partial','subject'=>'QA only','description'=>'ข้อมูลทดสอบ 🛠','created_at'=>$now,'updated_at'=>$now,'last_public_activity_at'=>$now,'intake_key_hash'=>$hash('intake-a'),'intake_fingerprint'=>$hash('payload-a')];
    $a=insert('service_tickets',$ticket);$b=insert('service_tickets',array_merge($ticket,['intake_key_hash'=>$hash('intake-b')]));
    check(is_string($a) && is_string($b), 'BIGINT IDs remain strings');
    check($pdo->query('SELECT contact_name FROM service_tickets WHERE id=' . $a)->fetchColumn() === 'ทดสอบ 🛠', 'Thai and supplementary-plane Unicode round trip');
    rejects(static fn()=>insert('service_tickets',$ticket),'Intake deduplication unique key');
    $message = ['ticket_id'=>$a,'message_type'=>'customer_message','author_name_snapshot'=>'QA example','body'=>'','request_key_hash'=>$hash('message'),'request_fingerprint'=>$hash('message-body'),'created_at'=>$now];
    $ma=insert('ticket_messages',$message);$mb=insert('ticket_messages',array_merge($message,['ticket_id'=>$b]));
    rejects(static fn()=>insert('ticket_messages',$message),'Message command key unique within ticket');
    $file=['ticket_id'=>$a,'message_id'=>$ma,'storage_key'=>'qa-only/private-key','original_name'=>'QA.png','mime_type'=>'image/png','byte_size'=>50,'pixel_width'=>1,'pixel_height'=>1,'sha256'=>$hash('file'),'created_at'=>$now];
    insert('ticket_attachments',$file);
    rejects(static fn()=>insert('ticket_attachments',array_merge($file,['storage_key'=>'qa-only/wrong-owner','message_id'=>$mb])),'Attachment cannot use a message from another ticket');
    insert('ticket_attachments',array_merge($file,['storage_key'=>'qa-only/initial','message_id'=>null]));
    check(true,'Initial attachments permit NULL message with independent ticket FK');
    rejects(static fn()=>insert('ticket_attachments',array_merge($file,['storage_key'=>'qa-only/nonexistent-ticket','ticket_id'=>'999999999999','message_id'=>null])),'NULL message cannot bypass ticket FK');
    $event=['ticket_id'=>$a,'message_id'=>$ma,'actor_kind'=>'customer','actor_name_snapshot'=>'QA example','event_type'=>'customer_replied','details_json'=>'{}','request_key_hash'=>$hash('event'),'request_fingerprint'=>$hash('event-body'),'created_at'=>$now];
    $ea=insert('ticket_events',$event);$eb=insert('ticket_events',array_merge($event,['ticket_id'=>$b,'message_id'=>$mb]));
    rejects(static fn()=>insert('ticket_events',array_merge($event,['request_key_hash'=>$hash('event-wrong'),'message_id'=>$mb])),'Event ownership');
    rejects(static fn()=>insert('ticket_events',$event),'Event receipt deduplication');
    $job=['ticket_id'=>$a,'event_id'=>$ea,'message_id'=>$ma,'recipient_kind'=>'customer','recipient_email'=>'qa@example.test','recipient_access_version'=>1,'template_code'=>'access_link','dedupe_hash'=>$hash('job'),'available_at'=>$now,'access_deadline_at'=>'2026-11-17 00:00:00','created_at'=>$now];
    $oa=insert('ticket_notification_outbox',$job);$ob=insert('ticket_notification_outbox',array_merge($job,['ticket_id'=>$b,'event_id'=>$eb,'message_id'=>$mb,'dedupe_hash'=>$hash('job-b')]));
    rejects(static fn()=>insert('ticket_notification_outbox',array_merge($job,['event_id'=>$eb,'dedupe_hash'=>$hash('job-wrong-event')])),'Outbox event ownership');
    rejects(static fn()=>insert('ticket_notification_outbox',array_merge($job,['message_id'=>$mb,'dedupe_hash'=>$hash('job-wrong-message')])),'Outbox message ownership');
    rejects(static fn()=>insert('ticket_notification_outbox',$job),'Outbox deduplication');
    $grant=['ticket_id'=>$a,'outbox_id'=>$oa,'attempt_no'=>1,'token_hash'=>$hash('grant'),'recipient_email'=>'qa@example.test','access_version'=>1,'created_at'=>$now,'expires_at'=>'2026-11-17 00:00:00'];
    $ga=insert('ticket_access_tokens',$grant);$gb=insert('ticket_access_tokens',array_merge($grant,['ticket_id'=>$b,'outbox_id'=>$ob,'token_hash'=>$hash('grant-b')]));
    rejects(static fn()=>insert('ticket_access_tokens',array_merge($grant,['outbox_id'=>$ob,'token_hash'=>$hash('grant-wrong')])),'Token outbox ownership');
    rejects(static fn()=>insert('ticket_access_tokens',array_merge($grant,['token_hash'=>$hash('grant-same-attempt')])),'One grant per outbox attempt');
    $session=['ticket_id'=>$a,'access_token_id'=>$ga,'session_token_hash'=>$hash('session'),'csrf_token_hash'=>$hash('csrf'),'access_version'=>1,'created_at'=>$now,'last_seen_at'=>$now,'expires_at'=>'2026-11-17 00:00:00'];
    insert('ticket_customer_sessions',$session);
    rejects(static fn()=>insert('ticket_customer_sessions',array_merge($session,['access_token_id'=>$gb,'session_token_hash'=>$hash('session-wrong')])),'Session token ownership');
    rejects(static fn()=>insert('ticket_customer_sessions',array_merge($session,['session_token_hash'=>$hash('session-duplicate')])),'Single-use grant session uniqueness');
    check((int)$pdo->query('SELECT OCTET_LENGTH(token_hash) FROM ticket_access_tokens WHERE id=' . $ga)->fetchColumn()===32,'Credential hash is binary SHA256');
    $pdo->rollBack();
} catch (Throwable $error) { if($pdo->inTransaction())$pdo->rollBack();throw $error; }
foreach (\Esi\Admin\TicketSchema::TABLES as $table) check((int)$pdo->query('SELECT COUNT(*) FROM `' . $table . '`')->fetchColumn()===0,'Fixture transaction leaves table empty');
echo json_encode(['checks'=>$checks,'result'=>'passed','isolated'=>true],JSON_THROW_ON_ERROR),"\n";

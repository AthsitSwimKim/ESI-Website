<?php
declare(strict_types=1);

// CLI only. No browser migration endpoint exists.
if (PHP_SAPI !== 'cli') { http_response_code(404); exit(1); }
require_once __DIR__ . '/../src/Config.php';
require_once __DIR__ . '/../src/Store.php';
require_once __DIR__ . '/../src/TicketSchema.php';

$created = []; $stage = 'configuration'; $journal = null; $lock = false; $pdo = null;
try {
    $mode = $argv[1] ?? 'check';
    $target = $argv[2] ?? '';
    $acknowledgedDatabase = $argv[3] ?? '';
    if (!in_array($mode, ['check','apply','resume'], true) || !in_array($target, ['local','chaiyo'], true)) throw new RuntimeException('ARGUMENTS_INVALID');
    $config = \Esi\Admin\loadConfig();
    if ($config['database_target'] !== $target) throw new RuntimeException('DATABASE_TARGET_MISMATCH');
    $expectedDatabase = $config['database_dsn_parts']['dbname'];
    if ($target === 'chaiyo' && ($expectedDatabase !== 'esithcom_website' || $config['database_dsn_parts']['host'] !== 'mysql-5.5.chaiyohosting.com' || $config['username'] !== 'esi_webapp')) throw new RuntimeException('DATABASE_TARGET_MISMATCH');
    if ($target === 'local' && ($config['environment'] !== 'development' || !preg_match('/^esi_(?:dev|ticket_test(?:_[a-z0-9]+)?)$/D', $expectedDatabase))) throw new RuntimeException('DATABASE_TARGET_MISMATCH');
    if ($mode !== 'check' && $acknowledgedDatabase !== $expectedDatabase) throw new RuntimeException('DATABASE_ACKNOWLEDGEMENT_REQUIRED');
    $stage = 'connection';
    $pdo = \Esi\Admin\connectDatabase($config);
    $metadata = $pdo->query('SELECT DATABASE() AS database_name,VERSION() AS server_version')->fetch(PDO::FETCH_ASSOC);
    if ($metadata['database_name'] !== $expectedDatabase) throw new RuntimeException('DATABASE_TARGET_MISMATCH');
    $schemaFile = dirname(__DIR__, 3) . '/database/005_service_ticket_schema.sql';
    $sql = file_get_contents($schemaFile);
    if ($sql === false) throw new RuntimeException('SCHEMA_SOURCE_INVALID');
    $schema = new \Esi\Admin\TicketSchema($pdo, $sql);
    $stage = 'preflight';
    if ($mode !== 'check') {
        $lockStatement = $pdo->prepare('SELECT GET_LOCK(?,5)');
        $lockStatement->execute(['esi:service-ticket-schema:' . $expectedDatabase]);
        $lock = (int) $lockStatement->fetchColumn() === 1;
        if (!$lock) throw new RuntimeException('SCHEMA_MIGRATION_BUSY');
    }
    $before = $schema->inventory();
    $createPermissions = array_fill_keys(\Esi\Admin\TicketSchema::TABLES, false);
    foreach ($pdo->query('SHOW GRANTS FOR CURRENT_USER')->fetchAll(PDO::FETCH_COLUMN) as $grant) {
        // Never print a raw grant: old server responses can include authentication hashes.
        if (!preg_match('/^GRANT (.+?) ON ([^ ]+) TO /i', $grant, $parts)) continue;
        $scope = str_replace(['`', '\\_', '\\%'], ['', '_', '%'], $parts[2]);
        $privileges = array_map('trim', explode(',', strtoupper($parts[1])));
        if (!in_array('ALL PRIVILEGES', $privileges, true) && !in_array('CREATE', $privileges, true)) continue;
        foreach ($createPermissions as $table => $_) if (in_array($scope, ['*.*', $expectedDatabase . '.*', $expectedDatabase . '.' . $table], true)) $createPermissions[$table] = true;
    }
    $createAllowed = !in_array(false, $createPermissions, true);
    $result = ['operation' => $mode, 'target' => $target, 'database' => $expectedDatabase, 'serverVersion' => $metadata['server_version'], 'schemaSha256' => hash('sha256', $sql), 'createPermissionVerified' => $createAllowed] + $before;
    if ($mode === 'check') {
        echo json_encode($result + ['readOnly' => true], JSON_THROW_ON_ERROR), "\n";
        exit(0);
    }
    if ($before['state'] === 'partial' && $mode !== 'resume') throw new RuntimeException('PARTIAL_SCHEMA_REQUIRES_EXPLICIT_RESUME');
    if (!$createAllowed && $before['missing'] !== []) throw new RuntimeException('SCHEMA_CREATE_PERMISSION_REQUIRED');
    $directory = $config['private_directory'] . '/schema-runs';
    if (!is_dir($directory) && !mkdir($directory, 0700, true) && !is_dir($directory)) throw new RuntimeException('SCHEMA_JOURNAL_UNAVAILABLE');
    $runId = gmdate('Ymd-His') . '-' . bin2hex(random_bytes(8));
    $journalPath = $directory . '/service-ticket-' . $runId . '.json';
    $journal = ['runId' => $runId, 'startedAt' => gmdate('c'), 'database' => $expectedDatabase, 'schemaSha256' => hash('sha256', $sql), 'before' => $before, 'beforeStructures' => $schema->snapshot(), 'created' => [], 'state' => 'running'];
    $save = static function () use (&$journal, $journalPath): void {
        if (file_put_contents($journalPath, json_encode($journal, JSON_THROW_ON_ERROR | JSON_PRETTY_PRINT) . "\n", LOCK_EX) === false) throw new RuntimeException('SCHEMA_JOURNAL_UNAVAILABLE');
        @chmod($journalPath, 0600);
    };
    $save();
    $stage = 'create-tables';
    $schema->createMissing($before['missing'], static function (string $table) use (&$created, &$journal, $save): void { $created[] = $table; $journal['created'] = $created; $save(); });
    $stage = 'verification';
    $after = $schema->inventory();
    if ($after['state'] !== 'installed') throw new RuntimeException('SCHEMA_VERIFICATION_FAILED');
    $afterStructures = $schema->snapshot();
    foreach ($journal['beforeStructures'] as $table => $ddl) {
        $normalize = static fn (string $value): string => (string) preg_replace('/\bAUTO_INCREMENT=[0-9]+\b/', 'AUTO_INCREMENT=[sequence]', $value);
        if (!in_array($table, \Esi\Admin\TicketSchema::TABLES, true) && (!isset($afterStructures[$table]) || $normalize($afterStructures[$table]) !== $normalize($ddl))) throw new RuntimeException('EXISTING_STRUCTURE_CHANGED');
    }
    $counts = [];
    foreach (\Esi\Admin\TicketSchema::TABLES as $table) $counts[$table] = (string) $pdo->query('SELECT COUNT(*) FROM `' . $table . '`')->fetchColumn();
    $journal['state'] = 'verified'; $journal['finishedAt'] = gmdate('c'); $journal['after'] = $after; $journal['afterStructures'] = $afterStructures; $journal['ticketRowCounts'] = $counts; $save();
    echo json_encode(array_merge($result, $after, ['created' => $created, 'ticketRowCounts' => $counts, 'existingStructuresUnchanged' => true, 'journalRunId' => $runId]), JSON_THROW_ON_ERROR), "\n";
} catch (Throwable $error) {
    $code = $error instanceof RuntimeException && preg_match('/^[A-Z_]+(?::[a-z_]+)?$/D', $error->getMessage()) ? $error->getMessage() : 'SCHEMA_OPERATION_FAILED';
    if (is_array($journal)) {
        $journal['state'] = 'failed'; $journal['failureStage'] = $stage; $journal['error'] = $code; $journal['created'] = $created;
        try { if (isset($save)) $save(); } catch (Throwable) { /* Retain the last durable journal. */ }
    }
    $diagnostic = ['error' => $code, 'stage' => $stage, 'created' => $created, 'destructiveRollbackPerformed' => false];
    if ($error instanceof PDOException) {
        $state = (string) ($error->errorInfo[0] ?? '');
        if (preg_match('/^[A-Z0-9]{5}$/D', $state)) $diagnostic['sqlState'] = $state;
        if (isset($error->errorInfo[1]) && is_numeric($error->errorInfo[1])) $diagnostic['driverCode'] = (int) $error->errorInfo[1];
    }
    echo json_encode($diagnostic, JSON_THROW_ON_ERROR), "\n";
    exit(1);
} finally {
    if ($lock && $pdo instanceof PDO) { try { $statement = $pdo->prepare('SELECT RELEASE_LOCK(?)'); $statement->execute(['esi:service-ticket-schema:' . $expectedDatabase]); } catch (Throwable) {} }
}

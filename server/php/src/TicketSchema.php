<?php
declare(strict_types=1);

namespace Esi\Admin;

use PDO;
use RuntimeException;

/** Metadata-only verifier for the additive, versioned Service Ticket DDL. */
final class TicketSchema
{
    public const TABLES = ['service_tickets','ticket_messages','ticket_attachments','ticket_events','ticket_notification_outbox','ticket_access_tokens','ticket_customer_sessions'];
    private array $definitions;

    public function __construct(private PDO $pdo, string $sql)
    {
        $clean = preg_replace('/^--[^\n]*$/m', '', $sql);
        if (!is_string($clean)) throw new RuntimeException('SCHEMA_SOURCE_INVALID');
        $this->definitions = [];
        foreach (explode(';', $clean) as $statement) {
            $statement = trim($statement);
            if ($statement === '') continue;
            if (!preg_match('/^CREATE TABLE `([a-z_]+)` \((.*)\) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci$/sD', $statement, $match)
                || !in_array($match[1], self::TABLES, true) || isset($this->definitions[$match[1]])) {
                throw new RuntimeException('SCHEMA_SOURCE_INVALID');
            }
            $this->definitions[$match[1]] = ['sql' => $statement, 'expected' => $this->parseDefinition($match[2])];
        }
        if (array_keys($this->definitions) !== self::TABLES) throw new RuntimeException('SCHEMA_SOURCE_INVALID');
    }

    private static function normalizeType(string $type): string
    {
        return strtolower((string) preg_replace('/\b(tinyint|smallint|mediumint|int|bigint)\([0-9]+\)/i', '$1', $type));
    }

    private static function columns(string $list): array
    {
        if (!preg_match('/^`[a-z_]+`(?:,`[a-z_]+`)*$/D', $list)) throw new RuntimeException('SCHEMA_SOURCE_INVALID');
        return explode(',', str_replace('`', '', $list));
    }

    private function parseDefinition(string $body): array
    {
        $result = ['columns' => [], 'indexes' => [], 'foreignKeys' => []];
        foreach (explode("\n", trim($body)) as $line) {
            $line = rtrim(trim($line), ',');
            if (preg_match('/^`([a-z_][a-z0-9_]*)` ((?:ENUM\([^)]*\)|[A-Z]+(?:\([0-9]+\))?)(?: UNSIGNED)?)(.*)$/D', $line, $m)) {
                $attributes = $m[3];
                $default = null;
                if (preg_match('/ DEFAULT (NULL|[0-9]+|\'[^\']*\')/', $attributes, $d)) $default = $d[1] === 'NULL' ? null : trim($d[1], "'");
                $text = preg_match('/^(?:VARCHAR|CHAR|TEXT|ENUM)\b/', $m[2]) === 1;
                $collation = $text ? (str_contains($attributes, 'COLLATE ascii_bin') ? 'ascii_bin' : 'utf8mb4_unicode_ci') : null;
                $result['columns'][$m[1]] = ['type' => self::normalizeType($m[2]), 'nullable' => !str_contains($attributes, 'NOT NULL'), 'default' => $default, 'extra' => str_contains($attributes, 'AUTO_INCREMENT') ? 'auto_increment' : '', 'collation' => $collation];
            } elseif (preg_match('/^PRIMARY KEY \(([^)]+)\)$/D', $line, $m)) {
                $result['indexes']['PRIMARY'] = ['unique' => true, 'columns' => self::columns($m[1])];
            } elseif (preg_match('/^(UNIQUE KEY|KEY) `([a-z_]+)` \(([^)]+)\)$/D', $line, $m)) {
                $result['indexes'][$m[2]] = ['unique' => $m[1] === 'UNIQUE KEY', 'columns' => self::columns($m[3])];
            } elseif (preg_match('/^CONSTRAINT `([a-z_]+)` FOREIGN KEY \(([^)]+)\) REFERENCES `([a-z_]+)` \(([^)]+)\) ON DELETE RESTRICT ON UPDATE RESTRICT$/D', $line, $m)) {
                $result['foreignKeys'][$m[1]] = ['columns' => self::columns($m[2]), 'table' => $m[3], 'referencedColumns' => self::columns($m[4]), 'delete' => 'RESTRICT', 'update' => 'RESTRICT'];
            } else throw new RuntimeException('SCHEMA_SOURCE_INVALID');
        }
        ksort($result['indexes']);
        ksort($result['foreignKeys']);
        return $result;
    }

    private function rows(string $query, array $values): array
    {
        $statement = $this->pdo->prepare($query);
        $statement->execute($values);
        return $statement->fetchAll(PDO::FETCH_ASSOC);
    }

    private function tableMetadata(string $table): ?array
    {
        $metadata = $this->rows('SELECT ENGINE,TABLE_COLLATION,TABLE_TYPE FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=?', [$table]);
        if ($metadata === []) return null;
        if (count($metadata) !== 1 || $metadata[0]['TABLE_TYPE'] !== 'BASE TABLE' || strtolower((string) $metadata[0]['ENGINE']) !== 'innodb' || $metadata[0]['TABLE_COLLATION'] !== 'utf8mb4_unicode_ci') throw new RuntimeException('SCHEMA_MISMATCH:' . $table);
        $result = ['columns' => [], 'indexes' => [], 'foreignKeys' => []];
        foreach ($this->rows('SELECT COLUMN_NAME,COLUMN_TYPE,IS_NULLABLE,COLUMN_DEFAULT,EXTRA,COLLATION_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? ORDER BY ORDINAL_POSITION', [$table]) as $column) {
            $default = $column['COLUMN_DEFAULT'];
            // MariaDB exposes a quoted SQL literal; MySQL 5.5 returns its value.
            if (is_string($default) && preg_match('/^\'[^\']*\'$/D', $default)) $default = substr($default, 1, -1);
            if ($default === 'NULL') $default = null;
            $result['columns'][$column['COLUMN_NAME']] = ['type' => self::normalizeType($column['COLUMN_TYPE']), 'nullable' => $column['IS_NULLABLE'] === 'YES', 'default' => $default, 'extra' => strtolower($column['EXTRA']), 'collation' => $column['COLLATION_NAME']];
        }
        foreach ($this->rows('SELECT INDEX_NAME,NON_UNIQUE,COLUMN_NAME,SUB_PART,INDEX_TYPE FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? ORDER BY INDEX_NAME,SEQ_IN_INDEX', [$table]) as $index) {
            if ($index['SUB_PART'] !== null || $index['INDEX_TYPE'] !== 'BTREE') throw new RuntimeException('SCHEMA_MISMATCH:' . $table);
            $result['indexes'][$index['INDEX_NAME']] ??= ['unique' => (int) $index['NON_UNIQUE'] === 0, 'columns' => []];
            $result['indexes'][$index['INDEX_NAME']]['columns'][] = $index['COLUMN_NAME'];
        }
        foreach ($this->rows('SELECT k.CONSTRAINT_NAME,k.COLUMN_NAME,k.REFERENCED_TABLE_SCHEMA,k.REFERENCED_TABLE_NAME,k.REFERENCED_COLUMN_NAME,r.UPDATE_RULE,r.DELETE_RULE FROM information_schema.KEY_COLUMN_USAGE k JOIN information_schema.REFERENTIAL_CONSTRAINTS r ON r.CONSTRAINT_SCHEMA=k.CONSTRAINT_SCHEMA AND r.CONSTRAINT_NAME=k.CONSTRAINT_NAME AND r.TABLE_NAME=k.TABLE_NAME WHERE k.TABLE_SCHEMA=DATABASE() AND k.TABLE_NAME=? AND k.REFERENCED_TABLE_NAME IS NOT NULL ORDER BY k.CONSTRAINT_NAME,k.ORDINAL_POSITION', [$table]) as $key) {
            if ($key['REFERENCED_TABLE_SCHEMA'] !== $this->pdo->query('SELECT DATABASE()')->fetchColumn()) throw new RuntimeException('SCHEMA_MISMATCH:' . $table);
            $name = $key['CONSTRAINT_NAME'];
            $result['foreignKeys'][$name] ??= ['columns' => [], 'table' => $key['REFERENCED_TABLE_NAME'], 'referencedColumns' => [], 'delete' => $key['DELETE_RULE'], 'update' => $key['UPDATE_RULE']];
            $result['foreignKeys'][$name]['columns'][] = $key['COLUMN_NAME'];
            $result['foreignKeys'][$name]['referencedColumns'][] = $key['REFERENCED_COLUMN_NAME'];
        }
        ksort($result['indexes']);
        ksort($result['foreignKeys']);
        return $result;
    }

    public function verifyAdminParent(): void
    {
        $table = $this->rows('SELECT ENGINE,TABLE_TYPE FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=\'admin_users\'', []);
        $id = $this->rows('SELECT COLUMN_TYPE,IS_NULLABLE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=\'admin_users\' AND COLUMN_NAME=\'id\'', []);
        $key = $this->rows('SELECT COLUMN_NAME FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=\'admin_users\' AND INDEX_NAME=\'PRIMARY\' ORDER BY SEQ_IN_INDEX', []);
        if (count($table) !== 1 || strtolower((string) $table[0]['ENGINE']) !== 'innodb' || $table[0]['TABLE_TYPE'] !== 'BASE TABLE' || count($id) !== 1 || self::normalizeType($id[0]['COLUMN_TYPE']) !== 'int unsigned' || $id[0]['IS_NULLABLE'] !== 'NO' || array_column($key, 'COLUMN_NAME') !== ['id']) throw new RuntimeException('ADMIN_PARENT_MISMATCH');
    }

    public function inventory(): array
    {
        $this->verifyAdminParent();
        $existing = []; $missing = [];
        foreach (self::TABLES as $table) {
            $actual = $this->tableMetadata($table);
            if ($actual === null) { $missing[] = $table; continue; }
            if ($actual !== $this->definitions[$table]['expected']) throw new RuntimeException('SCHEMA_MISMATCH:' . $table);
            $existing[] = $table;
        }
        return ['state' => $missing === [] ? 'installed' : ($existing === [] ? 'absent' : 'partial'), 'existing' => $existing, 'missing' => $missing];
    }

    public function createMissing(array $missing, callable $record): void
    {
        foreach (self::TABLES as $table) {
            if (!in_array($table, $missing, true)) continue;
            $this->pdo->exec($this->definitions[$table]['sql']);
            $actual = $this->tableMetadata($table);
            if ($actual !== $this->definitions[$table]['expected']) throw new RuntimeException('SCHEMA_MISMATCH:' . $table);
            $record($table);
        }
    }

    /** Metadata snapshot contains table structure only, never rows or credentials. */
    public function snapshot(): array
    {
        $snapshot = [];
        foreach ($this->pdo->query('SHOW FULL TABLES')->fetchAll(PDO::FETCH_NUM) as $row) {
            $table = $row[0];
            if ($row[1] !== 'BASE TABLE' || !preg_match('/^[A-Za-z0-9_]{1,64}$/D', $table)) continue;
            $create = $this->pdo->query('SHOW CREATE TABLE `' . $table . '`')->fetch(PDO::FETCH_NUM);
            $snapshot[$table] = $create[1];
        }
        ksort($snapshot);
        return $snapshot;
    }
}

-- Read-only inventory; run after 005 using the selected esithcom_website database.
SELECT DATABASE() AS database_name, VERSION() AS server_version;
SELECT TABLE_NAME, ENGINE, TABLE_COLLATION
FROM information_schema.TABLES
WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN
('service_tickets','ticket_messages','ticket_attachments','ticket_events',
 'ticket_notification_outbox','ticket_access_tokens','ticket_customer_sessions')
ORDER BY TABLE_NAME;
SELECT TABLE_NAME, CONSTRAINT_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN
('service_tickets','ticket_messages','ticket_attachments','ticket_events',
 'ticket_notification_outbox','ticket_access_tokens','ticket_customer_sessions')
AND REFERENCED_TABLE_NAME IS NOT NULL
ORDER BY TABLE_NAME,CONSTRAINT_NAME,ORDINAL_POSITION;
-- The CLI check additionally compares every column/default/index/FK to the versioned DDL.

<?php
declare(strict_types=1);

// Copy to ticket-mail.php OUTSIDE httpdocs. Never commit/upload filled credentials in a ZIP.
// Web intake and the CLI read this file. Use local for the same ESI mailbox on this host.
return [
    'enabled' => false,
    'transport' => 'smtp',
    'host' => '',
    'port' => 587,
    'encryption' => 'starttls',
    'username' => '',
    'password' => '',
    'from_email' => '',
    'from_name' => 'ESI Service Ticket',
    'team_recipients' => [],
    'deliver_from_utc' => '', // UTC YYYY-MM-DD HH:MM:SS. Excludes earlier queued messages.
];

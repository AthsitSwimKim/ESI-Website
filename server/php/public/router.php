<?php
declare(strict_types=1);

// Never return false: PHP's development server must not serve arbitrary files.
require_once __DIR__ . '/../src/Http.php';
require_once __DIR__ . '/../src/TicketHttp.php';
$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
if (is_string($path) && \Esi\Admin\isTicketRequest($path)) \Esi\Admin\handleTicketHttp();
\Esi\Admin\handleAuthHttp();

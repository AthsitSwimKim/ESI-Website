<?php
declare(strict_types=1);
namespace Esi\Admin;

use Throwable;

require_once __DIR__ . '/Http.php';
require_once __DIR__ . '/TicketService.php';
require_once __DIR__ . '/TicketTeamMail.php';

function isTicketRequest(string $path): bool
{
    return $path === '/api/service-ticket' || str_starts_with($path, '/api/service-ticket/') || $path === '/api/admin/service-tickets' || str_starts_with($path, '/api/admin/service-tickets/');
}
function ticketSetCookie(array $config, string $name, string $value, int $expires, string $path): void
{
    setcookie($name, $value, ['expires' => $expires, 'path' => $path, 'secure' => $config['cookie_secure'], 'httponly' => true, 'samesite' => 'Lax']);
}
function ticketMultipart(): array
{
    if (!str_starts_with(strtolower($_SERVER['CONTENT_TYPE'] ?? ''), 'multipart/form-data;')) throw new TicketError('INVALID_REQUEST');
    if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 28 * 1024 * 1024) throw new TicketError('TOO_LARGE', 413);
    $payload = $_POST['payload'] ?? null;
    if (!is_string($payload) || strlen($payload) > 65536 || array_diff(array_keys($_POST), ['payload']) !== []) throw new TicketError('INVALID_REQUEST');
    try { $body = json_decode($payload, true, 16, JSON_THROW_ON_ERROR); }
    catch (Throwable) { throw new TicketError('INVALID_REQUEST'); }
    if (!is_array($body) || array_is_list($body)) throw new TicketError('INVALID_REQUEST');
    return $body;
}
function ticketSendImage(array $image): never
{
    header('Content-Type: ' . $image['mime']);
    header('Content-Length: ' . $image['size']);
    header('Content-Disposition: inline; filename="ticket-image"');
    header('Cache-Control: private, no-store, max-age=0');
    header("Content-Security-Policy: default-src 'none'; sandbox");
    readfile($image['path']); exit;
}
function handleTicketHttp(): never
{
    ini_set('display_errors', '0'); umask(0077);
    header_remove('X-Powered-By');
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, max-age=0'); header('Pragma: no-cache');
    header('X-Content-Type-Options: nosniff'); header('Referrer-Policy: no-referrer');
    $path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    try {
        if (!is_string($path) || !isTicketRequest($path)) throw new TicketError('NOT_FOUND', 404);
        $config = loadConfig();
        if (($config['environment'] === 'production' && ($_SERVER['HTTPS'] ?? '') !== 'on') || ($config['environment'] === 'development' && !isLoopback($_SERVER['REMOTE_ADDR'] ?? ''))) throw new TicketError('FORBIDDEN', 403);
        $write = !in_array($method, ['GET', 'HEAD'], true);
        requireOrigin($config, $_SERVER['HTTP_ORIGIN'] ?? null, $write);
        if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 28 * 1024 * 1024) throw new TicketError('TOO_LARGE', 413);
        $pdo = connectDatabase($config); $access = new TicketAccess($pdo, $config); $service = new TicketService($pdo, $config);
        $limiter = new TicketRateLimiter($config); $address = $_SERVER['REMOTE_ADDR'] ?? '';
        $anonymousName = substr($config['cookie_name'], 0, 40) . '_ticket_csrf';
        if ($path === '/api/service-ticket/session' && $method === 'GET') {
            $csrf = $access->anonymous(cookieValue($anonymousName));
            if ($csrf === null) {
                $csrf = TicketAccess::token();
                ticketSetCookie($config, $anonymousName, $access->anonymousCookie($csrf), time() + 900, '/api/service-ticket');
            }
            sendJson(200, ['authenticated' => false, 'csrfToken' => $csrf]);
        }
        if (in_array($path, ['/api/service-ticket/intake', '/api/service-ticket/access', '/api/service-ticket/request-link'], true)) {
            if ($method !== 'POST') throw new TicketError('METHOD_NOT_ALLOWED', 405);
            requireCsrf($access->anonymous(cookieValue($anonymousName)), $_SERVER['HTTP_X_ESI_CSRF'] ?? null);
            if ($path === '/api/service-ticket/intake') {
                $body = ticketMultipart();
                $limiter->consume('intake', $address, is_string($body['email'] ?? null) ? $body['email'] : null);
                $mail = null;
                try {
                    $mail = webTicketTeamMailSettings($config);
                } catch (Throwable $error) {
                    error_log('ESI ticket team email settings unavailable (' . get_class($error) . ')');
                }
                if ($mail !== null && $mail['team_recipients'][0] !== $config['ticket_team_email']) {
                    $config['ticket_team_email'] = $mail['team_recipients'][0];
                    $service = new TicketService($pdo, $config);
                }
                $receipt = $service->intake($body, TicketFiles::uploads($_FILES));
                if ($mail !== null) {
                    // The committed receipt survives a mail error. On FPM the browser can receive it first.
                    [, $id] = TicketService::parseReference($receipt['reference']);
                    register_shutdown_function(static function () use ($pdo, $config, $mail, $id): void {
                        if (function_exists('fastcgi_finish_request')) fastcgi_finish_request();
                        try {
                            sendWebTicketTeamMail($pdo, $config, $mail, $id, false);
                        } catch (Throwable $error) {
                            error_log('ESI ticket team email could not be processed (' . get_class($error) . ')');
                        }
                    });
                }
                sendJson(201, $receipt);
            }
            $body = requestJson();
            if ($path === '/api/service-ticket/request-link') {
                $limiter->consume('request-link', $address, is_string($body['email'] ?? null) ? $body['email'] : null);
                $service->requestLink($body);
                sendJson(202, ['accepted' => true, 'notification' => 'disabled']);
            }
            $limiter->consume('access', $address);
            if (!is_string($body['token'] ?? null)) throw new TicketError('ACCESS_UNAVAILABLE', 401);
            $result = $access->exchange($body['token']);
            ticketSetCookie($config, $access->cookieName($result['ticketId']), $result['token'], $result['expires'], '/api/service-ticket/customer/' . $result['reference']);
            sendJson(200, ['reference' => $result['reference'], 'csrfToken' => $result['csrfToken']]);
        }
        if (preg_match('~^/api/service-ticket/customer/(ST-20[0-9]{2}-[0-9]{6,20})(?:/(session|replies|logout|attachments/([1-9][0-9]{0,19})))?$~D', $path, $m)) {
            $reference = $m[1]; [, $id] = TicketService::parseReference($reference);
            $operation = $m[2] ?? ''; $token = cookieValue($access->cookieName($id));
            // Check bearer before looking up a Ticket; a reference alone reveals no existence.
            $session = $access->session($id, $token);
            if ($session === null || $token === null) throw new TicketError('ACCESS_REQUIRED', 401);
            if ($write) requireCsrf($session['csrfToken'], $_SERVER['HTTP_X_ESI_CSRF'] ?? null);
            if ($method === 'GET' && $operation === 'session') sendJson(200, ['authenticated' => true, 'reference' => $reference, 'csrfToken' => $session['csrfToken']]);
            if ($method === 'GET' && $operation === '') sendJson(200, ['ticket' => $service->customerDetail($reference, $token)]);
            if ($method === 'GET' && str_starts_with($operation, 'attachments/')) ticketSendImage($service->attachment($id, $m[3], null, $token));
            if ($method === 'POST' && $operation === 'replies') {
                $limiter->consume('reply:' . $id, $address);
                sendJson(200, $service->customerReply($reference, $token, ticketMultipart(), TicketFiles::uploads($_FILES)));
            }
            if ($method === 'POST' && $operation === 'logout') {
                $q = $pdo->prepare('UPDATE ticket_customer_sessions SET revoked_at=? WHERE id=?'); $q->execute([gmdate('Y-m-d H:i:s'), $session['id']]);
                ticketSetCookie($config, $access->cookieName($id), '', 1, '/api/service-ticket/customer/' . $reference);
                sendJson(200, ['loggedOut' => true]);
            }
            throw new TicketError('METHOD_NOT_ALLOWED', 405);
        }
        if (preg_match('~^/api/admin/service-tickets(?:/([1-9][0-9]{0,19})(?:/(access-link|revoke-access|retry-team-mail|attachments/([1-9][0-9]{0,19})))?)?$~D', $path, $m)) {
            $auth = new AuthService(new MysqlAuthStore($pdo), new RateLimiter($config['private_directory'], $config['internal_key']), $config);
            $session = $auth->session(cookieValue($config['cookie_name']));
            if ($session === null) throw new TicketError('AUTH_REQUIRED', 401);
            if ($write) requireCsrf($session['csrfToken'], $_SERVER['HTTP_X_ESI_CSRF'] ?? null);
            $id = $m[1] ?? ''; $operation = $m[2] ?? ''; $actor = $session['user'];
            if ($method === 'GET' && $id === '') sendJson(200, $service->adminList($actor));
            if ($method === 'GET' && $id !== '' && $operation === '') {
                $ticket = $service->adminDetail($id, $actor);
                if ($actor['role'] === 'admin') {
                    try {
                        $mail = webTicketTeamMailSettings($config);
                        if ($mail !== null) $ticket['teamMail'] = ticketTeamMailStatus($pdo, $mail, $id);
                    } catch (Throwable $error) {
                        error_log('ESI ticket team email status unavailable (' . get_class($error) . ')');
                    }
                }
                sendJson(200, ['ticket' => $ticket]);
            }
            if ($method === 'GET' && str_starts_with($operation, 'attachments/')) ticketSendImage($service->attachment($id, $m[3], $actor, null));
            if ($method === 'POST' && $id !== '' && $operation === '') sendJson(200, ['ticket' => $service->adminUpdate($id, $actor, ticketMultipart(), TicketFiles::uploads($_FILES))]);
            if ($method === 'POST' && $operation === 'access-link') {
                $limiter->consume('manual-link:' . $id, $address);
                sendJson(200, $service->manualAccessLink($id, $actor, requestJson()));
            }
            if ($method === 'POST' && $operation === 'revoke-access') {
                $service->revokeAccess($id, $actor, requestJson()); sendJson(200, ['revoked' => true]);
            }
            if ($method === 'POST' && $operation === 'retry-team-mail') {
                if ($actor['role'] !== 'admin') throw new TicketError('FORBIDDEN', 403);
                $mail = webTicketTeamMailSettings($config);
                if ($mail === null) throw new TicketError('NOT_AVAILABLE', 404);
                sendWebTicketTeamMail($pdo, $config, $mail, $id, true);
                $status = ticketTeamMailStatus($pdo, $mail, $id);
                if ($status === null) throw new TicketError('NOT_AVAILABLE', 404);
                sendJson(200, ['teamMail' => $status]);
            }
            throw new TicketError('METHOD_NOT_ALLOWED', 405);
        }
        throw new TicketError('NOT_FOUND', 404);
    } catch (TicketError|AuthError $error) {
        if ($error->retryAfter > 0) header('Retry-After: ' . $error->retryAfter);
        sendJson($error->status, ['error' => $error->errorCode]);
    } catch (Throwable $error) {
        error_log('ESI ticket API unavailable (' . get_class($error) . ')');
        sendJson(503, ['error' => 'SERVICE_UNAVAILABLE']);
    }
}

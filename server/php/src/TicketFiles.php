<?php
declare(strict_types=1);

namespace Esi\Admin;

use RuntimeException;

final class TicketError extends RuntimeException
{
    public function __construct(public readonly string $errorCode, public readonly int $status = 400, public readonly int $retryAfter = 0)
    {
        parent::__construct($errorCode);
    }
}

/** Originals are private; caller-supplied paths never become storage keys or URLs. */
final class TicketFiles
{
    private string $directory;
    public function __construct(array $config)
    {
        $this->directory = outsidePublicDirectory(($config['ticket_storage_directory'] ?? $config['private_directory'] . '/tickets') . '/files');
    }

    public static function uploads(array $source): array
    {
        if ($source === []) return [];
        if (array_keys($source) !== ['images']) throw new TicketError('INVALID_IMAGE');
        $images = $source['images'];
        if (!is_array($images) || !is_array($images['name'] ?? null) || !array_is_list($images['name']) || count($images['name']) > 5) throw new TicketError('IMAGE_LIMIT');
        $prepared = [];
        foreach ($images['name'] as $index => $name) {
            $error = $images['error'][$index] ?? UPLOAD_ERR_NO_FILE;
            if ($error === UPLOAD_ERR_NO_FILE) continue;
            if ($error !== UPLOAD_ERR_OK) throw new TicketError(in_array($error, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true) ? 'IMAGE_TOO_LARGE' : 'INVALID_IMAGE');
            $path = $images['tmp_name'][$index] ?? null;
            if (!is_string($path) || !is_uploaded_file($path)) throw new TicketError('INVALID_IMAGE');
            $prepared[] = self::validate($path, $name);
        }
        return $prepared;
    }

    public static function validate(string $path, mixed $name): array
    {
        if (!is_string($name) || !preg_match('//u', $name)) throw new TicketError('INVALID_IMAGE');
        $name = basename(str_replace('\\', '/', $name));
        $name = preg_replace('/[\x00-\x1f\x7f]/u', '', $name) ?? '';
        if ($name === '' || preg_match_all('/./us', $name) > 255) throw new TicketError('INVALID_IMAGE');
        $size = filesize($path);
        if (!$size || $size > 5 * 1024 * 1024) throw new TicketError('IMAGE_TOO_LARGE', 413);
        if (!class_exists(\finfo::class) || !function_exists('imagecreatefromstring')) throw new TicketError('IMAGE_SERVICE_UNAVAILABLE', 503);
        $mime = (new \finfo(FILEINFO_MIME_TYPE))->file($path);
        $extensions = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
        $dimensions = @getimagesize($path);
        if (!isset($extensions[$mime]) || $dimensions === false || ($dimensions['mime'] ?? '') !== $mime
            || $dimensions[0] < 1 || $dimensions[1] < 1 || $dimensions[0] > 12000 || $dimensions[1] > 12000
            || $dimensions[0] * $dimensions[1] > 12000000) throw new TicketError('INVALID_IMAGE');
        $bytes = file_get_contents($path);
        $decoded = $bytes === false ? false : @imagecreatefromstring($bytes);
        if ($decoded === false) throw new TicketError('INVALID_IMAGE');
        imagedestroy($decoded);
        return ['path' => $path, 'name' => $name, 'mime' => $mime, 'size' => $size,
            'width' => $dimensions[0], 'height' => $dimensions[1], 'sha256' => hash('sha256', $bytes, true), 'extension' => $extensions[$mime]];
    }

    public function store(array $file): string
    {
        $key = bin2hex(random_bytes(32)) . '.' . $file['extension'];
        $target = $this->directory . '/' . $key;
        $input = fopen($file['path'], 'rb');
        $output = fopen($target, 'xb');
        if ($input === false || $output === false) {
            if (is_resource($input)) fclose($input);
            if (is_resource($output)) { fclose($output); @unlink($target); }
            throw new TicketError('IMAGE_SERVICE_UNAVAILABLE', 503);
        }
        try {
            chmod($target, 0600);
            if (stream_copy_to_stream($input, $output) !== $file['size'] || !fflush($output) || !fsync($output)) throw new TicketError('IMAGE_SERVICE_UNAVAILABLE', 503);
        } catch (\Throwable $error) {
            fclose($input); fclose($output); @unlink($target); throw $error;
        }
        fclose($input); fclose($output);
        return $key;
    }

    public function path(string $key): string
    {
        if (!preg_match('/^[a-f0-9]{64}\.(jpg|png|webp)$/D', $key)) throw new TicketError('IMAGE_UNAVAILABLE', 404);
        $path = $this->directory . '/' . $key;
        if (!is_file($path) || is_link($path)) throw new TicketError('IMAGE_UNAVAILABLE', 404);
        return $path;
    }

    /** Only newly created, uncommitted keys supplied by this request may be removed. */
    public function discard(string $key): void { @unlink($this->path($key)); }
}

final class TicketRateLimiter
{
    public function __construct(private array $config) {}
    public function consume(string $action, string $address, ?string $email = null): void
    {
        $directory = outsidePublicDirectory($this->config['ticket_storage_directory'] ?? $this->config['private_directory'] . '/tickets');
        $handle = fopen($directory . '/rate-limits.json', 'c+');
        if ($handle === false || !flock($handle, LOCK_EX)) throw new TicketError('SERVICE_UNAVAILABLE', 503);
        try {
            $contents = stream_get_contents($handle);
            $state = $contents === '' ? [] : json_decode((string) $contents, true, 32, JSON_THROW_ON_ERROR);
            if (!is_array($state)) throw new TicketError('SERVICE_UNAVAILABLE', 503);
            $now = time();
            foreach ($state as $key => $value) if (!is_array($value) || ($value['expires'] ?? 0) <= $now) unset($state[$key]);
            $labels = [[$action . ':ip:' . $address, $action === 'intake' ? 10 : 30]];
            if ($email !== null) $labels[] = [$action . ':email:' . strtolower(trim($email)), 5];
            foreach ($labels as [$label, $limit]) {
                $key = hash_hmac('sha256', $label, $this->config['internal_key']);
                if (($state[$key]['count'] ?? 0) >= $limit) throw new TicketError('RATE_LIMITED', 429, max(1, $state[$key]['expires'] - $now));
            }
            if (count($state) > 10000) throw new TicketError('RATE_LIMITED', 429, 900);
            foreach ($labels as [$label]) {
                $key = hash_hmac('sha256', $label, $this->config['internal_key']);
                $state[$key] ??= ['count' => 0, 'expires' => $now + 900];
                $state[$key]['count']++;
            }
            $json = json_encode($state, JSON_THROW_ON_ERROR);
            rewind($handle);
            if (!ftruncate($handle, 0) || fwrite($handle, $json) !== strlen($json) || !fflush($handle)) throw new TicketError('SERVICE_UNAVAILABLE', 503);
        } finally { flock($handle, LOCK_UN); fclose($handle); }
    }
}

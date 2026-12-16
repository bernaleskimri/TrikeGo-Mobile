<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/_token_auth.php';

function apply_api_headers(): void {
    if (!headers_sent()) {
        header('Content-Type: application/json; charset=utf-8');
        header('Access-Control-Allow-Origin: *');
        header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
        header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
    }

    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

apply_api_headers();

if (!function_exists('json_out')) {
    function json_out(array $data, int $status = 200): void {
        if (!headers_sent()) {
            http_response_code($status);
            header('Content-Type: application/json; charset=utf-8');
        }
        echo json_encode($data, JSON_UNESCAPED_UNICODE);
        exit;
    }
}

if (!function_exists('get_bearer_token')) {
    function get_bearer_token(): ?string {
        $authHeader = $_SERVER['HTTP_AUTHORIZATION']
            ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
            ?? null;

        if (!$authHeader && function_exists('getallheaders')) {
            $headers = getallheaders();
            foreach ($headers as $key => $value) {
                if (strtolower((string) $key) === 'authorization') {
                    $authHeader = (string) $value;
                    break;
                }
            }
        }

        if (!$authHeader) {
            return null;
        }

        if (preg_match('/Bearer\s+(\S+)/i', $authHeader, $matches)) {
            return trim($matches[1]);
        }

        return null;
    }
}

function start_api_session(): void {
    if (session_status() === PHP_SESSION_NONE) {
        session_start();
    }
}

function fetch_user_by_id(int $userId): ?array {
    $stmt = db()->prepare(
        'SELECT id, full_name, email, phone, role FROM users WHERE id = ? LIMIT 1'
    );
    $stmt->execute([$userId]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    return $user ?: null;
}

function current_user(): ?array {
    if (function_exists('current_token_user')) {
        $tokenUser = current_token_user();
        if (is_array($tokenUser) && !empty($tokenUser['id'])) {
            $user = fetch_user_by_id((int) $tokenUser['id']);
            if ($user) {
                return $user;
            }
        }
    }

    $bearerToken = get_bearer_token();
    if ($bearerToken !== null && $bearerToken !== '') {
        try {
            $hash = hash('sha256', $bearerToken);
            $stmt = db()->prepare(
                'SELECT user_id FROM user_tokens WHERE token_hash = ? AND expires_at > NOW() LIMIT 1'
            );
            $stmt->execute([$hash]);
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            if ($row && !empty($row['user_id'])) {
                $user = fetch_user_by_id((int) $row['user_id']);
                if ($user) {
                    return $user;
                }
            }
        } catch (Throwable $e) {
            // Fall through to session check if token lookup encounters a schema/query issue
        }
    }

    start_api_session();
    if (empty($_SESSION['user_id'])) {
        return null;
    }

    return fetch_user_by_id((int) $_SESSION['user_id']);
}

function require_auth(): array {
    $user = current_user();
    if (!$user) {
        json_out([
            'success' => false,
            'error' => 'Authentication required',
            'message' => 'Authentication required',
        ], 401);
    }
    return $user;
}

function require_role(array $allowedRoles): array {
    $user = require_auth();
    if (!in_array((string) ($user['role'] ?? ''), $allowedRoles, true)) {
        json_out([
            'success' => false,
            'error' => 'Forbidden: insufficient role permissions',
            'message' => 'Forbidden: insufficient role permissions',
        ], 403);
    }
    return $user;
}

function get_driver_for_user(int $userId): ?array {
    $stmt = db()->prepare(
        'SELECT id, user_id, license_number, tricycle_plate, is_available FROM drivers WHERE user_id = ? LIMIT 1'
    );
    $stmt->execute([$userId]);
    $driver = $stmt->fetch(PDO::FETCH_ASSOC);

    return $driver ?: null;
}
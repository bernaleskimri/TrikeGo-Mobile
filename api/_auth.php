<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

function start_api_session(): void {
    if (session_status() === PHP_SESSION_NONE) {
        session_start();
    }
}

function current_user(): ?array {
    start_api_session();
    if (empty($_SESSION['user_id'])) {
        return null;
    }

    $stmt = db()->prepare('SELECT id, full_name, email, phone, role FROM users WHERE id = ? LIMIT 1');
    $stmt->execute([(int) $_SESSION['user_id']]);
    $user = $stmt->fetch();

    return $user ?: null;
}

function require_auth(): array {
    $user = current_user();
    if (!$user) {
        json_out(['error' => 'Authentication required'], 401);
    }
    return $user;
}

function require_role(array $allowedRoles): array {
    $user = require_auth();
    if (!in_array($user['role'], $allowedRoles, true)) {
        json_out(['error' => 'Forbidden: insufficient role permissions'], 403);
    }
    return $user;
}

function get_driver_for_user(int $userId): ?array {
    $stmt = db()->prepare(
        'SELECT id, user_id, license_number, tricycle_plate, is_available FROM drivers WHERE user_id = ? LIMIT 1'
    );
    $stmt->execute([$userId]);
    $driver = $stmt->fetch();

    return $driver ?: null;
}
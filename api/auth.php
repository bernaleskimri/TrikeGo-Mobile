<?php
declare(strict_types=1);

require_once __DIR__ . '/_auth.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $user = current_user();
        json_out([
            'authenticated' => $user !== null,
            'user' => $user
        ]);

    case 'POST':
        $data = json_in();
        $email = trim((string) ($data['email'] ?? ''));
        $password = (string) ($data['password'] ?? '');

        if ($email === '' || $password === '') {
            json_out(['error' => 'Email and password are required'], 422);
        }

        $stmt = db()->prepare(
            'SELECT id, full_name, email, phone, password_hash, role FROM users WHERE email = ? LIMIT 1'
        );
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, $user['password_hash'])) {
            json_out(['error' => 'Invalid credentials'], 401);
        }

        start_api_session();
        session_regenerate_id(true);
        $_SESSION['user_id'] = (int) $user['id'];

        unset($user['password_hash']);
        json_out(['user' => $user]);

    case 'DELETE':
        start_api_session();
        $_SESSION = [];
        session_destroy();
        json_out(['ok' => true]);

    default:
        json_out(['error' => 'Method not allowed'], 405);
}
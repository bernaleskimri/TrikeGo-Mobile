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
        $action = trim((string) ($data['action'] ?? 'login'));

        if ($action === 'register') {
            $fullName = trim((string) ($data['full_name'] ?? ''));
            $email = trim((string) ($data['email'] ?? ''));
            $phone = trim((string) ($data['phone'] ?? ''));
            $password = (string) ($data['password'] ?? '');
            $role = trim((string) ($data['role'] ?? 'passenger'));

            if ($fullName === '' || $email === '' || $password === '') {
                json_out(['error' => 'Full name, email, and password are required'], 422);
            }

            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                json_out(['error' => 'Valid email is required'], 422);
            }

            if (!in_array($role, ['passenger', 'driver'], true)) {
                json_out(['error' => 'Role must be passenger or driver'], 422);
            }

            $pdo = db();
            $check = $pdo->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
            $check->execute([$email]);
            if ($check->fetch()) {
                json_out(['error' => 'Email is already registered'], 409);
            }

            $hash = password_hash($password, PASSWORD_DEFAULT);
            $insert = $pdo->prepare(
                'INSERT INTO users (full_name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)'
            );
            $insert->execute([
                $fullName,
                $email,
                $phone !== '' ? $phone : null,
                $hash,
                $role,
            ]);

            $newUserId = (int) $pdo->lastInsertId();

            if ($role === 'driver') {
                $appStmt = $pdo->prepare(
                    "INSERT INTO driver_applications (user_id, status) VALUES (?, 'pending')"
                );
                $appStmt->execute([$newUserId]);
            }

            start_api_session();
            session_regenerate_id(true);
            $_SESSION['user_id'] = $newUserId;

            $stmt = $pdo->prepare(
                'SELECT id, full_name, email, phone, role FROM users WHERE id = ? LIMIT 1'
            );
            $stmt->execute([$newUserId]);
            $createdUser = $stmt->fetch();

            json_out(['user' => $createdUser], 201);
        }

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
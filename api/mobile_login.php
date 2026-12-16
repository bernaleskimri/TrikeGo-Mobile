<?php
declare(strict_types=1);

require_once __DIR__ . '/_auth.php';

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    json_out([
        'success' => false,
        'message' => 'Method not allowed',
    ], 405);
}

$rawBody = file_get_contents('php://input');
$input = json_decode($rawBody ?: '', true);
if (!is_array($input)) {
    $input = $_POST;
}

$email = trim((string) ($input['email'] ?? $input['username'] ?? ''));
$password = (string) ($input['password'] ?? '');

if ($email === '' || $password === '') {
    json_out([
        'success' => false,
        'message' => 'Email and password are required',
    ], 400);
}

try {
    $pdo = db();

    $colStmt = $pdo->query('SHOW COLUMNS FROM users');
    $columns = $colStmt->fetchAll(PDO::FETCH_COLUMN, 0);
    if (!is_array($columns) || empty($columns)) {
        throw new RuntimeException('Unable to read users table columns');
    }

    $passwordCol = null;
    foreach (['password_hash', 'password', 'pass_hash', 'user_password'] as $candidate) {
        if (in_array($candidate, $columns, true)) {
            $passwordCol = $candidate;
            break;
        }
    }
    if ($passwordCol === null) {
        throw new RuntimeException('No password column found in users table');
    }

    $selectCols = ['id', $passwordCol];
    foreach (['full_name', 'name', 'email', 'phone', 'role'] as $col) {
        if (in_array($col, $columns, true) && !in_array($col, $selectCols, true)) {
            $selectCols[] = $col;
        }
    }

    $sql = 'SELECT ' . implode(', ', $selectCols) . ' FROM users WHERE email = ? LIMIT 1';
    $stmt = $pdo->prepare($sql);
    $stmt->execute([$email]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    $storedHash = $user[$passwordCol] ?? '';
    if (!$user || !is_string($storedHash) || $storedHash === '' || !password_verify($password, $storedHash)) {
        json_out([
            'success' => false,
            'message' => 'Invalid email or password',
        ], 401);
    }

    $token = bin2hex(random_bytes(32));
    $hash = hash('sha256', $token);
    $userId = (int) $user['id'];

    try {
        $insert = $pdo->prepare(
            'INSERT INTO user_tokens (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 30 DAY))'
        );
        $insert->execute([$userId, $hash]);
    } catch (Throwable $tokenErr) {
        $insertFallback = $pdo->prepare(
            'INSERT INTO user_tokens (user_id, token_hash) VALUES (?, ?)'
        );
        $insertFallback->execute([$userId, $hash]);
    }

    if (function_exists('start_api_session')) {
        start_api_session();
    }
    if (session_status() === PHP_SESSION_ACTIVE) {
        $_SESSION['user_id'] = $userId;
    }

    $fullName = $user['full_name'] ?? $user['name'] ?? $email;

    json_out([
        'success' => true,
        'token' => $token,
        'user' => [
            'id' => $userId,
            'full_name' => (string) $fullName,
            'email' => (string) ($user['email'] ?? $email),
            'phone' => $user['phone'] ?? null,
            'role' => (string) ($user['role'] ?? 'user'),
        ],
    ], 200);
} catch (Throwable $e) {
    json_out([
        'success' => false,
        'message' => 'Login error on server: ' . $e->getMessage(),
    ], 500);
}
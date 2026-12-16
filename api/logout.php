<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Methods: POST, OPTIONS');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

require_once __DIR__ . '/_token_auth.php';

$user = current_token_user();
if ($user) {
    $stmt = db()->prepare('DELETE FROM user_tokens WHERE id = ?');
    $stmt->execute([$user['token_id']]);
}

echo json_encode(['success' => true]);
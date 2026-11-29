<?php
declare(strict_types=1);

require_once __DIR__ . '/_auth.php';

$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) ? (int) $_GET['id'] : null;

switch ($method) {
    case 'GET':
        require_auth();
        $stmt = db()->query(
            'SELECT d.id, d.user_id, u.full_name, u.phone,
                    d.license_number, d.tricycle_plate, d.is_available
             FROM drivers d
             JOIN users u ON u.id = d.user_id
             ORDER BY d.id ASC'
        );
        json_out($stmt->fetchAll());

    case 'POST':
        require_role(['dispatcher']);
        $data = json_in();

        $userId = (int) ($data['user_id'] ?? 0);
        $license = trim((string) ($data['license_number'] ?? ''));
        $plate = strtoupper(trim((string) ($data['tricycle_plate'] ?? '')));
        $isAvailable = array_key_exists('is_available', $data) ? (int) (bool) $data['is_available'] : 1;

        if ($userId <= 0 || $license === '' || $plate === '') {
            json_out(['error' => 'user_id, license_number, and tricycle_plate are required'], 422);
        }

        $pdo = db();
        $uStmt = $pdo->prepare('SELECT id, role FROM users WHERE id = ? LIMIT 1');
        $uStmt->execute([$userId]);
        $targetUser = $uStmt->fetch();
        if (!$targetUser) {
            json_out(['error' => 'User not found'], 404);
        }

        try {
            $pdo->beginTransaction();
            if ($targetUser['role'] !== 'driver') {
                $pdo->prepare("UPDATE users SET role = 'driver' WHERE id = ?")->execute([$userId]);
            }

            $ins = $pdo->prepare(
                'INSERT INTO drivers (user_id, license_number, tricycle_plate, is_available)
                 VALUES (?, ?, ?, ?)'
            );
            $ins->execute([$userId, $license, $plate, $isAvailable]);
            $driverId = (int) $pdo->lastInsertId();
            $pdo->commit();

            json_out([
                'id' => $driverId,
                'user_id' => $userId,
                'license_number' => $license,
                'tricycle_plate' => $plate,
                'is_available' => $isAvailable
            ], 201);
        } catch (PDOException $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            if ((int) ($e->errorInfo[1] ?? 0) === 1062) {
                json_out(['error' => 'Conflict: duplicate driver user_id, license, or plate'], 409);
            }
            throw $e;
        }

    case 'PUT':
        $user = require_auth();
        $data = json_in();
        $pdo = db();

        if ($user['role'] === 'driver') {
            $myDriver = get_driver_for_user((int) $user['id']);
            if (!$myDriver) {
                json_out(['error' => 'Driver profile not found'], 404);
            }
            if (!array_key_exists('is_available', $data)) {
                json_out(['error' => 'is_available is required'], 422);
            }
            $avail = (int) (bool) $data['is_available'];
            $pdo->prepare('UPDATE drivers SET is_available = ? WHERE id = ?')
                ->execute([$avail, (int) $myDriver['id']]);

            json_out(['ok' => true, 'driver_id' => (int) $myDriver['id'], 'is_available' => $avail]);
        }

        if ($user['role'] === 'dispatcher') {
            $driverId = $id ?: (int) ($data['driver_id'] ?? $data['id'] ?? 0);
            if ($driverId <= 0) {
                json_out(['error' => 'Missing driver_id'], 400);
            }

            $stmt = $pdo->prepare('SELECT * FROM drivers WHERE id = ? LIMIT 1');
            $stmt->execute([$driverId]);
            $driver = $stmt->fetch();
            if (!$driver) {
                json_out(['error' => 'Driver not found'], 404);
            }

            $license = array_key_exists('license_number', $data)
                ? trim((string) $data['license_number'])
                : $driver['license_number'];
            $plate = array_key_exists('tricycle_plate', $data)
                ? strtoupper(trim((string) $data['tricycle_plate']))
                : $driver['tricycle_plate'];
            $avail = array_key_exists('is_available', $data)
                ? (int) (bool) $data['is_available']
                : (int) $driver['is_available'];

            try {
                $pdo->prepare(
                    'UPDATE drivers SET license_number = ?, tricycle_plate = ?, is_available = ? WHERE id = ?'
                )->execute([$license, $plate, $avail, $driverId]);

                json_out(['ok' => true, 'driver_id' => $driverId]);
            } catch (PDOException $e) {
                if ((int) ($e->errorInfo[1] ?? 0) === 1062) {
                    json_out(['error' => 'Conflict: duplicate license or plate'], 409);
                }
                throw $e;
            }
        }

        json_out(['error' => 'Forbidden: passengers cannot update drivers'], 403);

    default:
        json_out(['error' => 'Method not allowed'], 405);
}
<?php
declare(strict_types=1);

require_once __DIR__ . '/_auth.php';

$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) ? (int) $_GET['id'] : null;

switch ($method) {
    case 'GET':
        $currentUser = require_auth();
        $stmt = db()->query(
            'SELECT d.id, d.user_id, u.full_name, u.phone,
                    d.license_number, d.tricycle_plate, d.is_available
             FROM drivers d
             JOIN users u ON u.id = d.user_id
             ORDER BY d.id ASC'
        );
        $driverRows = $stmt->fetchAll();

        if (!empty($_GET['include_applications']) && ($currentUser['role'] ?? '') === 'dispatcher') {
            $appStmt = db()->query(
                "SELECT da.id AS application_id, da.user_id, da.status, da.license_number,
                        da.tricycle_plate, da.created_at, u.full_name, u.email, u.phone
                 FROM driver_applications da
                 JOIN users u ON u.id = da.user_id
                 WHERE da.status = 'pending'
                 ORDER BY da.created_at ASC, da.id ASC"
            );

            $usersStmt = db()->query(
                "SELECT u.id, u.full_name, u.email, u.phone, u.role,
                        CASE WHEN d.id IS NOT NULL THEN 1 ELSE 0 END AS is_driver,
                        da.status AS application_status
                 FROM users u
                 LEFT JOIN drivers d ON d.user_id = u.id
                 LEFT JOIN driver_applications da ON da.user_id = u.id
                 ORDER BY u.id ASC"
            );

            json_out([
                'drivers' => $driverRows,
                'pending_applications' => $appStmt->fetchAll(),
                'users' => $usersStmt->fetchAll(),
            ]);
        }

        json_out($driverRows);

    case 'POST':
        require_role(['dispatcher']);
        $data = json_in();

        $userId = (int) ($data['user_id'] ?? 0);
        $license = trim((string) ($data['license_number'] ?? ''));
        $plate = strtoupper(trim((string) ($data['tricycle_plate'] ?? '')));
        $isAvailable = array_key_exists('is_available', $data) ? (int) (bool) $data['is_available'] : 1;
        $allowRolePromotion = !empty($data['allow_role_promotion']);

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

        $isProtectedAccount = ($userId === 1) || ($targetUser['role'] === 'dispatcher');
        if ($targetUser['role'] !== 'driver') {
            if ($isProtectedAccount) {
                json_out([
                    'error' => "User #{$userId} ({$targetUser['role']}) is protected and cannot have its role changed."
                ], 422);
            }
            if (!$allowRolePromotion) {
                json_out([
                    'error' => "User #{$userId} has role '{$targetUser['role']}'. Confirm role change to 'driver' before registering."
                ], 422);
            }
        }

        try {
            $pdo->beginTransaction();
            if ($targetUser['role'] !== 'driver' && !$isProtectedAccount) {
                $pdo->prepare("UPDATE users SET role = 'driver' WHERE id = ?")->execute([$userId]);
            }

            $ins = $pdo->prepare(
                'INSERT INTO drivers (user_id, license_number, tricycle_plate, is_available)
                 VALUES (?, ?, ?, ?)'
            );
            $ins->execute([$userId, $license, $plate, $isAvailable]);
            $driverId = (int) $pdo->lastInsertId();

            $updApp = $pdo->prepare(
                "UPDATE driver_applications
                 SET status = 'approved',
                     license_number = ?,
                     tricycle_plate = ?,
                     reviewed_at = NOW()
                 WHERE user_id = ?"
            );
            $updApp->execute([$license, $plate, $userId]);

            $pdo->commit();

            json_out([
                'id' => $driverId,
                'user_id' => $userId,
                'license_number' => $license,
                'tricycle_plate' => $plate,
                'is_available' => $isAvailable,
                'verified' => true,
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

        if (
            ($user['role'] ?? '') === 'dispatcher'
            && (
                ($data['action'] ?? '') === 'reject_application'
                || (($data['status'] ?? '') === 'rejected' && !empty($data['application_id']))
            )
        ) {
            $appId = (int) ($data['application_id'] ?? 0);
            if ($appId <= 0) {
                json_out(['error' => 'Missing application_id'], 400);
            }

            $stmt = $pdo->prepare(
                "UPDATE driver_applications
                 SET status = 'rejected', reviewed_at = NOW()
                 WHERE id = ? AND status = 'pending'"
            );
            $stmt->execute([$appId]);

            if ($stmt->rowCount() === 0) {
                json_out(['error' => 'Pending application not found'], 404);
            }

            json_out(['ok' => true, 'application_id' => $appId, 'status' => 'rejected']);
        }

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
<?php
declare(strict_types=1);

require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) ? (int) $_GET['id'] : null;

switch ($method) {
    case 'GET':
        $user = require_auth();
        $pdo = db();

        if ($user['role'] === 'passenger') {
            $stmt = $pdo->prepare(
                'SELECT id, passenger_id, pickup_lat, pickup_lng, status, created_at
                 FROM ride_requests WHERE passenger_id = ? ORDER BY id DESC'
            );
            $stmt->execute([(int) $user['id']]);
            json_out($stmt->fetchAll());
        }

        if ($user['role'] === 'driver') {
            $driver = get_driver_for_user((int) $user['id']);
            if (!$driver) {
                json_out(['error' => 'Driver profile not found'], 404);
            }
            $stmt = $pdo->prepare(
                "SELECT r.id, r.passenger_id, r.pickup_lat, r.pickup_lng, r.status, r.created_at
                 FROM ride_requests r
                 LEFT JOIN trips t ON t.ride_id = r.id AND t.status IN ('accepted','arriving','on_trip')
                 WHERE r.status = 'pending' OR t.driver_id = ?
                 ORDER BY r.id DESC"
            );
            $stmt->execute([(int) $driver['id']]);
            json_out($stmt->fetchAll());
        }

        $stmt = $pdo->query(
            'SELECT r.id, r.passenger_id, u.full_name AS passenger_name,
                    r.pickup_lat, r.pickup_lng, r.status, r.created_at
             FROM ride_requests r
             JOIN users u ON u.id = r.passenger_id
             ORDER BY r.id DESC'
        );
        json_out($stmt->fetchAll());

    case 'POST':
        $user = require_role(['passenger']);
        $data = json_in();
        $lat = $data['pickup_lat'] ?? null;
        $lng = $data['pickup_lng'] ?? null;

        if (!is_valid_coords($lat, $lng)) {
            json_out(['error' => 'Valid pickup_lat and pickup_lng are required'], 422);
        }

        $pdo = db();
        $activeCheck = $pdo->prepare(
            "SELECT id FROM ride_requests
             WHERE passenger_id = ?
               AND status IN ('pending', 'accepted', 'arriving', 'on_trip')
             LIMIT 1"
        );
        $activeCheck->execute([(int) $user['id']]);
        if ($activeCheck->fetch()) {
            json_out([
                'error' => 'You already have an active ride request. You can only book another once it is completed, cancelled, or rejected.'
            ], 409);
        }

        $stmt = $pdo->prepare(
            "INSERT INTO ride_requests (passenger_id, pickup_lat, pickup_lng, status)
             VALUES (?, ?, ?, 'pending')"
        );
        $stmt->execute([(int) $user['id'], (float) $lat, (float) $lng]);

        json_out([
            'id' => (int) $pdo->lastInsertId(),
            'passenger_id' => (int) $user['id'],
            'pickup_lat' => (float) $lat,
            'pickup_lng' => (float) $lng,
            'status' => 'pending'
        ], 201);

    case 'PUT':
        $user = require_auth();
        $data = json_in();
        $rideId = $id ?: (int) ($data['ride_id'] ?? $data['id'] ?? 0);
        $action = trim((string) ($data['action'] ?? 'cancel'));

        if ($rideId <= 0) {
            json_out(['error' => 'Missing ride_id'], 400);
        }

        $pdo = db();
        $stmt = $pdo->prepare('SELECT * FROM ride_requests WHERE id = ? LIMIT 1');
        $stmt->execute([$rideId]);
        $ride = $stmt->fetch();

        if (!$ride) {
            json_out(['error' => 'Ride request not found'], 404);
        }

        // Rule: Passengers can only cancel their own pending ride
        if ($user['role'] === 'passenger') {
            if ((int) $ride['passenger_id'] !== (int) $user['id']) {
                json_out(['error' => 'Forbidden: you can only cancel your own ride'], 403);
            }
            if ($ride['status'] !== 'pending') {
                json_out(['error' => 'Conflict: cannot cancel a ride that is ' . $ride['status']], 409);
            }

            $pdo->prepare("UPDATE ride_requests SET status = 'cancelled' WHERE id = ?")->execute([$rideId]);
            json_out(['ok' => true, 'ride_id' => $rideId, 'status' => 'cancelled']);
        }

        // Rule: Only dispatchers can cancel any ride or reassign to another driver
        if ($user['role'] === 'dispatcher') {
            if ($action === 'cancel') {
                $pdo->beginTransaction();
                $pdo->prepare("UPDATE ride_requests SET status = 'cancelled' WHERE id = ?")->execute([$rideId]);

                $activeStmt = $pdo->prepare(
                    "SELECT id, driver_id FROM trips
                     WHERE ride_id = ? AND status IN ('accepted','arriving','on_trip')"
                );
                $activeStmt->execute([$rideId]);
                foreach ($activeStmt->fetchAll() as $trip) {
                    $pdo->prepare("UPDATE trips SET status = 'cancelled' WHERE id = ?")->execute([(int) $trip['id']]);
                    $pdo->prepare('UPDATE drivers SET is_available = 1 WHERE id = ?')->execute([(int) $trip['driver_id']]);
                }
                $pdo->commit();

                json_out(['ok' => true, 'ride_id' => $rideId, 'status' => 'cancelled']);
            }

            if ($action === 'reassign') {
                $newDriverId = (int) ($data['driver_id'] ?? 0);
                if ($newDriverId <= 0) {
                    json_out(['error' => 'driver_id is required for reassign'], 422);
                }

                $drvStmt = $pdo->prepare('SELECT id FROM drivers WHERE id = ? LIMIT 1');
                $drvStmt->execute([$newDriverId]);
                if (!$drvStmt->fetch()) {
                    json_out(['error' => 'Driver not found'], 404);
                }

                try {
                    $pdo->beginTransaction();

                    $prevStmt = $pdo->prepare(
                        "SELECT id, driver_id FROM trips
                         WHERE ride_id = ? AND status IN ('accepted','arriving','on_trip')"
                    );
                    $prevStmt->execute([$rideId]);
                    foreach ($prevStmt->fetchAll() as $prev) {
                        $pdo->prepare("UPDATE trips SET status = 'reassigned' WHERE id = ?")->execute([(int) $prev['id']]);
                        $pdo->prepare('UPDATE drivers SET is_available = 1 WHERE id = ?')->execute([(int) $prev['driver_id']]);
                    }

                    $pdo->prepare("UPDATE ride_requests SET status = 'accepted' WHERE id = ?")->execute([$rideId]);
                    $pdo->prepare("INSERT INTO trips (ride_id, driver_id, status) VALUES (?, ?, 'accepted')")
                        ->execute([$rideId, $newDriverId]);
                    $pdo->prepare('UPDATE drivers SET is_available = 0 WHERE id = ?')->execute([$newDriverId]);

                    $pdo->commit();
                    json_out(['ok' => true, 'ride_id' => $rideId, 'driver_id' => $newDriverId, 'status' => 'accepted']);
                } catch (PDOException $e) {
                    if ($pdo->inTransaction()) {
                        $pdo->rollBack();
                    }
                    if ((int) ($e->errorInfo[1] ?? 0) === 1062) {
                        json_out(['error' => 'Conflict: driver already has an active trip'], 409);
                    }
                    throw $e;
                }
            }

            json_out(['error' => 'Invalid action'], 422);
        }

        json_out(['error' => 'Forbidden: drivers cannot cancel or reassign rides'], 403);

    default:
        json_out(['error' => 'Method not allowed'], 405);
}
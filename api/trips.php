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

        if ($user['role'] === 'driver') {
            $driver = get_driver_for_user((int) $user['id']);
            if (!$driver) {
                json_out(['error' => 'Driver profile not found'], 404);
            }
            $stmt = $pdo->prepare(
                'SELECT t.*, r.passenger_id, r.pickup_lat, r.pickup_lng
                 FROM trips t
                 JOIN ride_requests r ON r.id = t.ride_id
                 WHERE t.driver_id = ?
                 ORDER BY t.id DESC'
            );
            $stmt->execute([(int) $driver['id']]);
            json_out($stmt->fetchAll());
        }

        if ($user['role'] === 'passenger') {
            $stmt = $pdo->prepare(
                'SELECT t.id, t.ride_id, t.driver_id, t.status, t.accepted_at, t.completed_at,
                        d.tricycle_plate
                 FROM trips t
                 JOIN ride_requests r ON r.id = t.ride_id
                 JOIN drivers d ON d.id = t.driver_id
                 WHERE r.passenger_id = ?
                 ORDER BY t.id DESC'
            );
            $stmt->execute([(int) $user['id']]);
            json_out($stmt->fetchAll());
        }

        $stmt = $pdo->query(
            'SELECT t.*, d.tricycle_plate, r.passenger_id
             FROM trips t
             JOIN drivers d ON d.id = t.driver_id
             JOIN ride_requests r ON r.id = t.ride_id
             ORDER BY t.id DESC'
        );
        json_out($stmt->fetchAll());

    case 'POST':
        $user = require_role(['driver']);
        $data = json_in();
        $rideId = (int) ($data['ride_id'] ?? 0);

        if ($rideId <= 0) {
            json_out(['error' => 'ride_id is required'], 422);
        }

        $driver = get_driver_for_user((int) $user['id']);
        if (!$driver) {
            json_out(['error' => 'Driver profile not found'], 404);
        }

        [$status, $payload] = accept_ride_atomically($rideId, (int) $driver['id']);
        json_out($payload, $status);

    case 'PUT':
        $user = require_role(['driver', 'dispatcher']);
        $data = json_in();
        $tripId = $id ?: (int) ($data['trip_id'] ?? $data['id'] ?? 0);
        $nextStatus = trim((string) ($data['status'] ?? ''));

        $allowed = $user['role'] === 'dispatcher'
            ? ['arriving', 'on_trip', 'completed', 'cancelled']
            : ['arriving', 'on_trip', 'completed'];

        if ($tripId <= 0 || !in_array($nextStatus, $allowed, true)) {
            json_out([
                'error' => $user['role'] === 'dispatcher'
                    ? 'trip_id and valid status (arriving, on_trip, completed, cancelled) are required'
                    : 'trip_id and valid status (arriving, on_trip, completed) are required'
            ], 422);
        }

        $pdo = db();
        $stmt = $pdo->prepare('SELECT * FROM trips WHERE id = ? LIMIT 1');
        $stmt->execute([$tripId]);
        $trip = $stmt->fetch();
        if (!$trip) {
            json_out(['error' => 'Trip not found'], 404);
        }

        if ($user['role'] === 'driver') {
            $driver = get_driver_for_user((int) $user['id']);
            if (!$driver || (int) $trip['driver_id'] !== (int) $driver['id']) {
                json_out(['error' => 'Forbidden: not your assigned trip'], 403);
            }
        }

        if (in_array($trip['status'], ['completed', 'cancelled', 'reassigned'], true)) {
            json_out(['error' => 'Conflict: trip is already ' . $trip['status']], 409);
        }

        if ($nextStatus === 'cancelled' && !in_array($trip['status'], ['accepted', 'arriving'], true)) {
            json_out([
                'error' => 'Conflict: trip can only be cancelled while accepted or arriving (currently ' . $trip['status'] . ')'
            ], 409);
        }

        $pdo->beginTransaction();
        if ($nextStatus === 'completed') {
            $pdo->prepare("UPDATE trips SET status = 'completed', completed_at = CURRENT_TIMESTAMP WHERE id = ?")
                ->execute([$tripId]);
            $pdo->prepare("UPDATE ride_requests SET status = 'completed' WHERE id = ?")
                ->execute([(int) $trip['ride_id']]);
            $pdo->prepare('UPDATE drivers SET is_available = 1 WHERE id = ?')
                ->execute([(int) $trip['driver_id']]);
        } elseif ($nextStatus === 'cancelled') {
            $pdo->prepare("UPDATE trips SET status = 'cancelled' WHERE id = ?")
                ->execute([$tripId]);
            $pdo->prepare("UPDATE ride_requests SET status = 'cancelled' WHERE id = ?")
                ->execute([(int) $trip['ride_id']]);
            $pdo->prepare('UPDATE drivers SET is_available = 1 WHERE id = ?')
                ->execute([(int) $trip['driver_id']]);
        } else {
            $pdo->prepare('UPDATE trips SET status = ? WHERE id = ?')
                ->execute([$nextStatus, $tripId]);
            $pdo->prepare('UPDATE ride_requests SET status = ? WHERE id = ?')
                ->execute([$nextStatus, (int) $trip['ride_id']]);
        }
        $pdo->commit();

        json_out(['ok' => true, 'trip_id' => $tripId, 'status' => $nextStatus]);

    default:
        json_out(['error' => 'Method not allowed'], 405);
}
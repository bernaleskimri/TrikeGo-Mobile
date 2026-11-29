<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

function is_valid_coords($lat, $lng): bool {
    if (!is_numeric($lat) || !is_numeric($lng)) {
        return false;
    }
    $latVal = (float) $lat;
    $lngVal = (float) $lng;
    return ($latVal >= -90.0 && $latVal <= 90.0) && ($lngVal >= -180.0 && $lngVal <= 180.0);
}

/**
 * Rule: First driver to accept secures the trip.
 * Uses a transaction + conditional UPDATE so a second driver gets 409 Conflict.
 */
function accept_ride_atomically(int $rideId, int $driverId): array {
    $pdo = db();

    try {
        $pdo->beginTransaction();

        $drvStmt = $pdo->prepare('SELECT id FROM drivers WHERE id = ? LIMIT 1');
        $drvStmt->execute([$driverId]);
        if (!$drvStmt->fetch()) {
            $pdo->rollBack();
            return [404, ['error' => 'Driver profile not found']];
        }

        $rideStmt = $pdo->prepare('SELECT id, status FROM ride_requests WHERE id = ? LIMIT 1');
        $rideStmt->execute([$rideId]);
        $ride = $rideStmt->fetch();
        if (!$ride) {
            $pdo->rollBack();
            return [404, ['error' => 'Ride request not found']];
        }

        $updRide = $pdo->prepare(
            "UPDATE ride_requests SET status = 'accepted' WHERE id = ? AND status = 'pending'"
        );
        $updRide->execute([$rideId]);

        if ($updRide->rowCount() === 0) {
            $pdo->rollBack();
            return [409, ['error' => 'Ride has already been accepted or is no longer pending']];
        }

        $insTrip = $pdo->prepare(
            "INSERT INTO trips (ride_id, driver_id, status) VALUES (?, ?, 'accepted')"
        );
        $insTrip->execute([$rideId, $driverId]);
        $tripId = (int) $pdo->lastInsertId();

        $updDriver = $pdo->prepare('UPDATE drivers SET is_available = 0 WHERE id = ?');
        $updDriver->execute([$driverId]);

        $pdo->commit();

        return [201, [
            'ok' => true,
            'trip_id' => $tripId,
            'ride_id' => $rideId,
            'driver_id' => $driverId,
            'status' => 'accepted'
        ]];
    } catch (PDOException $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        if ((int) ($e->errorInfo[1] ?? 0) === 1062) {
            return [409, ['error' => 'Active trip conflict']];
        }
        throw $e;
    }
}
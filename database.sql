-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Dec 07, 2026 at 04:54 PM
-- Server version: 10.11.16-MariaDB
-- PHP Version: 8.5.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `trikego`
--

-- --------------------------------------------------------

--
-- Table structure for table `drivers`
--

DROP TABLE IF EXISTS `drivers`;
CREATE TABLE `drivers` (
  `id` int(10) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `license_number` varchar(30) NOT NULL,
  `tricycle_plate` varchar(15) NOT NULL,
  `is_available` tinyint(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `drivers`
--

INSERT INTO `drivers` (`id`, `user_id`, `license_number`, `tricycle_plate`, `is_available`) VALUES
(1, 2, 'N01-23-456789', 'ABC-1234', 1),
(2, 3, 'N01-23-987654', 'XYZ-5678', 1),
(5, 8, '789', 'KIM', 1),
(8, 5, '14241', '235123', 1);

-- --------------------------------------------------------

--
-- Table structure for table `driver_applications`
--

DROP TABLE IF EXISTS `driver_applications`;
CREATE TABLE `driver_applications` (
  `id` int(10) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `license_number` varchar(64) DEFAULT NULL,
  `tricycle_plate` varchar(32) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `reviewed_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `ride_requests`
--

DROP TABLE IF EXISTS `ride_requests`;
CREATE TABLE `ride_requests` (
  `id` int(10) UNSIGNED NOT NULL,
  `passenger_id` int(10) UNSIGNED NOT NULL,
  `pickup_lat` decimal(10,7) NOT NULL,
  `pickup_lng` decimal(10,7) NOT NULL,
  `status` enum('pending','accepted','arriving','on_trip','completed','cancelled') NOT NULL DEFAULT 'pending',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `ride_requests`
--

INSERT INTO `ride_requests` (`id`, `passenger_id`, `pickup_lat`, `pickup_lng`, `status`, `created_at`) VALUES
(1, 4, 8.4542000, 124.6319000, 'completed', '2026-12-07 15:53:40'),
(2, 4, 8.4542000, 124.6319000, 'cancelled', '2026-12-07 15:54:02');

-- --------------------------------------------------------

--
-- Table structure for table `trips`
--

DROP TABLE IF EXISTS `trips`;
CREATE TABLE `trips` (
  `id` int(10) UNSIGNED NOT NULL,
  `ride_id` int(10) UNSIGNED NOT NULL,
  `driver_id` int(10) UNSIGNED NOT NULL,
  `status` enum('accepted','arriving','on_trip','completed','cancelled','reassigned') NOT NULL DEFAULT 'accepted',
  `accepted_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `completed_at` timestamp NULL DEFAULT NULL,
  `active_ride_id` int(10) UNSIGNED GENERATED ALWAYS AS (if(`status` in ('accepted','arriving','on_trip'),`ride_id`,NULL)) STORED,
  `active_driver_id` int(10) UNSIGNED GENERATED ALWAYS AS (if(`status` in ('accepted','arriving','on_trip'),`driver_id`,NULL)) STORED
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `trips`
--

INSERT INTO `trips` (`id`, `ride_id`, `driver_id`, `status`, `accepted_at`, `completed_at`) VALUES
(1, 1, 1, 'completed', '2026-12-07 15:53:53', '2026-12-07 15:53:57');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id` int(10) UNSIGNED NOT NULL,
  `full_name` varchar(100) NOT NULL,
  `email` varchar(120) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('passenger','driver','dispatcher') NOT NULL DEFAULT 'passenger',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `full_name`, `email`, `phone`, `password_hash`, `role`, `created_at`) VALUES
(1, 'Dispatcher Dina', 'dispatcher@trikego.test', '09170000001', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'dispatcher', '2026-11-29 03:34:37'),
(2, 'Pedro Driver', 'pedro@trikego.test', '09170000002', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'driver', '2026-11-29 03:34:37'),
(3, 'Juan Driver', 'juan@trikego.test', '09170000003', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'driver', '2026-11-29 03:34:37'),
(4, 'Maria Passenger', 'maria@trikego.test', '09170000004', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'passenger', '2026-11-29 03:34:37'),
(5, 'Ana Passenger', 'ana@trikego.test', '09170000005', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'driver', '2026-11-29 03:34:37'),
(6, 'Kimri H. Bernales', 'bernales555kf@gmail.com', NULL, '$2y$12$t1hcBdqmBfWQM382rAAOwuCMpioDzqYymLB8/.NXKEHf4EQUiU34K', 'driver', '2026-12-07 06:53:48'),
(7, 'Kimri Bernales', 'occbernaleskimri@gmail.com', NULL, '$2y$12$fLxqCAi2L46YDI6Duk.dluR.OjIPFDfgCoej.78YWO/hS/mZskCTW', 'driver', '2026-12-07 07:18:02'),
(8, 'bernaleskimri', 'occ.bernaleskimri@gmail.com', NULL, '$2y$12$8WUxFvZDKJ0wI7PQkgzj9.IQDg0KutwzldIDrqPwWHiMtc9VI5KnG', 'driver', '2026-12-07 07:18:44'),
(9, 'Kimri Bernales', 'bernales@gmail.com', NULL, '$2y$12$9c7lwfKeEUBYSKZZDP8CGekI25pLXj2j0aySh6aPJcVz4YT8.5jB2', 'passenger', '2026-12-07 07:21:30');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `drivers`
--
ALTER TABLE `drivers`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `user_id` (`user_id`),
  ADD UNIQUE KEY `license_number` (`license_number`),
  ADD UNIQUE KEY `tricycle_plate` (`tricycle_plate`);

--
-- Indexes for table `driver_applications`
--
ALTER TABLE `driver_applications`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `user_id` (`user_id`);

--
-- Indexes for table `ride_requests`
--
ALTER TABLE `ride_requests`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_ride_status` (`status`,`created_at`),
  ADD KEY `idx_ride_passenger` (`passenger_id`);

--
-- Indexes for table `trips`
--
ALTER TABLE `trips`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_one_active_trip_per_ride` (`active_ride_id`),
  ADD UNIQUE KEY `uq_one_active_trip_per_driver` (`active_driver_id`),
  ADD KEY `fk_trip_ride` (`ride_id`),
  ADD KEY `idx_trip_driver` (`driver_id`),
  ADD KEY `idx_trip_status` (`status`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `drivers`
--
ALTER TABLE `drivers`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `driver_applications`
--
ALTER TABLE `driver_applications`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `ride_requests`
--
ALTER TABLE `ride_requests`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `trips`
--
ALTER TABLE `trips`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `drivers`
--
ALTER TABLE `drivers`
  ADD CONSTRAINT `fk_drivers_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `driver_applications`
--
ALTER TABLE `driver_applications`
  ADD CONSTRAINT `fk_driver_app_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `ride_requests`
--
ALTER TABLE `ride_requests`
  ADD CONSTRAINT `fk_ride_passenger` FOREIGN KEY (`passenger_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `trips`
--
ALTER TABLE `trips`
  ADD CONSTRAINT `fk_trip_driver` FOREIGN KEY (`driver_id`) REFERENCES `drivers` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_trip_ride` FOREIGN KEY (`ride_id`) REFERENCES `ride_requests` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;

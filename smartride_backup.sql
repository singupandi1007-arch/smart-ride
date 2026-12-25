-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: smartride_db
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `bikes`
--

DROP TABLE IF EXISTS `bikes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `bikes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `bike_name` varchar(120) NOT NULL,
  `brand` varchar(100) NOT NULL,
  `model` varchar(100) NOT NULL,
  `registration_number` varchar(50) DEFAULT NULL,
  `last_oil_change_odometer` decimal(10,2) NOT NULL DEFAULT '0.00',
  `current_odometer` decimal(10,2) NOT NULL DEFAULT '0.00',
  `oil_change_interval_km` decimal(10,2) NOT NULL DEFAULT '3000.00',
  `recommended_front_psi` decimal(5,2) NOT NULL DEFAULT '29.00',
  `recommended_rear_psi` decimal(5,2) NOT NULL DEFAULT '33.00',
  `max_engine_temp_c` decimal(5,2) NOT NULL DEFAULT '105.00',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_bikes_user` (`user_id`),
  CONSTRAINT `bikes_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `bikes`
--

LOCK TABLES `bikes` WRITE;
/*!40000 ALTER TABLE `bikes` DISABLE KEYS */;
INSERT INTO `bikes` VALUES (1,1,'MASS','Honda','Classic 350',NULL,5000.00,5000.00,3000.00,29.00,33.00,105.00,1,'2026-12-25 06:29:43','2026-12-25 06:29:43'),(2,1,'Drift','Yamaha','FZ',NULL,3000.00,3000.00,2000.00,29.00,33.00,105.00,1,'2026-12-25 06:32:40','2026-12-25 06:32:40');
/*!40000 ALTER TABLE `bikes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `engine_temperature_records`
--

DROP TABLE IF EXISTS `engine_temperature_records`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `engine_temperature_records` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `bike_id` int NOT NULL,
  `temperature_c` decimal(5,2) NOT NULL,
  `threshold_c` decimal(5,2) NOT NULL,
  `status` enum('Normal','High Temperature Warning') NOT NULL,
  `is_sample_data` tinyint(1) NOT NULL DEFAULT '0',
  `measurement_source` varchar(100) DEFAULT 'External Thermometer',
  `notes` varchar(255) DEFAULT NULL,
  `recorded_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  KEY `idx_temp_bike` (`bike_id`),
  CONSTRAINT `engine_temperature_records_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `engine_temperature_records_ibfk_2` FOREIGN KEY (`bike_id`) REFERENCES `bikes` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `engine_temperature_records`
--

LOCK TABLES `engine_temperature_records` WRITE;
/*!40000 ALTER TABLE `engine_temperature_records` DISABLE KEYS */;
INSERT INTO `engine_temperature_records` VALUES (1,1,1,105.00,105.00,'Normal',0,'External Thermometer',NULL,'2026-12-25 06:31:00'),(2,1,1,86.00,105.00,'Normal',1,'Demo Sample Mode','Demo Sample Mode entry','2026-12-25 06:31:07'),(3,1,1,114.00,105.00,'High Temperature Warning',1,'Demo Sample Mode','Demo Sample Mode entry','2026-12-25 06:31:08');
/*!40000 ALTER TABLE `engine_temperature_records` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `gps_distance_records`
--

DROP TABLE IF EXISTS `gps_distance_records`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `gps_distance_records` (
  `id` int NOT NULL AUTO_INCREMENT,
  `ride_session_id` int NOT NULL,
  `latitude` decimal(10,7) NOT NULL,
  `longitude` decimal(10,7) NOT NULL,
  `accuracy_m` decimal(8,2) DEFAULT NULL,
  `speed_kmh` decimal(8,2) DEFAULT NULL,
  `segment_distance_km` decimal(10,5) NOT NULL DEFAULT '0.00000',
  `is_valid` tinyint(1) NOT NULL DEFAULT '1',
  `filter_reason` varchar(100) DEFAULT NULL,
  `recorded_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_gps_ride` (`ride_session_id`),
  CONSTRAINT `gps_distance_records_ibfk_1` FOREIGN KEY (`ride_session_id`) REFERENCES `ride_sessions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `gps_distance_records`
--

LOCK TABLES `gps_distance_records` WRITE;
/*!40000 ALTER TABLE `gps_distance_records` DISABLE KEYS */;
INSERT INTO `gps_distance_records` VALUES (1,1,9.5107240,78.0946190,500.00,0.00,0.00000,0,'Poor GPS accuracy (500.0m > 35m)','2026-12-25 06:30:03');
/*!40000 ALTER TABLE `gps_distance_records` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `bike_id` int DEFAULT NULL,
  `type` enum('upcoming_oil_change','oil_change_warning','oil_change_due','low_tyre_pressure','high_tyre_pressure','high_engine_temperature') NOT NULL,
  `severity` enum('info','warning','critical') NOT NULL DEFAULT 'info',
  `title` varchar(180) NOT NULL,
  `message` text NOT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `bike_id` (`bike_id`),
  KEY `idx_notif_user_read` (`user_id`,`is_read`),
  CONSTRAINT `notifications_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `notifications_ibfk_2` FOREIGN KEY (`bike_id`) REFERENCES `bikes` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notifications`
--

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
INSERT INTO `notifications` VALUES (1,1,1,'low_tyre_pressure','warning','Low Tyre Pressure: MASS','Front: 23 PSI (Low Pressure), Rear: 28 PSI (Low Pressure). Recommended: 29.00/33.00 PSI.',0,'2026-12-25 06:30:39'),(2,1,1,'high_engine_temperature','critical','High Engine Temperature: MASS','Recorded 114°C (threshold: 105°C) [Demo Sample]. Allow engine to cool down.',0,'2026-12-25 06:31:08');
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `oil_change_records`
--

DROP TABLE IF EXISTS `oil_change_records`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `oil_change_records` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `bike_id` int NOT NULL,
  `odometer_reading` decimal(10,2) NOT NULL,
  `oil_grade` varchar(50) DEFAULT NULL,
  `notes` text,
  `changed_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  KEY `idx_oil_bike` (`bike_id`),
  CONSTRAINT `oil_change_records_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `oil_change_records_ibfk_2` FOREIGN KEY (`bike_id`) REFERENCES `bikes` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `oil_change_records`
--

LOCK TABLES `oil_change_records` WRITE;
/*!40000 ALTER TABLE `oil_change_records` DISABLE KEYS */;
INSERT INTO `oil_change_records` VALUES (1,1,2,3000.00,'10W-40',NULL,'2026-12-25 08:29:16','2026-12-25 08:29:16');
/*!40000 ALTER TABLE `oil_change_records` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ride_sessions`
--

DROP TABLE IF EXISTS `ride_sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ride_sessions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `bike_id` int NOT NULL,
  `status` enum('active','paused','completed') NOT NULL DEFAULT 'active',
  `total_distance_km` decimal(10,4) NOT NULL DEFAULT '0.0000',
  `valid_points_count` int NOT NULL DEFAULT '0',
  `filtered_points_count` int NOT NULL DEFAULT '0',
  `started_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `paused_at` timestamp NULL DEFAULT NULL,
  `ended_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_rides_bike` (`bike_id`),
  KEY `idx_rides_user_status` (`user_id`,`status`),
  CONSTRAINT `ride_sessions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `ride_sessions_ibfk_2` FOREIGN KEY (`bike_id`) REFERENCES `bikes` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ride_sessions`
--

LOCK TABLES `ride_sessions` WRITE;
/*!40000 ALTER TABLE `ride_sessions` DISABLE KEYS */;
INSERT INTO `ride_sessions` VALUES (1,1,1,'completed',0.0000,0,1,'2026-12-25 06:29:51',NULL,'2026-12-25 06:30:16','2026-12-25 06:29:51','2026-12-25 06:30:16');
/*!40000 ALTER TABLE `ride_sessions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tyre_pressure_records`
--

DROP TABLE IF EXISTS `tyre_pressure_records`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tyre_pressure_records` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `bike_id` int NOT NULL,
  `front_psi` decimal(5,2) NOT NULL,
  `rear_psi` decimal(5,2) NOT NULL,
  `front_status` enum('Normal','Low Pressure','High Pressure') NOT NULL,
  `rear_status` enum('Normal','Low Pressure','High Pressure') NOT NULL,
  `notes` varchar(255) DEFAULT NULL,
  `recorded_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  KEY `idx_tyre_bike` (`bike_id`),
  CONSTRAINT `tyre_pressure_records_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `tyre_pressure_records_ibfk_2` FOREIGN KEY (`bike_id`) REFERENCES `bikes` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tyre_pressure_records`
--

LOCK TABLES `tyre_pressure_records` WRITE;
/*!40000 ALTER TABLE `tyre_pressure_records` DISABLE KEYS */;
INSERT INTO `tyre_pressure_records` VALUES (1,1,1,23.00,28.00,'Low Pressure','Low Pressure',NULL,'2026-12-25 06:30:39');
/*!40000 ALTER TABLE `tyre_pressure_records` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(120) NOT NULL,
  `email` varchar(180) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'Narmatha R','narmathajerry@gmail.com','$2b$10$QgtxVYHBjBM9eXydL3yO8unKJ5KkNdXssyYTSWxPiCPYZ7xjkCb1y','+918682094720','2026-12-25 06:28:08','2026-12-25 06:28:08');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-25 14:40:07

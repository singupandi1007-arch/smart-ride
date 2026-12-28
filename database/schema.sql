-- SmartRide Database Schema (MySQL 8.0+)
CREATE DATABASE IF NOT EXISTS smartride_db;
USE smartride_db;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(180) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(30) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. Bikes Table
CREATE TABLE IF NOT EXISTS bikes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  bike_name VARCHAR(120) NOT NULL,
  brand VARCHAR(100) NOT NULL,
  model VARCHAR(100) NOT NULL,
  registration_number VARCHAR(50) NULL,
  last_oil_change_odometer DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  current_odometer DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  oil_change_interval_km DECIMAL(10, 2) NOT NULL DEFAULT 3000.00,
  recommended_front_psi DECIMAL(5, 2) NOT NULL DEFAULT 29.00,
  recommended_rear_psi DECIMAL(5, 2) NOT NULL DEFAULT 33.00,
  min_engine_temp_c DECIMAL(5, 2) NOT NULL DEFAULT 80.00,
  max_engine_temp_c DECIMAL(5, 2) NOT NULL DEFAULT 105.00,
  critical_engine_temp_c DECIMAL(5, 2) NOT NULL DEFAULT 120.00,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_bikes_user (user_id)
);

-- 3. Ride Sessions Table
CREATE TABLE IF NOT EXISTS ride_sessions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  bike_id INT NOT NULL,
  status ENUM('active', 'paused', 'completed') NOT NULL DEFAULT 'active',
  total_distance_km DECIMAL(10, 4) NOT NULL DEFAULT 0.0000,
  valid_points_count INT NOT NULL DEFAULT 0,
  filtered_points_count INT NOT NULL DEFAULT 0,
  started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  paused_at TIMESTAMP NULL,
  ended_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (bike_id) REFERENCES bikes(id) ON DELETE CASCADE,
  INDEX idx_rides_bike (bike_id),
  INDEX idx_rides_user_status (user_id, status)
);

-- 4. GPS Distance Records Table
CREATE TABLE IF NOT EXISTS gps_distance_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ride_session_id INT NOT NULL,
  latitude DECIMAL(10, 7) NOT NULL,
  longitude DECIMAL(10, 7) NOT NULL,
  accuracy_m DECIMAL(8, 2) NULL,
  speed_kmh DECIMAL(8, 2) NULL,
  segment_distance_km DECIMAL(10, 5) NOT NULL DEFAULT 0.00000,
  is_valid BOOLEAN NOT NULL DEFAULT TRUE,
  filter_reason VARCHAR(100) NULL,
  recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (ride_session_id) REFERENCES ride_sessions(id) ON DELETE CASCADE,
  INDEX idx_gps_ride (ride_session_id)
);

-- 5. Oil Change Records Table
CREATE TABLE IF NOT EXISTS oil_change_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  bike_id INT NOT NULL,
  odometer_reading DECIMAL(10, 2) NOT NULL,
  oil_grade VARCHAR(50) NULL,
  notes TEXT NULL,
  changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (bike_id) REFERENCES bikes(id) ON DELETE CASCADE,
  INDEX idx_oil_bike (bike_id)
);

-- 6. Tyre Pressure Records Table
CREATE TABLE IF NOT EXISTS tyre_pressure_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  bike_id INT NOT NULL,
  front_psi DECIMAL(5, 2) NOT NULL,
  rear_psi DECIMAL(5, 2) NOT NULL,
  front_status ENUM('Normal', 'Low Pressure', 'High Pressure') NOT NULL,
  rear_status ENUM('Normal', 'Low Pressure', 'High Pressure') NOT NULL,
  notes VARCHAR(255) NULL,
  recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (bike_id) REFERENCES bikes(id) ON DELETE CASCADE,
  INDEX idx_tyre_bike (bike_id)
);

-- 7. Engine Temperature Records Table
CREATE TABLE IF NOT EXISTS engine_temperature_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  bike_id INT NOT NULL,
  temperature_c DECIMAL(5, 2) NOT NULL,
  threshold_c DECIMAL(5, 2) NOT NULL,
  status ENUM('Very Low Temperature', 'Normal', 'High Temperature Warning', 'Critical Temperature') NOT NULL,
  is_sample_data BOOLEAN NOT NULL DEFAULT FALSE,
  measurement_source VARCHAR(100) NULL DEFAULT 'External Thermometer',
  notes VARCHAR(255) NULL,
  recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (bike_id) REFERENCES bikes(id) ON DELETE CASCADE,
  INDEX idx_temp_bike (bike_id)
);

-- 8. Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  bike_id INT NULL,
  type ENUM(
    'upcoming_oil_change',
    'oil_change_warning',
    'oil_change_due',
    'low_tyre_pressure',
    'high_tyre_pressure',
    'very_low_engine_temperature',
    'high_engine_temperature',
    'critical_engine_temperature'
  ) NOT NULL,
  category VARCHAR(50) NOT NULL DEFAULT 'general',
  severity ENUM('info', 'warning', 'critical') NOT NULL DEFAULT 'info',
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (bike_id) REFERENCES bikes(id) ON DELETE SET NULL,
  INDEX idx_notif_user_read (user_id, is_read)
);

-- 9. Web Push Subscriptions Table
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  endpoint VARCHAR(512) NOT NULL,
  p256dh VARCHAR(255) NOT NULL,
  auth VARCHAR(255) NOT NULL,
  user_agent VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_user_endpoint (user_id, endpoint),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_push_user (user_id)
);

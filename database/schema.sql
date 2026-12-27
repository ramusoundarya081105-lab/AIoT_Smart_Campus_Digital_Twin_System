-- =============================================================================
-- AIoT-Powered Smart Campus Digital Twin
-- Planned MySQL Schema (Next Phase — Not Yet Enabled)
-- =============================================================================

CREATE DATABASE IF NOT EXISTS smart_campus_twin
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE smart_campus_twin;

CREATE TABLE IF NOT EXISTS classrooms (
  id VARCHAR(32) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  esp32_ip VARCHAR(64) NULL,
  capacity INT DEFAULT 40,
  status ENUM('active', 'sensor_not_connected') DEFAULT 'sensor_not_connected',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sensor_readings (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  classroom_id VARCHAR(32) NOT NULL,
  recorded_at TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3),
  students INT NULL,
  classroom_status VARCHAR(32) NULL,
  temperature DECIMAL(5,2) NULL,
  humidity DECIMAL(5,2) NULL,
  light_status VARCHAR(16) NULL,
  water_level DECIMAL(5,2) NULL,
  water_status VARCHAR(32) NULL,
  -- Future sensor columns (NULL until hardware is installed)
  power_watts DECIMAL(8,2) NULL,
  voltage_v DECIMAL(6,2) NULL,
  current_ma DECIMAL(8,2) NULL,
  air_quality_aqi INT NULL,
  INDEX idx_classroom_time (classroom_id, recorded_at),
  CONSTRAINT fk_readings_classroom
    FOREIGN KEY (classroom_id) REFERENCES classrooms(id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS alert_events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  classroom_id VARCHAR(32) NULL,
  severity ENUM('info', 'warning', 'critical') NOT NULL,
  category ENUM('water', 'connection', 'environment', 'energy', 'anomaly') NOT NULL,
  message VARCHAR(255) NOT NULL,
  reading_value DECIMAL(8,2) NULL,
  acknowledged BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_alert_created (created_at)
);

CREATE TABLE IF NOT EXISTS ml_predictions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  model_name VARCHAR(64) NOT NULL,
  target_metric VARCHAR(64) NOT NULL,
  horizon_minutes INT NOT NULL,
  predicted_value DECIMAL(10,3) NOT NULL,
  confidence DECIMAL(5,4) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT IGNORE INTO classrooms (id, name, esp32_ip, capacity, status) VALUES
  ('classroom-1', 'Classroom 1 (Block A)', '10.30.92.159', 40, 'active'),
  ('classroom-2', 'Classroom 2 (Block B)', NULL, 40, 'sensor_not_connected');

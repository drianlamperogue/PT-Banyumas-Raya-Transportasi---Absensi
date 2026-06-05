-- ============================================
-- Database: Absensi Transportasi Banyumas
-- Table: kendaraan
-- Description: Master data for vehicles (kendaraan)
-- Created: 2026-04-14
-- ============================================

-- Create database if not exists
CREATE DATABASE IF NOT EXISTS `absensi_trans_banyumas` 
DEFAULT CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

USE `absensi_trans_banyumas`;

-- Drop existing table if you want to recreate (CAUTION: This will delete all data)
-- DROP TABLE IF EXISTS `kendaraan`;

-- Create kendaraan table
CREATE TABLE IF NOT EXISTS `kendaraan` (
  `id_kendaraan` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `urutan` INT UNSIGNED DEFAULT NULL COMMENT 'Urutan kendaraan',
  `kor_kendaraan` VARCHAR(50) NOT NULL COMMENT 'Koridor kendaraan (e.g., Koridor 1, Koridor 2)',
  `lambung` VARCHAR(50) NOT NULL COMMENT 'Nomor lambung kendaraan (e.g., ARM 001, BUS 123)',
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Record created timestamp',
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Record updated timestamp',
  PRIMARY KEY (`id_kendaraan`),
  UNIQUE KEY `idx_kendaraan_unique` (`kor_kendaraan`, `lambung`),
  KEY `idx_urutan` (`urutan`),
  KEY `idx_kor_kendaraan` (`kor_kendaraan`)
) ENGINE=InnoDB 
  DEFAULT CHARSET=utf8mb4 
  COLLATE=utf8mb4_unicode_ci 
  COMMENT='Master data kendaraan transportasi';

-- Insert sample data for testing (optional - remove if not needed)
INSERT INTO `kendaraan` (`urutan`, `kor_kendaraan`, `lambung`) VALUES
  (1, 'Koridor 1', 'ARM 001'),
  (2, 'Koridor 1', 'ARM 002'),
  (3, 'Koridor 2', 'BUS 201'),
  (4, 'Koridor 2', 'BUS 202'),
  (5, 'Koridor 3', 'ARM 301'),
  (6, 'Koridor 3', 'BUS 302'),
  (7, 'Koridor 4', 'ARM 401'),
  (8, 'Koridor 5', 'BUS 501')
ON DUPLICATE KEY UPDATE 
  `urutan` = VALUES(`urutan`),
  `lambung` = VALUES(`lambung`);

-- ============================================
-- Table Structure Summary:
-- ============================================
-- Column Name      | Type              | Constraints
-- -----------------|-------------------|----------------------------------
-- id_kendaraan     | INT UNSIGNED      | PRIMARY KEY, AUTO_INCREMENT
-- urutan           | INT UNSIGNED      | NULLABLE, INDEX
-- kor_kendaraan    | VARCHAR(50)       | NOT NULL, INDEX
-- lambung          | VARCHAR(50)       | NOT NULL, INDEX
-- created_at       | TIMESTAMP         | DEFAULT CURRENT_TIMESTAMP
-- updated_at       | TIMESTAMP         | DEFAULT CURRENT_TIMESTAMP ON UPDATE
-- ============================================

-- Verify table creation
SHOW TABLES LIKE 'kendaraan';
DESCRIBE `kendaraan`;

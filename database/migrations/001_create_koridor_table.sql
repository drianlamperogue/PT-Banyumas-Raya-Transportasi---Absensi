-- ============================================================================
-- Database Migration: Koridor Table
-- ============================================================================
-- Description: Creates the koridor table for managing bus route definitions
-- Date: 2026-04-11
-- Author: Admin Panel
-- ============================================================================

-- Drop existing koridor table if it exists (backup old structure)
DROP TABLE IF EXISTS `koridor_old_backup`;
RENAME TABLE `koridor` TO `koridor_old_backup`;

-- Create koridor table with proper structure
CREATE TABLE IF NOT EXISTS `koridor` (
    `id_koridor` INT AUTO_INCREMENT PRIMARY KEY,
    `kode_koridor` VARCHAR(20) NOT NULL UNIQUE COMMENT 'Koridor code (e.g., K1, K2)',
    `nama_koridor` VARCHAR(100) NOT NULL UNIQUE COMMENT 'Koridor name (e.g., Koridor 1)',
    `rute` TEXT NOT NULL COMMENT 'Route description (e.g., Terminal Bulupitu - Kebondalem)',
    `status_aktif` TINYINT(1) DEFAULT 1 COMMENT 'Active status (1 = active, 0 = inactive)',
    `keterangan` TEXT COMMENT 'Additional notes or description',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX `idx_status_aktif` (`status_aktif`),
    INDEX `idx_kode_koridor` (`kode_koridor`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Master data for bus corridor/route definitions';

-- ============================================================================
-- Insert default koridor data (based on existing hardcoded values)
-- ============================================================================
INSERT INTO `koridor` (`kode_koridor`, `nama_koridor`, `rute`, `status_aktif`, `keterangan`) VALUES
('K1', 'Koridor 1', 'Terminal Bulupitu - Kebondalem', 1, 'Rute utama terminal kota'),
('K2', 'Koridor 2', 'Terminal Notog - Baturraden', 1, 'Rute wisata Baturraden'),
('K3', 'Koridor 3', 'Terminal Bulupitu - Terminal Kebasen', 1, 'Rute antar terminal'),
('K4', 'Koridor 4', 'Terminal Wangon - Purwokerto', 1, 'Rute penghubung kota'),
('K5', 'Koridor 5', 'Terminal Ajibarang - Purwokerto', 1, 'Rute daerah Ajibarang')
ON DUPLICATE KEY UPDATE 
    `rute` = VALUES(`rute`),
    `updated_at` = CURRENT_TIMESTAMP;

-- ============================================================================
-- Create view for koridor usage statistics (optional, for analytics)
-- ============================================================================
CREATE OR REPLACE VIEW `koridor_usage_stats` AS
SELECT 
    k.id_koridor,
    k.kode_koridor,
    k.nama_koridor,
    COUNT(a.id_absensi) AS total_penggunaan,
    COUNT(DISTINCT a.id_karyawan) AS jumlah_karyawan,
    MAX(a.tanggal) AS terakhir_digunakan
FROM koridor k
LEFT JOIN absensi a ON k.nama_koridor = a.koridor
GROUP BY k.id_koridor, k.kode_koridor, k.nama_koridor
ORDER BY k.kode_koridor;

-- ============================================================================
-- Migration complete
-- ============================================================================

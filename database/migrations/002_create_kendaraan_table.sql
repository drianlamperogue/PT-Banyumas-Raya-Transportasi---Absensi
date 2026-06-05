-- Migration: Create kendaraan table
-- Date: 2026-04-14
-- Description: Vehicle management table for attendance system

CREATE TABLE IF NOT EXISTS kendaraan (
    id_kendaraan INT AUTO_INCREMENT PRIMARY KEY,
    nomor_polisi VARCHAR(20) NOT NULL UNIQUE,
    nama_kendaraan VARCHAR(100) NOT NULL,
    jenis VARCHAR(50) NOT NULL,
    merk VARCHAR(50) DEFAULT '',
    tahun YEAR NULL,
    warna VARCHAR(30) DEFAULT '',
    kapasitas INT NULL COMMENT 'Kapasitas penumpang',
    status_aktif TINYINT(1) DEFAULT 1 COMMENT '1 = aktif, 0 = nonaktif',
    keterangan TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_nomor_polisi (nomor_polisi),
    INDEX idx_nama (nama_kendaraan),
    INDEX idx_jenis (jenis),
    INDEX idx_status (status_aktif)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sample data for testing (optional, remove in production)
-- INSERT INTO kendaraan (nomor_polisi, nama_kendaraan, jenis, merk, tahun, warna, kapasitas, status_aktif, keterangan) VALUES
-- ('AB1234CD', 'Bus Raya 1', 'Bus', 'Mercedes-Benz', 2020, 'Biru', 50, 1, 'Bus untuk koridor 1'),
-- ('B5678XY', 'Bus Raya 2', 'Bus', 'Scania', 2021, 'Merah', 45, 1, 'Bus untuk koridor 2'),
-- ('D9012JK', 'Minibus 1', 'Minibus', 'Toyota HiAce', 2019, 'Putih', 15, 1, 'Minibus untuk rute khusus');

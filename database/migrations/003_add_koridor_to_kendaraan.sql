-- Migration: Add koridor relationship to kendaraan table
-- Date: 2026-04-14
-- Description: Link kendaraan to koridor for dynamic bus selection

-- Add koridor_id column if it doesn't exist
-- This creates a proper foreign key relationship to koridor table
ALTER TABLE kendaraan 
ADD COLUMN IF NOT EXISTS id_koridor INT NULL COMMENT 'Foreign key to koridor table',
ADD CONSTRAINT fk_kendaraan_koridor 
    FOREIGN KEY (id_koridor) REFERENCES koridor(id_koridor) 
    ON DELETE SET NULL 
    ON UPDATE CASCADE,
ADD INDEX idx_id_koridor (id_koridor);

-- If you're using the old schema with kor_kendaraan text column,
-- you can migrate the data with this query:
-- UPDATE kendaraan k
-- JOIN koridor kor ON k.kor_kendaraan = kor.nama_koridor
-- SET k.id_koridor = kor.id_koridor;

-- For migration from old schema to new schema:
-- 1. Add id_koridor column (above)
-- 2. Migrate data from kor_kendaraan text to id_koridor foreign key
-- 3. Drop kor_kendaraan column (optional, after verification)
-- ALTER TABLE kendaraan DROP COLUMN kor_kendaraan;

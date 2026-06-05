-- ============================================
-- INSERT SAMPLE LOCATION DATA
-- ============================================
-- Run this if your lokasi_absensi table is empty
-- Adjust latitude/longitude to match your actual location!
-- ============================================

-- Example: Banyumas, Central Java, Indonesia
-- You can get coordinates from Google Maps (right-click -> "What's here?")

INSERT INTO lokasi_absensi (nama_lokasi, latitude, longitude, radius_meter, alamat, keterangan)
VALUES
(
    'Kantor Pool Banyumas',
    -7.4315604,  -- GANTI DENGAN LATITUDE KANTOR ANDA
    109.2498451, -- GANTI DENGAN LONGITUDE KANTOR ANDA
    100,         -- Radius 100 meter
    'Jl. Raya Banyumas No. 123',
    'Lokasi utama untuk absensi karyawan'
)
ON DUPLICATE KEY UPDATE
    latitude = VALUES(latitude),
    longitude = VALUES(longitude),
    radius_meter = VALUES(radius_meter),
    alamat = VALUES(alamat);

-- Add more locations if needed:
-- INSERT INTO lokasi_absensi (nama_lokasi, latitude, longitude, radius_meter, alamat, keterangan)
-- VALUES
-- ('Pool Cabang 2', -7.450000, 109.260000, 100, 'Jl. Cabang No. 456', 'Lokasi cabang');

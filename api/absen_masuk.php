<?php
/**
 * Absen Masuk (Entry Attendance) API
 * 
 * Handles employee entry attendance with photo verification and GPS location validation.
 * Supports shift typing and multi-shift (lembur/overtime) detection.
 * 
 * Clean Code Principles:
 * - Single Responsibility: Each section handles one concern
 * - DRY: Uses AbsensiHandler utility for reusable functions
 * - Error Handling: Comprehensive error logging and user feedback
 * - Clear Sections: Numbered steps for easy understanding
 * 
 * Scalability:
 * - Easy to add new validation rules
 * - Centralized error handling
 * - Reusable handler functions
 * - Simple to extend with new features
 * 
 * @version 2.0.0 (Updated)
 * @date 2026-04-14
 */

// ============================================================================
// 1. SETUP & INITIALIZATION
// ============================================================================
require_once '../config/database.php';
require_once '../utils/gps.php';
require_once '../utils/absensi.handler.php';

// Validate request method
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    AbsensiHandler::respond(false, 'Method tidak diizinkan', [], 405);
}

// ============================================================================
// 2. CAPTURE & VALIDATE INPUT
// ============================================================================
$id_karyawan = $_POST['id_karyawan'] ?? '';
$latitude = $_POST['latitude'] ?? '';
$longitude = $_POST['longitude'] ?? '';
$shift = $_POST['shift'] ?? '';
$koridor = $_POST['koridor'] ?? '';
$no_bis = $_POST['no_bis'] ?? '';
$keterangan = $_POST['keterangan'] ?? '';
$foto = $_FILES['foto'] ?? null;

// Validate required fields
$requiredValidation = AbsensiHandler::validateRequiredFields(
    ['id_karyawan', 'latitude', 'longitude', 'shift', 'koridor', 'no_bis'],
    $_POST
);

if (!$requiredValidation['isValid']) {
    AbsensiHandler::respond(
        false,
        'Form operasional tidak lengkap: ' . implode(', ', $requiredValidation['errors']),
        [],
        400
    );
}

// Validate file upload
if (!$foto || !isset($foto['tmp_name']) || $foto['error'] !== UPLOAD_ERR_OK) {
    AbsensiHandler::respond(
        false,
        'Foto wajib diunggah dengan benar',
        [],
        400
    );
}

// ============================================================================
// 3. CHECK FOR ACTIVE SHIFT (prevent duplicate entry same day)
// ============================================================================
$tanggal = date('Y-m-d');
$stmt = $conn->prepare("SELECT id_absensi FROM absensi WHERE id_karyawan = ? AND tanggal = ? AND waktu_keluar IS NULL");
$stmt->bind_param("ss", $id_karyawan, $tanggal);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows > 0) {
    AbsensiHandler::respond(
        false,
        'Anda masih memiliki shift yang berjalan. Silakan absen keluar terlebih dahulu.',
        [],
        400
    );
}
$stmt->close();

// ============================================================================
// 4. VALIDATE GPS LOCATION
// ============================================================================
$locationValidation = cekLokasiValid($conn, $latitude, $longitude);

if (!$locationValidation['valid']) {
    AbsensiHandler::respond(
        false,
        'Anda berada di luar area absensi pool/kantor',
        [],
        400
    );
}

// ============================================================================
// 5. SAVE PHOTO FILE
// ============================================================================
$photoSave = AbsensiHandler::saveUploadedFile(
    $foto,
    $id_karyawan,
    'masuk'
);

if (!$photoSave['success']) {
    AbsensiHandler::respond(
        false,
        $photoSave['message'],
        [],
        400
    );
}

// ============================================================================
// 6. PREPARE ADDITIONAL DATA
// ============================================================================
$waktu_masuk = date('H:i:s');
$status = 'hadir';

// Auto-check: Lembur/Overtime detection
$cek_lembur = $conn->prepare("SELECT id_absensi FROM absensi WHERE id_karyawan = ? AND tanggal = ? AND waktu_keluar IS NOT NULL");
$cek_lembur->bind_param("ss", $id_karyawan, $tanggal);
$cek_lembur->execute();
$hasil_cek = $cek_lembur->get_result();

$is_lembur = ($hasil_cek->num_rows > 0) ? 1 : 0;
$keterangan_lembur = $is_lembur ? $shift : '';
$cek_lembur->close();

// ============================================================================
// 7. INSERT ATTENDANCE RECORD
// ============================================================================
$query = "INSERT INTO absensi 
          (id_karyawan, id_lokasi_masuk, tanggal, shift, koridor, no_bis, 
           is_lembur, keterangan_lembur, keterangan, waktu_masuk, 
           latitude_masuk, longitude_masuk, foto_masuk, status) 
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

$stmt = $conn->prepare($query);

if (!$stmt) {
    AbsensiHandler::respond(
        false,
        'Database error: ' . $conn->error,
        [],
        500
    );
}

$stmt->bind_param("sissssisssssss",
    $id_karyawan, $locationValidation['id_lokasi'], $tanggal, $shift, $koridor, $no_bis,
    $is_lembur, $keterangan_lembur, $keterangan, $waktu_masuk, $latitude, $longitude, 
    $photoSave['relative_path'], $status
);

if (!$stmt->execute()) {
    AbsensiHandler::respond(
        false,
        'Gagal menyimpan data absensi: ' . $stmt->error,
        [],
        500
    );
}

$stmt->close();

// ============================================================================
// 8. SUCCESS RESPONSE
// ============================================================================
$message = $is_lembur 
    ? 'Absen masuk berhasil (Tercatat sebagai Shift Tambahan)' 
    : 'Absen masuk berhasil. Selamat bertugas!';

AbsensiHandler::respond(
    true,
    $message,
    [
        'waktu_masuk' => $waktu_masuk,
        'lokasi' => $locationValidation['nama'],
        'jarak' => $locationValidation['jarak'],
        'is_lembur' => (bool) $is_lembur,
    ],
    200
);

$conn->close();
?>
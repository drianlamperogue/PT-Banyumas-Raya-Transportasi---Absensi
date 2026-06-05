<?php
/**
 * Absen Keluar (Exit Attendance) API
 * 
 * Handles employee exit attendance with photo verification and GPS location validation.
 * 
 * Clean Code Principles:
 * - Single Responsibility: Each section handles one concern
 * - DRY: Uses AbsensiHandler utility for reusable functions
 * - Error Handling: Comprehensive error logging and user feedback
 * - Consistency: Follows same pattern as absen_masuk.php
 * 
 * Scalability:
 * - Easy to add new validation rules
 * - Centralized error handling
 * - Reusable handler functions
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
// 2. INPUT VALIDATION
// ============================================================================
$id_karyawan = $_POST['id_karyawan'] ?? '';
$latitude = $_POST['latitude'] ?? '';
$longitude = $_POST['longitude'] ?? '';
$foto = $_FILES['foto'] ?? null;

// Validate required fields
$requiredValidation = AbsensiHandler::validateRequiredFields(
    ['id_karyawan', 'latitude', 'longitude'],
    $_POST
);

if (!$requiredValidation['isValid']) {
    AbsensiHandler::respond(
        false,
        'Data lokasi wajib ada: ' . implode(', ', $requiredValidation['errors']),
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
// 3. FIND ACTIVE ATTENDANCE RECORD
// ============================================================================
$activeSearch = AbsensiHandler::findActiveAttendance($conn, $id_karyawan, true);

if (!$activeSearch['success']) {
    AbsensiHandler::respond(
        false,
        $activeSearch['message'],
        [],
        400
    );
}

$id_absensi_aktif = $activeSearch['data']['id_absensi'];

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
    'keluar'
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
// 6. UPDATE DATABASE
// ============================================================================
$waktu_keluar = date('H:i:s');

$updateData = [
    'id_lokasi' => $locationValidation['id_lokasi'],
    'waktu_keluar' => $waktu_keluar,
    'latitude' => $latitude,
    'longitude' => $longitude,
    'foto_path' => $photoSave['relative_path'],
];

$updateResult = AbsensiHandler::updateAttendanceExit($conn, $id_absensi_aktif, $updateData);

if (!$updateResult['success']) {
    AbsensiHandler::respond(
        false,
        $updateResult['message'],
        [],
        500
    );
}

// ============================================================================
// 7. SUCCESS RESPONSE
// ============================================================================
AbsensiHandler::respond(
    true,
    'Absen keluar berhasil. Terima kasih atas kerja kerasnya!',
    [
        'waktu_keluar' => $waktu_keluar,
        'lokasi' => $locationValidation['nama'],
        'jarak' => $locationValidation['jarak'],
    ],
    200
);

$conn->close();
?>
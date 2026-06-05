<?php
require_once '../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['status' => 'error', 'message' => 'Method tidak diizinkan']);
    exit;
}

// -------------------------------------------------------------------------
// FITUR BARU: AUTO CHECKOUT SETELAH 8 JAM
// Sistem akan otomatis mengisi waktu keluar = waktu_masuk + 8 jam
// -------------------------------------------------------------------------
$auto_checkout_sql = "UPDATE absensi 
    SET waktu_keluar = ADDTIME(waktu_masuk, '08:00:00'), 
        foto_keluar = ''
    WHERE waktu_keluar IS NULL 
    AND CAST(CONCAT(tanggal, ' ', waktu_masuk) AS DATETIME) <= DATE_SUB(NOW(), INTERVAL 8 HOUR)";
$conn->query($auto_checkout_sql);
// -------------------------------------------------------------------------

$data = json_decode(file_get_contents('php://input'), true);
$id_karyawan = $conn->real_escape_string($data['id_karyawan']);
$tanggal = date('Y-m-d');

$stmt = $conn->prepare("SELECT id_absensi, waktu_masuk, waktu_keluar FROM absensi WHERE id_karyawan = ? AND tanggal = ? ORDER BY id_absensi DESC LIMIT 1");
$stmt->bind_param("ss", $id_karyawan, $tanggal);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows === 0) {
    echo json_encode([
        'status' => 'success',
        'data' => ['status_absensi' => 'belum_masuk']
    ]);
    exit;
}

$absensi = $result->fetch_assoc();

if ($absensi['waktu_keluar'] === null) {
    echo json_encode([
        'status' => 'success',
        'data' => [
            'status_absensi' => 'sudah_masuk',
            'waktu_masuk' => $absensi['waktu_masuk']
        ]
    ]);
} else {
    echo json_encode([
        'status' => 'success',
        'data' => [
            'status_absensi' => 'sudah_keluar',
            'waktu_masuk' => $absensi['waktu_masuk'],
            'waktu_keluar' => $absensi['waktu_keluar']
        ]
    ]);
}

$stmt->close();
$conn->close();
?>
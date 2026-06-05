<?php
require_once '../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['status' => 'error', 'message' => 'Method tidak diizinkan']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);
$tipe = $data['tipe'] ?? null;
$nilai = $data['nilai'] ?? null;

if (!$tipe || !$nilai) {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'Kategori dan rentang waktu hapus wajib diisi']);
    exit;
}

$sql = "";
if ($tipe === 'hari') {
    // Format $nilai: YYYY-MM-DD
    $sql = "DELETE FROM absensi WHERE tanggal = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("s", $nilai);

} elseif ($tipe === 'minggu') {
    // Format HTML5 Week: YYYY-Wxx (Contoh: 2026-W12)
    // Dipecah menjadi format yang dipahami MySQL YEARWEEK() yaitu YYYYWW (Contoh: 202612)
    $year = substr($nilai, 0, 4);
    $week = substr($nilai, 6, 2);
    $yearweek = $year . $week; 
    
    // Angka 1 pada YEARWEEK() menandakan hitungan minggu dimulai hari Senin (standar ISO)
    $sql = "DELETE FROM absensi WHERE YEARWEEK(tanggal, 1) = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("s", $yearweek);

} elseif ($tipe === 'bulan') {
    // Format HTML5 Month: YYYY-MM (Contoh: 2026-03)
    $sql = "DELETE FROM absensi WHERE DATE_FORMAT(tanggal, '%Y-%m') = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("s", $nilai);

} else {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'Tipe hapus tidak valid']);
    exit;
}

if ($stmt->execute()) {
    $affectedRows = $stmt->affected_rows;
    echo json_encode(['status' => 'success', 'message' => "$affectedRows data absensi berhasil dihapus."]);
} else {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Gagal menghapus data massal: ' . $conn->error]);
}

$stmt->close();
$conn->close();
?>
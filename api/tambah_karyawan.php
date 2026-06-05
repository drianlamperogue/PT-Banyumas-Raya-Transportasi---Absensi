<?php
require_once '../config/database.php';

// Pastikan hanya menerima request POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['status' => 'error', 'message' => 'Method tidak diizinkan']);
    exit;
}

// Ambil data JSON yang dikirim dari Javascript
$data = json_decode(file_get_contents('php://input'), true);

// Validasi input
if (empty($data['id_karyawan']) || empty($data['nama_karyawan']) || empty($data['password'])) {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'ID, Nama, dan Password wajib diisi']);
    exit;
}

// Bersihkan data untuk mencegah SQL Injection
$id_karyawan = $conn->real_escape_string($data['id_karyawan']);
$nama_karyawan = $conn->real_escape_string($data['nama_karyawan']);
$password = $data['password']; // Menggunakan plain text agar sesuai dengan login.php kamu
$departemen = !empty($data['departemen']) ? $conn->real_escape_string($data['departemen']) : 'Karyawan';
$status_aktif = 1; // Otomatis aktif

// Cek apakah ID Karyawan sudah pernah didaftarkan
$cek = $conn->query("SELECT id_karyawan FROM karyawan WHERE id_karyawan = '$id_karyawan'");
if ($cek->num_rows > 0) {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'ID Karyawan sudah terdaftar! Gunakan ID lain.']);
    exit;
}

// Masukkan ke database
$stmt = $conn->prepare("INSERT INTO karyawan (id_karyawan, nama_karyawan, password_hash, departemen, status_aktif) VALUES (?, ?, ?, ?, ?)");
$stmt->bind_param("ssssi", $id_karyawan, $nama_karyawan, $password, $departemen, $status_aktif);

if ($stmt->execute()) {
    echo json_encode(['status' => 'success', 'message' => 'Karyawan baru berhasil ditambahkan']);
} else {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Gagal menyimpan ke database']);
}

$stmt->close();
$conn->close();
?>
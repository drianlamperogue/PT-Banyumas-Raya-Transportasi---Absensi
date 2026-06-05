<?php
/**
 * Database Configuration — CONTOH
 *
 * Salin file ini menjadi database.php dan sesuaikan dengan konfigurasi lokal Anda.
 * JANGAN commit file database.php yang sudah diisi ke GitHub!
 *
 * cp config/database.example.php config/database.php
 */

date_default_timezone_set('Asia/Jakarta');

// ============================================================================
// DATABASE CONFIGURATION
// ============================================================================
define('DB_HOST', 'localhost');
define('DB_PORT', 3306);
define('DB_USER', 'root');       // Ganti dengan username database Anda
define('DB_PASS', '');           // Ganti dengan password database Anda
define('DB_NAME', 'absensi_db'); // Nama database

// ============================================================================
// HEADERS
// ============================================================================
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

if (php_sapi_name() !== 'cli' && isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// ============================================================================
// KONEKSI DATABASE
// ============================================================================
$database_config = [
    'host' => DB_HOST,
    'port' => DB_PORT,
    'user' => DB_USER,
    'pass' => DB_PASS,
    'name' => DB_NAME
];

$conn = new mysqli(
    $database_config['host'],
    $database_config['user'],
    $database_config['pass'],
    $database_config['name'],
    $database_config['port']
);

if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode([
        'status'  => 'error',
        'message' => 'Database connection failed',
        'details' => $conn->connect_error
    ]);
    exit;
}

$conn->set_charset('utf8mb4');
?>

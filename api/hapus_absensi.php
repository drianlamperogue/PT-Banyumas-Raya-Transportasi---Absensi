<?php
require_once '../config/database.php';

// Only allow POST method
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['status' => 'error', 'message' => 'Method tidak diizinkan']);
    exit;
}

// Get JSON input
$data = json_decode(file_get_contents('php://input'), true);
$id_absensi = $data['id_absensi'] ?? null;

// Validate input
if (!$id_absensi) {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'ID absensi wajib diisi']);
    exit;
}

// Prepare and execute delete query
$sql = "DELETE FROM absensi WHERE id_absensi = ?";
$stmt = $conn->prepare($sql);

if (!$stmt) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Gagal mempersiapkan query: ' . $conn->error]);
    exit;
}

$stmt->bind_param("i", $id_absensi);

if ($stmt->execute()) {
    $affectedRows = $stmt->affected_rows;
    
    if ($affectedRows > 0) {
        echo json_encode([
            'status' => 'success', 
            'message' => "Data absensi berhasil dihapus."
        ]);
    } else {
        http_response_code(404);
        echo json_encode([
            'status' => 'error', 
            'message' => 'Data tidak ditemukan dengan ID tersebut.'
        ]);
    }
} else {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Gagal menghapus data: ' . $conn->error]);
}

$stmt->close();
$conn->close();
?>

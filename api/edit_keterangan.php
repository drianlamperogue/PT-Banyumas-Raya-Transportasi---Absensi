<?php
/**
 * API: Edit Keterangan
 * Clean code principles: validation, error handling, security
 */

require_once '../config/database.php';

// ============================================================================
// 1. REQUEST VALIDATION
// ============================================================================

// Allow only POST method
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'status' => 'error', 
        'message' => 'Method tidak diizinkan. Gunakan POST.'
    ]);
    exit;
}

// ============================================================================
// 2. INPUT PARSING & VALIDATION
// ============================================================================

// Parse JSON input
$input_json = file_get_contents("php://input");
$data = json_decode($input_json, true);

// Check if JSON is valid
if (json_last_error() !== JSON_ERROR_NONE) {
    http_response_code(400);
    echo json_encode([
        'status' => 'error',
        'message' => 'Invalid JSON format'
    ]);
    exit;
}

// Extract and sanitize inputs
$id_absensi = $data['id_absensi'] ?? null;
$keterangan = $data['keterangan'] ?? '';

// Validate id_absensi
if (!$id_absensi || !filter_var($id_absensi, FILTER_VALIDATE_INT)) {
    http_response_code(400);
    echo json_encode([
        'status' => 'error',
        'message' => 'ID Absensi tidak valid. Harus berupa angka.'
    ]);
    exit;
}

// Validate keterangan length (max 2000 chars for safety)
$keterangan_trimmed = trim($keterangan);
if (strlen($keterangan_trimmed) > 2000) {
    http_response_code(400);
    echo json_encode([
        'status' => 'error',
        'message' => 'Keterangan terlalu panjang. Maksimal 2000 karakter.'
    ]);
    exit;
}

// ============================================================================
// 3. DATABASE UPDATE
// ============================================================================

try {
    // Check if record exists first
    $check_stmt = $conn->prepare("SELECT id_absensi FROM absensi WHERE id_absensi = ?");
    $check_stmt->bind_param("i", $id_absensi);
    $check_stmt->execute();
    $check_result = $check_stmt->get_result();
    
    if ($check_result->num_rows === 0) {
        $check_stmt->close();
        echo json_encode([
            'status' => 'error',
            'message' => 'Data absensi tidak ditemukan'
        ]);
        exit;
    }
    $check_stmt->close();
    
    // Update keterangan (TEXT type support)
    $stmt = $conn->prepare("UPDATE absensi SET keterangan = ? WHERE id_absensi = ?");
    
    if (!$stmt) {
        throw new Exception('Failed to prepare statement: ' . $conn->error);
    }
    
    // Bind as string (s) because keterangan is TEXT
    $stmt->bind_param("si", $keterangan_trimmed, $id_absensi);
    
    if (!$stmt->execute()) {
        throw new Exception('Failed to execute update: ' . $stmt->error);
    }
    
    // Check if any rows were affected
    if ($stmt->affected_rows === 0) {
        $stmt->close();
        echo json_encode([
            'status' => 'warning',
            'message' => 'Tidak ada perubahan (keterangan sama dengan sebelumnya)'
        ]);
        exit;
    }
    
    $stmt->close();
    
    // ============================================================================
    // 4. SUCCESS RESPONSE
    // ============================================================================
    
    echo json_encode([
        'status' => 'success',
        'message' => 'Keterangan berhasil diperbarui',
        'data' => [
            'id_absensi' => $id_absensi,
            'keterangan' => $keterangan_trimmed,
            'length' => strlen($keterangan_trimmed)
        ]
    ]);
    
} catch (Exception $e) {
    // Log error for debugging
    error_log("[edit_keterangan] Error: " . $e->getMessage());
    
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'message' => 'Gagal memperbarui keterangan di database',
        'details' => $e->getMessage()
    ]);
}

$conn->close();
?>
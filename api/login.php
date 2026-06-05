<?php
/**
 * Login API Endpoint
 * 
 * Handles user authentication with proper error handling and clean code principles.
 * Accepts JSON POST data with id_karyawan and password.
 * 
 * Response Format:
 * {
 *     "status": "success|error",
 *     "message": "...",
 *     "data": {...}  // only on success
 * }
 */

require_once '../config/database.php';

// ============================================================================
// 1. CONFIGURATION
// ============================================================================
define('ADMIN_ID', 'admin');
define('ADMIN_PASSWORD', 'admin123');

// ============================================================================
// 2. VALIDATION: HTTP METHOD
// ============================================================================
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'status' => 'error',
        'message' => 'Method tidak diizinkan. Gunakan POST.'
    ]);
    exit;
}

// ============================================================================
// 3. VALIDATION: JSON INPUT
// ============================================================================
$input = file_get_contents('php://input');
$data = json_decode($input, true);

if (json_last_error() !== JSON_ERROR_NONE) {
    http_response_code(400);
    echo json_encode([
        'status' => 'error',
        'message' => 'Format JSON tidak valid: ' . json_last_error_msg()
    ]);
    exit;
}

// ============================================================================
// 4. VALIDATION: REQUIRED FIELDS
// ============================================================================
if (empty($data['id_karyawan']) || empty($data['password'])) {
    http_response_code(400);
    echo json_encode([
        'status' => 'error',
        'message' => 'ID karyawan dan password wajib diisi'
    ]);
    exit;
}

// ============================================================================
// 5. SANITIZE INPUT
// ============================================================================
$id_karyawan = trim($data['id_karyawan']);
$password = $data['password'];

// ============================================================================
// 6. AUTHENTICATION: CHECK ADMIN (HARDCODED)
// ============================================================================
if ($id_karyawan === ADMIN_ID && $password === ADMIN_PASSWORD) {
    sendSuccessResponse([
        'id_karyawan' => ADMIN_ID,
        'nama_karyawan' => 'Administrator',
        'departemen' => 'Admin',
        'role' => 'admin'
    ]);
    exit;
}

// ============================================================================
// 7. AUTHENTICATION: CHECK FROM DATABASE
// ============================================================================
try {
    $karyawan = authenticateFromDatabase($id_karyawan, $password);
    
    if ($karyawan) {
        sendSuccessResponse($karyawan);
    } else {
        sendErrorResponse(401, 'ID karyawan tidak ditemukan atau password salah');
    }
    
} catch (Exception $e) {
    error_log('Login Error: ' . $e->getMessage());
    sendErrorResponse(500, 'Terjadi kesalahan server. Silakan hubungi administrator.');
} finally {
    closeConnection();
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Authenticate user from database
 * 
 * @param string $id_karyawan - Employee ID
 * @param string $password - Plain password
 * @return array|false - User data or false if authentication fails
 * @throws Exception
 */
function authenticateFromDatabase($id_karyawan, $password) {
    global $conn;
    
    // Prepare statement
    $stmt = $conn->prepare("
        SELECT id_karyawan, nama_karyawan, password_hash, departemen 
        FROM karyawan 
        WHERE id_karyawan = ? AND status_aktif = 1
        LIMIT 1
    ");
    
    if (!$stmt) {
        throw new Exception("Database prepare error: " . $conn->error);
    }
    
    // Bind parameter
    $stmt->bind_param("s", $id_karyawan);
    
    // Execute query
    if (!$stmt->execute()) {
        throw new Exception("Database execute error: " . $stmt->error);
    }
    
    $result = $stmt->get_result();
    
    // Check if employee not found
    if ($result->num_rows === 0) {
        $stmt->close();
        return false;
    }
    
    // Fetch user data
    $karyawan = $result->fetch_assoc();
    $stmt->close();
    
    // Verify password (plain text comparison for now)
    // TODO: Implement password_hash() and password_verify() in production
    if ($password !== $karyawan['password_hash']) {
        return false;
    }
    
    // Return user data for response
    return [
        'id_karyawan' => $karyawan['id_karyawan'],
        'nama_karyawan' => $karyawan['nama_karyawan'],
        'departemen' => $karyawan['departemen'],
        'role' => 'karyawan'
    ];
}

/**
 * Send success response
 * 
 * @param array $userData - User data to send
 */
function sendSuccessResponse($userData) {
    http_response_code(200);
    echo json_encode([
        'status' => 'success',
        'message' => 'Login berhasil',
        'data' => $userData
    ]);
}

/**
 * Send error response
 * 
 * @param int $statusCode - HTTP status code
 * @param string $message - Error message
 */
function sendErrorResponse($statusCode, $message) {
    http_response_code($statusCode);
    echo json_encode([
        'status' => 'error',
        'message' => $message
    ]);
}

/**
 * Close database connection safely
 */
function closeConnection() {
    global $conn;
    
    if (isset($conn) && $conn) {
        $conn->close();
    }
}
?>

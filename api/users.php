<?php
/**
 * User Management API
 *
 * Full CRUD operations for user/karyawan management.
 * Admin authentication required for all operations.
 *
 * Endpoints:
 * - GET    /api/users.php          - List all users (with optional filters)
 * - GET    /api/users.php?id=xxx   - Get single user by ID
 * - POST   /api/users.php          - Create new user
 * - PUT    /api/users.php          - Update existing user
 * - DELETE /api/users.php?id=xxx   - Delete user
 *
 * Authentication:
 * - Requires header: X-Auth-User (base64-encoded JSON with role=admin)
 * - Or query param: ?auth_token=<base64_token>
 *
 * Clean Code Principles:
 * - Single Responsibility: Each function does one thing
 * - DRY: Reusable helper functions
 * - Clear naming: Self-explanatory function/variable names
 * - Error handling: Proper HTTP status codes and messages
 * - Security: Prepared statements, input validation, auth checks
 */

// ============================================================================
// 1. INITIALIZATION
// ============================================================================
require_once '../config/database.php';
require_once __DIR__ . '/middleware/auth.php';

// ============================================================================
// 2. ROUTER: HANDLE REQUESTS
// ============================================================================

$method = $_SERVER['REQUEST_METHOD'];
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

// Handle preflight CORS
if ($method === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Extract ID from query params or path
$userId = $_GET['id'] ?? null;

try {
    // All operations require admin auth
    $admin = verifyAdminAuth();

    switch ($method) {
        case 'GET':
            if ($userId) {
                handleGetUser($userId);
            } else {
                handleListUsers();
            }
            break;

        case 'POST':
            handleCreateUser();
            break;

        case 'PUT':
            handleUpdateUser();
            break;

        case 'DELETE':
            if (!$userId) {
                sendErrorResponse(400, 'Parameter id wajib untuk operasi DELETE');
            }
            handleDeleteUser($userId);
            break;

        default:
            sendErrorResponse(405, 'Method tidak diizinkan');
            break;
    }

} catch (Exception $e) {
    sendErrorResponse($e->getCode() ?: 500, $e->getMessage());
}

// ============================================================================
// 3. HANDLER: LIST ALL USERS
// ============================================================================

/**
 * GET /api/users.php
 * 
 * Query Parameters:
 * - search: Filter by name or ID
 * - departemen: Filter by department
 * - status_aktif: Filter by active status (1 or 0)
 * - page: Page number (default: 1)
 * - limit: Items per page (default: 50, max: 100)
 * - sort: Sort field (default: id_karyawan)
 * - order: Sort order (ASC or DESC, default: ASC)
 */
function handleListUsers() {
    global $conn;

    // Extract query parameters
    $search = trim($_GET['search'] ?? '');
    $departemen = trim($_GET['departemen'] ?? '');
    $statusAktif = isset($_GET['status_aktif']) ? (int) $_GET['status_aktif'] : null;
    $page = max(1, (int) ($_GET['page'] ?? 1));
    $limit = min(100, max(1, (int) ($_GET['limit'] ?? 50)));
    $sort = $_GET['sort'] ?? 'id_karyawan';
    $order = strtoupper($_GET['order'] ?? 'ASC');

    // Validate sort field (whitelist to prevent SQL injection)
    $allowedSortFields = ['id_karyawan', 'nama_karyawan', 'departemen', 'status_aktif'];
    if (!in_array($sort, $allowedSortFields)) {
        $sort = 'id_karyawan';
    }

    // Validate order
    if (!in_array($order, ['ASC', 'DESC'])) {
        $order = 'ASC';
    }

    // Build query with filters
    $query = "SELECT id_karyawan, nama_karyawan, departemen, status_aktif 
              FROM karyawan";
    $conditions = [];
    $params = [];
    $types = '';

    if ($search !== '') {
        $conditions[] = "(id_karyawan LIKE ? OR nama_karyawan LIKE ?)";
        $searchParam = "%{$search}%";
        $params[] = $searchParam;
        $params[] = $searchParam;
        $types .= 'ss';
    }

    if ($departemen !== '') {
        $conditions[] = "departemen = ?";
        $params[] = $departemen;
        $types .= 's';
    }

    if ($statusAktif !== null) {
        $conditions[] = "status_aktif = ?";
        $params[] = $statusAktif;
        $types .= 'i';
    }

    if (!empty($conditions)) {
        $query .= " WHERE " . implode(' AND ', $conditions);
    }

    // Count total records
    $countQuery = "SELECT COUNT(*) as total FROM karyawan";
    if (!empty($conditions)) {
        $countQuery .= " WHERE " . implode(' AND ', $conditions);
    }
    
    $stmt = $conn->prepare($countQuery);
    
    if (!empty($params)) {
        $stmt->bind_param($types, ...$params);
    }
    
    $stmt->execute();
    $totalResult = $stmt->get_result()->fetch_assoc();
    $total = (int) $totalResult['total'];
    $stmt->close();

    // Add pagination
    $offset = ($page - 1) * $limit;
    $query .= " ORDER BY {$sort} {$order} LIMIT ? OFFSET ?";
    $params[] = $limit;
    $params[] = $offset;
    $types .= 'ii';

    // Execute main query
    $stmt = $conn->prepare($query);
    $stmt->bind_param($types, ...$params);
    $stmt->execute();
    $result = $stmt->get_result();

    $users = [];
    while ($row = $result->fetch_assoc()) {
        $users[] = [
            'id_karyawan' => $row['id_karyawan'],
            'nama_karyawan' => $row['nama_karyawan'],
            'departemen' => $row['departemen'],
            'status_aktif' => (int) $row['status_aktif']
        ];
    }

    $stmt->close();

    // Send response
    http_response_code(200);
    echo json_encode([
        'status' => 'success',
        'message' => 'Data user berhasil diambil',
        'data' => [
            'users' => $users,
            'pagination' => [
                'page' => $page,
                'limit' => $limit,
                'total' => $total,
                'total_pages' => ceil($total / $limit)
            ]
        ]
    ]);
}

// ============================================================================
// 4. HANDLER: GET SINGLE USER
// ============================================================================

/**
 * GET /api/users.php?id=xxx
 */
function handleGetUser($userId) {
    global $conn;

    $stmt = $conn->prepare("
        SELECT id_karyawan, nama_karyawan, departemen, status_aktif
        FROM karyawan
        WHERE id_karyawan = ?
        LIMIT 1
    ");

    if (!$stmt) {
        throw new Exception('Database error: ' . $conn->error);
    }

    $stmt->bind_param("s", $userId);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows === 0) {
        $stmt->close();
        sendErrorResponse(404, 'User tidak ditemukan');
    }

    $user = $result->fetch_assoc();
    $user['status_aktif'] = (int) $user['status_aktif'];

    $stmt->close();

    http_response_code(200);
    echo json_encode([
        'status' => 'success',
        'message' => 'Detail user berhasil diambil',
        'data' => $user
    ]);
}

// ============================================================================
// 5. HANDLER: CREATE NEW USER
// ============================================================================

/**
 * POST /api/users.php
 * 
 * Request Body (JSON):
 * {
 *   "id_karyawan": "K001",
 *   "nama_karyawan": "John Doe",
 *   "password": "securepassword",
 *   "departemen": "Supir",
 *   "status_aktif": 1  // optional, default: 1
 * }
 */
function handleCreateUser() {
    global $conn;

    // Parse JSON input
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);

    if (json_last_error() !== JSON_ERROR_NONE) {
        sendErrorResponse(400, 'Format JSON tidak valid');
    }

    // Validate required fields
    $required = ['id_karyawan', 'nama_karyawan', 'password'];
    foreach ($required as $field) {
        if (empty($data[$field])) {
            sendErrorResponse(400, "Field '{$field}' wajib diisi");
        }
    }

    // Sanitize input
    $idKaryawan = trim($data['id_karyawan']);
    $namaKaryawan = trim($data['nama_karyawan']);
    $password = $data['password'];
    $departemen = trim($data['departemen'] ?? 'Karyawan');
    $statusAktif = isset($data['status_aktif']) ? (int) $data['status_aktif'] : 1;

    // Validate status_aktif
    if (!in_array($statusAktif, [0, 1])) {
        sendErrorResponse(400, 'Field status_aktif harus 0 atau 1');
    }

    // Check if ID already exists
    $stmt = $conn->prepare("SELECT id_karyawan FROM karyawan WHERE id_karyawan = ? LIMIT 1");
    $stmt->bind_param("s", $idKaryawan);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows > 0) {
        $stmt->close();
        sendErrorResponse(409, 'ID Karyawan sudah terdaftar');
    }
    $stmt->close();

    // Insert new user
    $stmt = $conn->prepare("
        INSERT INTO karyawan (id_karyawan, nama_karyawan, password_hash, departemen, status_aktif)
        VALUES (?, ?, ?, ?, ?)
    ");
    $stmt->bind_param("ssssi", $idKaryawan, $namaKaryawan, $password, $departemen, $statusAktif);

    if (!$stmt->execute()) {
        $stmt->close();
        throw new Exception('Gagal menambahkan user: ' . $stmt->error);
    }

    $stmt->close();

    http_response_code(201);
    echo json_encode([
        'status' => 'success',
        'message' => 'User berhasil ditambahkan',
        'data' => [
            'id_karyawan' => $idKaryawan,
            'nama_karyawan' => $namaKaryawan,
            'departemen' => $departemen,
            'status_aktif' => $statusAktif
        ]
    ]);
}

// ============================================================================
// 6. HANDLER: UPDATE USER
// ============================================================================

/**
 * PUT /api/users.php
 * 
 * Request Body (JSON):
 * {
 *   "id_karyawan": "K001",  // required
 *   "nama_karyawan": "John Doe Updated",  // optional
 *   "password": "newpassword",  // optional
 *   "departemen": "Kenek",  // optional
 *   "status_aktif": 1  // optional
 * }
 */
function handleUpdateUser() {
    global $conn;

    // Parse JSON input
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);

    if (json_last_error() !== JSON_ERROR_NONE) {
        sendErrorResponse(400, 'Format JSON tidak valid');
    }

    // Validate required field
    if (empty($data['id_karyawan'])) {
        sendErrorResponse(400, "Field 'id_karyawan' wajib diisi");
    }

    $userId = trim($data['id_karyawan']);

    // Check if user exists
    $stmt = $conn->prepare("SELECT id_karyawan FROM karyawan WHERE id_karyawan = ? LIMIT 1");
    $stmt->bind_param("s", $userId);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows === 0) {
        $stmt->close();
        sendErrorResponse(404, 'User tidak ditemukan');
    }
    $stmt->close();

    // Build dynamic update query
    $updates = [];
    $params = [];
    $types = '';

    if (isset($data['nama_karyawan'])) {
        $updates[] = "nama_karyawan = ?";
        $params[] = trim($data['nama_karyawan']);
        $types .= 's';
    }

    if (isset($data['password'])) {
        $updates[] = "password_hash = ?";
        $params[] = $data['password'];
        $types .= 's';
    }

    if (isset($data['departemen'])) {
        $updates[] = "departemen = ?";
        $params[] = trim($data['departemen']);
        $types .= 's';
    }

    if (isset($data['status_aktif'])) {
        $statusAktif = (int) $data['status_aktif'];
        if (!in_array($statusAktif, [0, 1])) {
            sendErrorResponse(400, 'Field status_aktif harus 0 atau 1');
        }
        $updates[] = "status_aktif = ?";
        $params[] = $statusAktif;
        $types .= 'i';
    }

    // Check if there are any fields to update
    if (empty($updates)) {
        sendErrorResponse(400, 'Tidak ada field yang diupdate');
    }

    // Execute update
    $query = "UPDATE karyawan SET " . implode(', ', $updates) . " WHERE id_karyawan = ?";
    $params[] = $userId;
    $types .= 's';

    $stmt = $conn->prepare($query);
    $stmt->bind_param($types, ...$params);

    if (!$stmt->execute()) {
        $stmt->close();
        throw new Exception('Gagal mengupdate user: ' . $stmt->error);
    }

    $affectedRows = $stmt->affected_rows;
    $stmt->close();

    // Fetch updated user data
    $stmt = $conn->prepare("
        SELECT id_karyawan, nama_karyawan, departemen, status_aktif
        FROM karyawan
        WHERE id_karyawan = ?
        LIMIT 1
    ");
    $stmt->bind_param("s", $userId);
    $stmt->execute();
    $result = $stmt->get_result();
    $updatedUser = $result->fetch_assoc();
    $updatedUser['status_aktif'] = (int) $updatedUser['status_aktif'];
    $stmt->close();

    http_response_code(200);
    echo json_encode([
        'status' => 'success',
        'message' => $affectedRows > 0 ? 'User berhasil diupdate' : 'Tidak ada perubahan pada user',
        'data' => $updatedUser
    ]);
}

// ============================================================================
// 7. HANDLER: DELETE USER
// ============================================================================

/**
 * DELETE /api/users.php?id=xxx
 */
function handleDeleteUser($userId) {
    global $conn;

    // Check if user exists
    $stmt = $conn->prepare("
        SELECT id_karyawan, nama_karyawan
        FROM karyawan
        WHERE id_karyawan = ?
        LIMIT 1
    ");
    $stmt->bind_param("s", $userId);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows === 0) {
        $stmt->close();
        sendErrorResponse(404, 'User tidak ditemukan');
    }

    $user = $result->fetch_assoc();
    $stmt->close();

    // Prevent deleting admin user
    if ($userId === 'admin') {
        sendErrorResponse(403, 'Tidak diizinkan menghapus user admin');
    }

    // Delete user
    $stmt = $conn->prepare("DELETE FROM karyawan WHERE id_karyawan = ?");
    $stmt->bind_param("s", $userId);

    if (!$stmt->execute()) {
        $stmt->close();
        throw new Exception('Gagal menghapus user: ' . $stmt->error);
    }

    $stmt->close();

    http_response_code(200);
    echo json_encode([
        'status' => 'success',
        'message' => 'User berhasil dihapus',
        'data' => [
            'deleted_user' => $user
        ]
    ]);
}

// ============================================================================
// 8. HELPER: SEND ERROR RESPONSE
// ============================================================================

/**
 * Send standardized error response
 *
 * @param int $statusCode HTTP status code
 * @param string $message Error message
 */
function sendErrorResponse($statusCode, $message) {
    http_response_code($statusCode);
    echo json_encode([
        'status' => 'error',
        'message' => $message
    ]);
    exit;
}

?>

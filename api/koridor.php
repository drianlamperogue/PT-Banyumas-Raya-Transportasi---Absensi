<?php
/**
 * Koridor Management API
 *
 * Full CRUD operations for bus corridor/route management.
 * Supports: GET (read all/one), POST (create), PUT (update), DELETE (delete)
 *
 * Clean Code Principles:
 * - Single Responsibility: Each function handles one task
 * - DRY: Reusable validation and response helpers
 * - Clear naming conventions
 * - Proper error handling and logging
 *
 * Scalability Principles:
 * - RESTful design with proper HTTP methods
 * - Prepared statements (SQL injection prevention)
 * - Consistent JSON response format
 * - Pagination support for large datasets
 * - Search and filter capabilities
 * - Easy to extend with new features
 *
 * @package Trans Banyumas - Admin Panel
 * @version 1.0.0
 * @date 2026-04-11
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/validator.php';

// ============================================================================
// 1. REQUEST ROUTING
// ============================================================================
// Support X-HTTP-Method-Override for environments that don't support PUT/DELETE
$method = $_SERVER['REQUEST_METHOD'];
if ($method === 'POST' && isset($_SERVER['HTTP_X_HTTP_METHOD_OVERRIDE'])) {
    $method = strtoupper($_SERVER['HTTP_X_HTTP_METHOD_OVERRIDE']);
}

// Parse URL to extract ID (e.g., /api/koridor/5)
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$path_parts = explode('/', trim($uri, '/'));
$endpoint = end($path_parts);

$id_koridor = null;
if (is_numeric($endpoint)) {
    $id_koridor = (int) $endpoint;
}

// ============================================================================
// 2. ROUTE REQUEST TO HANDLER
// ============================================================================
try {
    switch ($method) {
        case 'GET':
            handleGet($conn, $id_koridor);
            break;

        case 'POST':
            handlePost($conn);
            break;

        case 'PUT':
        case 'PATCH':
            handlePut($conn, $id_koridor);
            break;

        case 'DELETE':
            handleDelete($conn, $id_koridor);
            break;

        default:
            sendResponse(405, 'error', 'Method tidak diizinkan', null, ['GET', 'POST', 'PUT', 'DELETE']);
            break;
    }
} catch (Exception $e) {
    error_log('Koridor API Error: ' . $e->getMessage());
    sendResponse(500, 'error', 'Terjadi kesalahan pada server', $e->getMessage());
}

$conn->close();

// ============================================================================
// 3. HANDLER FUNCTIONS
// ============================================================================

/**
 * Handle GET request
 * - Without ID: return all koridors (with optional search/filter)
 * - With ID: return specific koridor with usage statistics
 *
 * @param mysqli $conn Database connection
 * @param int|null $id_koridor Koridor ID (optional)
 * @return void
 */
function handleGet($conn, $id_koridor = null) {
    // Check if this is a request for lambung data (e.g., /api/koridor/K1/lambung)
    $uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
    $path_parts = explode('/', trim($uri, '/'));
    
    // If we have more than 2 parts and the last part is 'lambung', handle lambung request
    if (count($path_parts) >= 3 && end($path_parts) === 'lambung') {
        // The koridor code would be the second-to-last part
        $koridorCode = isset($path_parts[count($path_parts) - 2]) ? $path_parts[count($path_parts) - 2] : null;
        if ($koridorCode) {
            getLambungByKoridor($conn, $koridorCode);
            return;
        }
    }
    
    if ($id_koridor) {
        // Get single koridor with usage stats
        getKoridorDetail($conn, $id_koridor);
    } else {
        // Get all koridors with optional filtering
        getKoridorList($conn);
    }
}

/**
 * Get list of all koridors with optional search and filter
 *
 * @param mysqli $conn Database connection
 * @return void
 */
function getKoridorList($conn) {
    // Get query parameters for filtering
    $search = isset($_GET['search']) ? trim($_GET['search']) : '';
    $status_filter = isset($_GET['status']) ? $_GET['status'] : '';
    $page = isset($_GET['page']) ? max(1, (int) $_GET['page']) : 1;
    $per_page = isset($_GET['per_page']) ? min(100, max(10, (int) $_GET['per_page'])) : 20;
    $offset = ($page - 1) * $per_page;

    // Build WHERE clause
    $where_conditions = [];
    $params = [];
    $types = '';

    if ($search) {
        $where_conditions[] = "(k.nama_koridor LIKE ? OR k.kode_koridor LIKE ? OR k.rute LIKE ?)";
        $search_param = "%{$search}%";
        $params[] = $search_param;
        $params[] = $search_param;
        $params[] = $search_param;
        $types .= 'sss';
    }

    if ($status_filter !== '') {
        $where_conditions[] = "k.status_aktif = ?";
        $params[] = (int) $status_filter;
        $types .= 'i';
    }

    $where_clause = !empty($where_conditions) ? 'WHERE ' . implode(' AND ', $where_conditions) : '';

    // Get total count for pagination
    $count_sql = "SELECT COUNT(*) as total FROM koridor k {$where_clause}";
    $count_stmt = $conn->prepare($count_sql);
    if (!empty($params)) {
        $count_stmt->bind_param($types, ...$params);
    }
    $count_stmt->execute();
    $count_result = $count_stmt->get_result();
    $total = $count_result->fetch_assoc()['total'];
    $count_stmt->close();

    // Get paginated data
    $sql = "
        SELECT 
            k.id_koridor,
            k.kode_koridor,
            k.nama_koridor,
            k.rute,
            k.status_aktif,
            k.keterangan,
            k.created_at,
            k.updated_at
        FROM koridor k
        {$where_clause}
        ORDER BY k.kode_koridor ASC
        LIMIT ? OFFSET ?
    ";

    $stmt = $conn->prepare($sql);
    $params[] = $per_page;
    $params[] = $offset;
    $types .= 'ii';
    $stmt->bind_param($types, ...$params);
    $stmt->execute();
    $result = $stmt->get_result();

    $data = [];
    while ($row = $result->fetch_assoc()) {
        $row['status_aktif'] = (bool) $row['status_aktif'];
        $data[] = $row;
    }
    $stmt->close();

    $response_data = [
        'data' => $data,
        'pagination' => [
            'page' => $page,
            'per_page' => $per_page,
            'total' => $total,
            'total_pages' => ceil($total / $per_page),
        ]
    ];

    sendResponse(200, 'success', 'Daftar koridor berhasil diambil', $response_data);
}

/**
 * Get detail of a single koridor with usage statistics
 *
 * @param mysqli $conn Database connection
 * @param int $id_koridor Koridor ID
 * @return void
 */
function getKoridorDetail($conn, $id_koridor) {
    $stmt = $conn->prepare("
        SELECT 
            k.id_koridor,
            k.kode_koridor,
            k.nama_koridor,
            k.rute,
            k.status_aktif,
            k.keterangan,
            k.created_at,
            k.updated_at
        FROM koridor k
        WHERE k.id_koridor = ?
    ");
    $stmt->bind_param("i", $id_koridor);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows === 0) {
        sendResponse(404, 'error', 'Koridor tidak ditemukan');
    }

    $data = $result->fetch_assoc();
    $data['status_aktif'] = (bool) $data['status_aktif'];
    $stmt->close();

    // Get usage statistics
    $stats_stmt = $conn->prepare("
        SELECT 
            COUNT(a.id_absensi) AS total_penggunaan,
            COUNT(DISTINCT a.id_karyawan) AS jumlah_karyawan_unik,
            MAX(a.tanggal) AS terakhir_digunakan
        FROM absensi a
        WHERE a.koridor = ?
    ");
    $stats_stmt->bind_param("s", $data['nama_koridor']);
    $stats_stmt->execute();
    $stats_result = $stats_stmt->get_result();
    $stats = $stats_result->fetch_assoc();
    $stats_stmt->close();

    $data['usage_stats'] = $stats;

    sendResponse(200, 'success', 'Detail koridor berhasil diambil', $data);
}

/**
 * Handle POST request - Create new koridor
 *
 * @param mysqli $conn Database connection
 * @return void
 */
function handlePost($conn) {
    $input = getInputData();

    // Validate required fields
    $required = ['kode_koridor', 'nama_koridor', 'rute'];
    $validation = validateRequired($input, $required);
    if ($validation !== true) {
        sendResponse(400, 'error', $validation);
    }

    // Validate field lengths
    if (!validateStringLength($input['kode_koridor'], 1, 20)) {
        sendResponse(400, 'error', 'Kode koridor harus antara 1-20 karakter');
    }

    if (!validateStringLength($input['nama_koridor'], 1, 100)) {
        sendResponse(400, 'error', 'Nama koridor harus antara 1-100 karakter');
    }

    if (!validateStringLength($input['rute'], 1, 500)) {
        sendResponse(400, 'error', 'Rute harus antara 1-500 karakter');
    }

    // Check for duplicate kode_koridor
    if (isKoridorCodeExists($conn, $input['kode_koridor'])) {
        sendResponse(409, 'error', 'Kode koridor sudah ada');
    }

    // Check for duplicate nama_koridor
    if (isKoridorNameExists($conn, $input['nama_koridor'])) {
        sendResponse(409, 'error', 'Nama koridor sudah ada');
    }

    // Insert new koridor
    $stmt = $conn->prepare("
        INSERT INTO koridor (kode_koridor, nama_koridor, rute, status_aktif, keterangan)
        VALUES (?, ?, ?, ?, ?)
    ");

    $kode_koridor = $input['kode_koridor'];
    $nama_koridor = $input['nama_koridor'];
    $rute = $input['rute'];
    $status_aktif = isset($input['status_aktif']) ? (int) $input['status_aktif'] : 1;
    $keterangan = $input['keterangan'] ?? '';

    $stmt->bind_param("sssis", $kode_koridor, $nama_koridor, $rute, $status_aktif, $keterangan);

    if ($stmt->execute()) {
        $new_id = $conn->insert_id;
        $data = [
            'id_koridor' => $new_id,
            'kode_koridor' => $kode_koridor,
            'nama_koridor' => $nama_koridor
        ];
        sendResponse(201, 'success', 'Koridor berhasil ditambahkan', $data);
    } else {
        sendResponse(500, 'error', 'Gagal menambahkan koridor: ' . $conn->error);
    }

    $stmt->close();
}

/**
 * Handle PUT/PATCH request - Update existing koridor
 *
 * @param mysqli $conn Database connection
 * @param int $id_koridor Koridor ID
 * @return void
 */
function handlePut($conn, $id_koridor) {
    if (!$id_koridor) {
        sendResponse(400, 'error', 'ID koridor harus disertakan');
    }

    // Check if koridor exists
    if (!isKoridorExists($conn, $id_koridor)) {
        sendResponse(404, 'error', 'Koridor tidak ditemukan');
    }

    $input = getInputData();

    // If kode_koridor is being updated, check for duplicates
    if (isset($input['kode_koridor']) && isKoridorCodeExists($conn, $input['kode_koridor'], $id_koridor)) {
        sendResponse(409, 'error', 'Kode koridor sudah ada');
    }

    // If nama_koridor is being updated, check for duplicates
    if (isset($input['nama_koridor']) && isKoridorNameExists($conn, $input['nama_koridor'], $id_koridor)) {
        sendResponse(409, 'error', 'Nama koridor sudah ada');
    }

    // Validate field lengths if provided
    if (isset($input['kode_koridor']) && !validateStringLength($input['kode_koridor'], 1, 20)) {
        sendResponse(400, 'error', 'Kode koridor harus antara 1-20 karakter');
    }

    if (isset($input['nama_koridor']) && !validateStringLength($input['nama_koridor'], 1, 100)) {
        sendResponse(400, 'error', 'Nama koridor harus antara 1-100 karakter');
    }

    if (isset($input['rute']) && !validateStringLength($input['rute'], 1, 500)) {
        sendResponse(400, 'error', 'Rute harus antara 1-500 karakter');
    }

    // Build dynamic update query
    $update_fields = [];
    $types = '';
    $values = [];

    $allowed_fields = ['kode_koridor', 'nama_koridor', 'rute', 'status_aktif', 'keterangan'];

    foreach ($allowed_fields as $field) {
        if (isset($input[$field])) {
            $update_fields[] = "$field = ?";
            $values[] = $input[$field];

            // Determine type for bind_param
            if ($field === 'status_aktif') {
                $types .= 'i'; // integer
            } else {
                $types .= 's'; // string
            }
        }
    }

    if (empty($update_fields)) {
        sendResponse(400, 'error', 'Tidak ada data yang diubah');
    }

    // Add ID to values array for WHERE clause
    $values[] = $id_koridor;
    $types .= 'i'; // integer

    $sql = "UPDATE koridor SET " . implode(', ', $update_fields) . " WHERE id_koridor = ?";
    $stmt = $conn->prepare($sql);

    // Dynamic bind_param call
    $stmt->bind_param($types, ...$values);

    if ($stmt->execute()) {
        if ($stmt->affected_rows > 0) {
            sendResponse(200, 'success', 'Koridor berhasil diperbarui', ['id_koridor' => $id_koridor]);
        } else {
            sendResponse(200, 'success', 'Tidak ada perubahan data');
        }
    } else {
        sendResponse(500, 'error', 'Gagal memperbarui koridor: ' . $conn->error);
    }

    $stmt->close();
}

/**
 * Handle DELETE request - Delete koridor
 *
 * @param mysqli $conn Database connection
 * @param int $id_koridor Koridor ID
 * @return void
 */
function handleDelete($conn, $id_koridor) {
    if (!$id_koridor) {
        sendResponse(400, 'error', 'ID koridor harus disertakan');
    }

    // Check if koridor exists
    if (!isKoridorExists($conn, $id_koridor)) {
        sendResponse(404, 'error', 'Koridor tidak ditemukan');
    }

    // Check if koridor is being used in absensi table
    $koridor_data = getKoridorDataById($conn, $id_koridor);
    if (isKoridorInUse($conn, $koridor_data['nama_koridor'])) {
        sendResponse(409, 'error', 'Koridor masih digunakan dalam data absensi. Nonaktifkan koridor sebagai alternatif.');
    }

    $stmt = $conn->prepare("DELETE FROM koridor WHERE id_koridor = ?");
    $stmt->bind_param("i", $id_koridor);

    if ($stmt->execute()) {
        sendResponse(200, 'success', 'Koridor berhasil dihapus', ['id_koridor' => $id_koridor]);
    } else {
        sendResponse(500, 'error', 'Gagal menghapus koridor: ' . $conn->error);
    }

    $stmt->close();
}

// ============================================================================
// 4. HELPER FUNCTIONS
// ============================================================================

/**
 * Get input data from request (supports both JSON and form-data)
 *
 * @return array Input data
 */
function getInputData() {
    $content_type = $_SERVER['CONTENT_TYPE'] ?? '';

    if (strpos($content_type, 'application/json') !== false) {
        $json = file_get_contents('php://input');
        return json_decode($json, true) ?? [];
    }

    return $_POST;
}

/**
 * Check if koridor code already exists
 *
 * @param mysqli $conn Database connection
 * @param string $kode_koridor Koridor code
 * @param int|null $exclude_id Exclude this ID (for updates)
 * @return bool True if exists
 */
function isKoridorCodeExists($conn, $kode_koridor, $exclude_id = null) {
    if ($exclude_id) {
        $stmt = $conn->prepare("SELECT COUNT(*) as count FROM koridor WHERE kode_koridor = ? AND id_koridor != ?");
        $stmt->bind_param("si", $kode_koridor, $exclude_id);
    } else {
        $stmt = $conn->prepare("SELECT COUNT(*) as count FROM koridor WHERE kode_koridor = ?");
        $stmt->bind_param("s", $kode_koridor);
    }

    $stmt->execute();
    $result = $stmt->get_result();
    $row = $result->fetch_assoc();
    $stmt->close();

    return $row['count'] > 0;
}

/**
 * Check if koridor name already exists
 *
 * @param mysqli $conn Database connection
 * @param string $nama_koridor Koridor name
 * @param int|null $exclude_id Exclude this ID (for updates)
 * @return bool True if exists
 */
function isKoridorNameExists($conn, $nama_koridor, $exclude_id = null) {
    if ($exclude_id) {
        $stmt = $conn->prepare("SELECT COUNT(*) as count FROM koridor WHERE nama_koridor = ? AND id_koridor != ?");
        $stmt->bind_param("si", $nama_koridor, $exclude_id);
    } else {
        $stmt = $conn->prepare("SELECT COUNT(*) as count FROM koridor WHERE nama_koridor = ?");
        $stmt->bind_param("s", $nama_koridor);
    }

    $stmt->execute();
    $result = $stmt->get_result();
    $row = $result->fetch_assoc();
    $stmt->close();

    return $row['count'] > 0;
}

/**
 * Check if koridor exists by ID
 *
 * @param mysqli $conn Database connection
 * @param int $id_koridor Koridor ID
 * @return bool True if exists
 */
function isKoridorExists($conn, $id_koridor) {
    $stmt = $conn->prepare("SELECT COUNT(*) as count FROM koridor WHERE id_koridor = ?");
    $stmt->bind_param("i", $id_koridor);
    $stmt->execute();
    $result = $stmt->get_result();
    $row = $result->fetch_assoc();
    $stmt->close();

    return $row['count'] > 0;
}

/**
 * Get koridor data by ID
 *
 * @param mysqli $conn Database connection
 * @param int $id_koridor Koridor ID
 * @return array Koridor data
 */
function getKoridorDataById($conn, $id_koridor) {
    $stmt = $conn->prepare("SELECT nama_koridor FROM koridor WHERE id_koridor = ?");
    $stmt->bind_param("i", $id_koridor);
    $stmt->execute();
    $result = $stmt->get_result();
    $data = $result->fetch_assoc();
    $stmt->close();

    return $data;
}

/**
 * Get lambung (vehicle numbers) for a specific koridor
 *
 * @param mysqli $conn Database connection
 * @param string $kode_koridor Koridor code
 * @return void
 */
function getLambungByKoridor($conn, $kode_koridor) {
    // Validate input
    if (empty($kode_koridor)) {
        sendResponse(400, 'error', 'Kode koridor diperlukan');
        return;
    }

    // Prepare statement to get lambung for the specified koridor
    // Support two cases:
    // 1. Exact match: kor_kendaraan = 'K1'
    // 2. Shared armada: kor_kendaraan = 'K1,K2,K3A,K3B,K4' (e.g., CAD armadas)
    // Using FIND_IN_SET to handle comma-separated koridor codes
    $stmt = $conn->prepare("
        SELECT DISTINCT lambung 
        FROM kendaraan 
        WHERE kor_kendaraan = ? OR FIND_IN_SET(?, kor_kendaraan) > 0
        ORDER BY lambung ASC
    ");
    
    if (!$stmt) {
        sendResponse(500, 'error', 'Failed to prepare statement: ' . $conn->error);
        return;
    }
    
    $stmt->bind_param("ss", $kode_koridor, $kode_koridor);
    $stmt->execute();
    $result = $stmt->get_result();
    
    $lambungList = [];
    while ($row = $result->fetch_assoc()) {
        $lambungList[] = $row;  // Return full associative array with 'lambung' key
    }
    $stmt->close();
    
    sendResponse(200, 'success', 'Lambung berhasil diambil', $lambungList);
}

/**
 * Check if koridor is being used in attendance records
 *
 * @param mysqli $conn Database connection
 * @param string $nama_koridor Koridor name
 * @return bool True if in use
 */
function isKoridorInUse($conn, $nama_koridor) {
    $stmt = $conn->prepare("SELECT COUNT(*) as count FROM absensi WHERE koridor = ?");
    $stmt->bind_param("s", $nama_koridor);
    $stmt->execute();
    $result = $stmt->get_result();
    $row = $result->fetch_assoc();
    $stmt->close();

    return $row['count'] > 0;
}

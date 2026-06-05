<?php
/**
 * Lokasi Absensi API
 *
 * Handles CRUD operations for attendance location table.
 * Supports: GET (read all/one), POST (create), PUT (update), DELETE (delete)
 *
 * Clean Code Principles:
 * - Single Responsibility: Each function handles one task
 * - DRY: Reusable validation and response helpers
 * - Clear naming conventions
 *
 * Scalability Principles:
 * - RESTful design
 * - Prepared statements (SQL injection prevention)
 * - Consistent response format
 * - Easy to extend with new features
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/validator.php';

// ============================================================================
// 1. HANDLE REQUEST ROUTING
// ============================================================================
// Support X-HTTP-Method-Override header for environments that don't support PUT/DELETE
$method = $_SERVER['REQUEST_METHOD'];
if ($method === 'POST' && isset($_SERVER['HTTP_X_HTTP_METHOD_OVERRIDE'])) {
    $method = strtoupper($_SERVER['HTTP_X_HTTP_METHOD_OVERRIDE']);
}

$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$path_parts = explode('/', trim($uri, '/'));
$endpoint = end($path_parts);

// Extract ID from URL if present (e.g., /api/lokasi/5)
$id_lokasi = null;
if (is_numeric($endpoint)) {
    $id_lokasi = (int) $endpoint;
}

try {
    switch ($method) {
        case 'GET':
            handleGet($conn, $id_lokasi);
            break;

        case 'POST':
            handlePost($conn);
            break;

        case 'PUT':
            handlePut($conn, $id_lokasi);
            break;

        case 'DELETE':
            handleDelete($conn, $id_lokasi);
            break;

        default:
            sendResponse(405, 'error', 'Method tidak diizinkan', null, ['GET', 'POST', 'PUT', 'DELETE']);
            break;
    }
} catch (Exception $e) {
    error_log('Lokasi API Error: ' . $e->getMessage());
    sendResponse(500, 'error', 'Terjadi kesalahan pada server', $e->getMessage());
}

$conn->close();

// ============================================================================
// 2. HANDLER FUNCTIONS
// ============================================================================

/**
 * Handle GET request
 * - Without ID: return all locations
 * - With ID: return specific location
 */
function handleGet($conn, $id_lokasi = null) {
    if ($id_lokasi) {
        // Get single location
        $stmt = $conn->prepare("
            SELECT id_lokasi, nama_lokasi, latitude, longitude, radius_meter, alamat, keterangan
            FROM lokasi_absensi
            WHERE id_lokasi = ?
        ");
        $stmt->bind_param("i", $id_lokasi);
        $stmt->execute();
        $result = $stmt->get_result();

        if ($result->num_rows === 0) {
            sendResponse(404, 'error', 'Lokasi tidak ditemukan');
        }

        $data = $result->fetch_assoc();
        sendResponse(200, 'success', 'Detail lokasi berhasil diambil', $data);
        $stmt->close();
    } else {
        // Get all locations
        $result = $conn->query("
            SELECT id_lokasi, nama_lokasi, latitude, longitude, radius_meter, alamat, keterangan
            FROM lokasi_absensi
            ORDER BY nama_lokasi ASC
        ");

        $data = [];
        while ($row = $result->fetch_assoc()) {
            $data[] = $row;
        }

        sendResponse(200, 'success', 'Daftar lokasi berhasil diambil', $data);
    }
}

/**
 * Handle POST request - Create new location
 */
function handlePost($conn) {
    $input = getInputData();

    // Validate required fields
    $required = ['nama_lokasi', 'latitude', 'longitude', 'radius_meter'];
    $validation = validateRequired($input, $required);
    if ($validation !== true) {
        sendResponse(400, 'error', $validation);
    }

    // Validate numeric values
    if (!isNumericInRange($input['latitude'], -90, 90)) {
        sendResponse(400, 'error', 'Latitude harus berada di antara -90 sampai 90');
    }

    if (!isNumericInRange($input['longitude'], -180, 180)) {
        sendResponse(400, 'error', 'Longitude harus berada di antara -180 sampai 180');
    }

    if (!isNumericPositive($input['radius_meter'])) {
        sendResponse(400, 'error', 'Radius harus lebih dari 0');
    }

    // Check for duplicate location name
    if (isLocationNameExists($conn, $input['nama_lokasi'])) {
        sendResponse(409, 'error', 'Nama lokasi sudah ada');
    }

    // Insert new location
    $stmt = $conn->prepare("
        INSERT INTO lokasi_absensi (nama_lokasi, latitude, longitude, radius_meter, alamat, keterangan)
        VALUES (?, ?, ?, ?, ?, ?)
    ");

    $nama_lokasi = $input['nama_lokasi'];
    $latitude = $input['latitude'];
    $longitude = $input['longitude'];
    $radius_meter = $input['radius_meter'];
    $alamat = $input['alamat'] ?? '';
    $keterangan = $input['keterangan'] ?? '';

    $stmt->bind_param("ssddss", $nama_lokasi, $latitude, $longitude, $radius_meter, $alamat, $keterangan);

    if ($stmt->execute()) {
        $new_id = $conn->insert_id;
        $data = [
            'id_lokasi' => $new_id,
            'nama_lokasi' => $nama_lokasi
        ];
        sendResponse(201, 'success', 'Lokasi berhasil ditambahkan', $data);
    } else {
        sendResponse(500, 'error', 'Gagal menambahkan lokasi: ' . $conn->error);
    }

    $stmt->close();
}

/**
 * Handle PUT request - Update existing location
 */
function handlePut($conn, $id_lokasi) {
    if (!$id_lokasi) {
        sendResponse(400, 'error', 'ID lokasi harus disertakan');
    }

    // Check if location exists
    if (!isLocationExists($conn, $id_lokasi)) {
        sendResponse(404, 'error', 'Lokasi tidak ditemukan');
    }

    $input = getInputData();

    // If nama_lokasi is being updated, check for duplicates
    if (isset($input['nama_lokasi']) && isLocationNameExists($conn, $input['nama_lokasi'], $id_lokasi)) {
        sendResponse(409, 'error', 'Nama lokasi sudah ada');
    }

    // Validate coordinates if provided
    if (isset($input['latitude']) && !isNumericInRange($input['latitude'], -90, 90)) {
        sendResponse(400, 'error', 'Latitude harus berada di antara -90 sampai 90');
    }

    if (isset($input['longitude']) && !isNumericInRange($input['longitude'], -180, 180)) {
        sendResponse(400, 'error', 'Longitude harus berada di antara -180 sampai 180');
    }

    if (isset($input['radius_meter']) && !isNumericPositive($input['radius_meter'])) {
        sendResponse(400, 'error', 'Radius harus lebih dari 0');
    }

    // Build dynamic update query
    $update_fields = [];
    $types = '';
    $values = [];

    $allowed_fields = ['nama_lokasi', 'latitude', 'longitude', 'radius_meter', 'alamat', 'keterangan'];

    foreach ($allowed_fields as $field) {
        if (isset($input[$field])) {
            $update_fields[] = "$field = ?";
            $values[] = $input[$field];

            // Determine type for bind_param
            if ($field === 'latitude' || $field === 'longitude' || $field === 'radius_meter') {
                $types .= 'd'; // double
            } else {
                $types .= 's'; // string
            }
        }
    }

    if (empty($update_fields)) {
        sendResponse(400, 'error', 'Tidak ada data yang diubah');
    }

    // Add ID to values array for WHERE clause
    $values[] = $id_lokasi;
    $types .= 'i'; // integer

    $sql = "UPDATE lokasi_absensi SET " . implode(', ', $update_fields) . " WHERE id_lokasi = ?";
    $stmt = $conn->prepare($sql);

    // Dynamic bind_param call
    $stmt->bind_param($types, ...$values);

    if ($stmt->execute()) {
        if ($stmt->affected_rows > 0) {
            sendResponse(200, 'success', 'Lokasi berhasil diperbarui', ['id_lokasi' => $id_lokasi]);
        } else {
            sendResponse(200, 'success', 'Tidak ada perubahan data');
        }
    } else {
        sendResponse(500, 'error', 'Gagal memperbarui lokasi: ' . $conn->error);
    }

    $stmt->close();
}

/**
 * Handle DELETE request - Delete location
 */
function handleDelete($conn, $id_lokasi) {
    if (!$id_lokasi) {
        sendResponse(400, 'error', 'ID lokasi harus disertakan');
    }

    // Check if location exists
    if (!isLocationExists($conn, $id_lokasi)) {
        sendResponse(404, 'error', 'Lokasi tidak ditemukan');
    }

    // Check if location is being used in absensi table
    if (isLocationInUse($conn, $id_lokasi)) {
        sendResponse(409, 'error', 'Lokasi masih digunakan dalam data absensi');
    }

    $stmt = $conn->prepare("DELETE FROM lokasi_absensi WHERE id_lokasi = ?");
    $stmt->bind_param("i", $id_lokasi);

    if ($stmt->execute()) {
        sendResponse(200, 'success', 'Lokasi berhasil dihapus', ['id_lokasi' => $id_lokasi]);
    } else {
        sendResponse(500, 'error', 'Gagal menghapus lokasi: ' . $conn->error);
    }

    $stmt->close();
}

// ============================================================================
// 3. HELPER FUNCTIONS
// ============================================================================

/**
 * Get input data from request
 * Supports both form-data and JSON
 */
function getInputData() {
    $content_type = $_SERVER['CONTENT_TYPE'] ?? '';

    if (strpos($content_type, 'application/json') !== false) {
        $json = file_get_contents('php://input');
        return json_decode($json, true) ?? [];
    }

    return array_merge($_POST, $_REQUEST);
}

/**
 * Check if location name already exists
 */
function isLocationNameExists($conn, $nama_lokasi, $exclude_id = null) {
    if ($exclude_id) {
        $stmt = $conn->prepare("SELECT COUNT(*) as count FROM lokasi_absensi WHERE nama_lokasi = ? AND id_lokasi != ?");
        $stmt->bind_param("si", $nama_lokasi, $exclude_id);
    } else {
        $stmt = $conn->prepare("SELECT COUNT(*) as count FROM lokasi_absensi WHERE nama_lokasi = ?");
        $stmt->bind_param("s", $nama_lokasi);
    }

    $stmt->execute();
    $result = $stmt->get_result();
    $row = $result->fetch_assoc();
    $stmt->close();

    return $row['count'] > 0;
}

/**
 * Check if location exists by ID
 */
function isLocationExists($conn, $id_lokasi) {
    $stmt = $conn->prepare("SELECT COUNT(*) as count FROM lokasi_absensi WHERE id_lokasi = ?");
    $stmt->bind_param("i", $id_lokasi);
    $stmt->execute();
    $result = $stmt->get_result();
    $row = $result->fetch_assoc();
    $stmt->close();

    return $row['count'] > 0;
}

/**
 * Check if location is being used in attendance records
 */
function isLocationInUse($conn, $id_lokasi) {
    $stmt = $conn->prepare("SELECT COUNT(*) as count FROM absensi WHERE id_lokasi_masuk = ?");
    $stmt->bind_param("i", $id_lokasi);
    $stmt->execute();
    $result = $stmt->get_result();
    $row = $result->fetch_assoc();
    $stmt->close();

    return $row['count'] > 0;
}

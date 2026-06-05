<?php
/**
 * Edit Departemen & Shift API
 * 
 * Handles updating departemen and shift information for attendance records.
 * Supports GET (retrieve single record) and PUT/PATCH (update) methods.
 */

require_once __DIR__ . '/../config/database.php';

// Handle HTTP method
$method = $_SERVER['REQUEST_METHOD'];

// Support method override for servers that don't support PUT/PATCH
if (isset($_SERVER['HTTP_X_HTTP_METHOD_OVERRIDE'])) {
    $method = $_SERVER['HTTP_X_HTTP_METHOD_OVERRIDE'];
}

// Parse URL to get ID if present
$path = isset($_SERVER['PATH_INFO']) ? $_SERVER['PATH_INFO'] : '';
$segments = explode('/', trim($path, '/'));
$idAbsensi = !empty($segments[0]) ? intval($segments[0]) : null;

switch ($method) {
    case 'GET':
        if (!$idAbsensi) {
            http_response_code(400);
            echo json_encode([
                'status' => 'error',
                'message' => 'ID absensi diperlukan untuk mengambil data'
            ]);
            exit;
        }
        getDepartemenShift($conn, $idAbsensi);
        break;

    case 'PUT':
    case 'PATCH':
        if (!$idAbsensi) {
            http_response_code(400);
            echo json_encode([
                'status' => 'error',
                'message' => 'ID absensi diperlukan untuk memperbarui data'
            ]);
            exit;
        }
        updateDepartemenShift($conn, $idAbsensi);
        break;

    default:
        http_response_code(405);
        echo json_encode([
            'status' => 'error',
            'message' => 'Method not allowed'
        ]);
        break;
}

/**
 * Get departemen and shift data for a specific attendance record
 * 
 * @param mysqli $conn Database connection
 * @param int $idAbsensi Attendance ID
 * @return void
 */
function getDepartemenShift($conn, $idAbsensi) {
    try {
        $stmt = $conn->prepare("
            SELECT 
                a.id_absensi,
                k.id_karyawan,
                k.nama_karyawan,
                k.departemen,
                a.shift,
                a.is_lembur,
                a.keterangan_lembur
            FROM absensi a
            LEFT JOIN karyawan k ON a.id_karyawan = k.id_karyawan
            WHERE a.id_absensi = ?
        ");

        if (!$stmt) {
            throw new Exception('Prepare statement failed: ' . $conn->error);
        }

        $stmt->bind_param('i', $idAbsensi);
        $stmt->execute();
        $result = $stmt->get_result();

        if ($result->num_rows === 0) {
            http_response_code(404);
            echo json_encode([
                'status' => 'error',
                'message' => 'Data absensi tidak ditemukan'
            ]);
            $stmt->close();
            exit;
        }

        $data = $result->fetch_assoc();
        $stmt->close();

        http_response_code(200);
        echo json_encode([
            'status' => 'success',
            'data' => $data
        ]);
    } catch (Exception $e) {
        http_response_code(500);
        error_log('Error getting departemen/shift: ' . $e->getMessage());
        echo json_encode([
            'status' => 'error',
            'message' => 'Gagal mengambil data: ' . $e->getMessage()
        ]);
    }
}

/**
 * Update departemen and shift for a specific attendance record
 * 
 * @param mysqli $conn Database connection
 * @param int $idAbsensi Attendance ID
 * @return void
 */
function updateDepartemenShift($conn, $idAbsensi) {
    try {
        // Get JSON input
        $input = json_decode(file_get_contents('php://input'), true);

        if (!$input) {
            http_response_code(400);
            echo json_encode([
                'status' => 'error',
                'message' => 'Input tidak valid'
            ]);
            exit;
        }

        // Validate required fields
        if (!isset($input['departemen']) || !isset($input['shift'])) {
            http_response_code(400);
            echo json_encode([
                'status' => 'error',
                'message' => 'Departemen dan Shift harus diisi'
            ]);
            exit;
        }

        $departemen = trim($input['departemen']);
        $shift = trim($input['shift']);

        if (empty($departemen)) {
            http_response_code(400);
            echo json_encode([
                'status' => 'error',
                'message' => 'Departemen tidak boleh kosong'
            ]);
            exit;
        }

        if (empty($shift)) {
            http_response_code(400);
            echo json_encode([
                'status' => 'error',
                'message' => 'Shift tidak boleh kosong'
            ]);
            exit;
        }

        // Validate shift value
        $validShifts = ['Pagi', 'Siang', 'Longshift', 'Lembur'];
        if (!in_array($shift, $validShifts)) {
            http_response_code(400);
            echo json_encode([
                'status' => 'error',
                'message' => 'Shift tidak valid. Pilihan: ' . implode(', ', $validShifts)
            ]);
            exit;
        }

        // Check if record exists
        $checkStmt = $conn->prepare("SELECT id_absensi FROM absensi WHERE id_absensi = ?");
        $checkStmt->bind_param('i', $idAbsensi);
        $checkStmt->execute();
        $result = $checkStmt->get_result();

        if ($result->num_rows === 0) {
            http_response_code(404);
            echo json_encode([
                'status' => 'error',
                'message' => 'Data absensi tidak ditemukan'
            ]);
            $checkStmt->close();
            exit;
        }
        $checkStmt->close();

        // Determine lembur flags based on shift
        $isLembur = ($shift === 'Lembur') ? 1 : 0;
        $keteranganLembur = ($shift === 'Lembur' || $shift === 'Longshift') ? $shift : null;

        // Update absensi table (shift)
        $updateAbsensiStmt = $conn->prepare("
            UPDATE absensi 
            SET shift = ?, is_lembur = ?, keterangan_lembur = ?
            WHERE id_absensi = ?
        ");

        if (!$updateAbsensiStmt) {
            throw new Exception('Prepare statement failed: ' . $conn->error);
        }

        $updateAbsensiStmt->bind_param('sisi', $shift, $isLembur, $keteranganLembur, $idAbsensi);
        
        if (!$updateAbsensiStmt->execute()) {
            throw new Exception('Gagal mengupdate data absensi: ' . $updateAbsensiStmt->error);
        }

        $updateAbsensiStmt->close();

        // Update karyawan table (departemen)
        $updateKaryawanStmt = $conn->prepare("
            UPDATE karyawan k
            INNER JOIN absensi a ON k.id_karyawan = a.id_karyawan
            SET k.departemen = ?
            WHERE a.id_absensi = ?
        ");

        if (!$updateKaryawanStmt) {
            throw new Exception('Prepare statement failed: ' . $conn->error);
        }

        $updateKaryawanStmt->bind_param('si', $departemen, $idAbsensi);
        
        if (!$updateKaryawanStmt->execute()) {
            throw new Exception('Gagal mengupdate data karyawan: ' . $updateKaryawanStmt->error);
        }

        $updateKaryawanStmt->close();

        http_response_code(200);
        echo json_encode([
            'status' => 'success',
            'message' => 'Departemen dan Shift berhasil diperbarui',
            'data' => [
                'id_absensi' => $idAbsensi,
                'departemen' => $departemen,
                'shift' => $shift,
                'is_lembur' => $isLembur
            ]
        ]);
    } catch (Exception $e) {
        http_response_code(500);
        error_log('Error updating departemen/shift: ' . $e->getMessage());
        echo json_encode([
            'status' => 'error',
            'message' => 'Gagal memperbarui data: ' . $e->getMessage()
        ]);
    }
}

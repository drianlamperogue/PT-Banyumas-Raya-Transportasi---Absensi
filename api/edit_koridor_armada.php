<?php
/**
 * Edit Koridor & Armada API
 * 
 * Handles updating koridor and armada information for attendance records.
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
        getKoridorArmada($conn, $idAbsensi);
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
        updateKoridorArmada($conn, $idAbsensi);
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
 * Get koridor and armada data for a specific attendance record
 * 
 * @param mysqli $conn Database connection
 * @param int $idAbsensi Attendance ID
 * @return void
 */
function getKoridorArmada($conn, $idAbsensi) {
    try {
        $stmt = $conn->prepare("
            SELECT 
                id_absensi,
                koridor,
                no_bis,
                shift
            FROM absensi 
            WHERE id_absensi = ?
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
        error_log('Error getting koridor/armada: ' . $e->getMessage());
        echo json_encode([
            'status' => 'error',
            'message' => 'Gagal mengambil data: ' . $e->getMessage()
        ]);
    }
}

/**
 * Update koridor and armada for a specific attendance record
 * 
 * @param mysqli $conn Database connection
 * @param int $idAbsensi Attendance ID
 * @return void
 */
function updateKoridorArmada($conn, $idAbsensi) {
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
        if (!isset($input['koridor']) || !isset($input['no_bis'])) {
            http_response_code(400);
            echo json_encode([
                'status' => 'error',
                'message' => 'Koridor dan Nomor Bis harus diisi'
            ]);
            exit;
        }

        $koridor = trim($input['koridor']);
        $noBis = trim($input['no_bis']);

        if (empty($koridor) || empty($noBis)) {
            http_response_code(400);
            echo json_encode([
                'status' => 'error',
                'message' => 'Koridor dan Nomor Bis tidak boleh kosong'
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

        // Update record
        $updateStmt = $conn->prepare("
            UPDATE absensi 
            SET koridor = ?, no_bis = ?
            WHERE id_absensi = ?
        ");

        if (!$updateStmt) {
            throw new Exception('Prepare statement failed: ' . $conn->error);
        }

        $updateStmt->bind_param('ssi', $koridor, $noBis, $idAbsensi);
        
        if ($updateStmt->execute()) {
            http_response_code(200);
            echo json_encode([
                'status' => 'success',
                'message' => 'Koridor dan Armada berhasil diperbarui',
                'data' => [
                    'id_absensi' => $idAbsensi,
                    'koridor' => $koridor,
                    'no_bis' => $noBis
                ]
            ]);
        } else {
            throw new Exception('Gagal mengupdate data: ' . $updateStmt->error);
        }

        $updateStmt->close();
    } catch (Exception $e) {
        http_response_code(500);
        error_log('Error updating koridor/armada: ' . $e->getMessage());
        echo json_encode([
            'status' => 'error',
            'message' => 'Gagal memperbarui data: ' . $e->getMessage()
        ]);
    }
}

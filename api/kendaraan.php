<?php
/**
 * Kendaraan API Endpoint
 * Handles CRUD operations for kendaraan table
 * 
 * Supported Methods:
 * - GET: Retrieve kendaraan data (all or by ID)
 * - POST: Create new kendaraan
 * - PUT: Update existing kendaraan
 * - DELETE: Delete kendaraan
 * 
 * @package Absensi Transportasi Banyumas
 * @version 2.0.0
 * @since 2026-04-14
 */

// Enable error reporting for development (disable in production)
error_reporting(E_ALL);
ini_set('display_errors', 0);
ini_set('log_errors', 1);

// Set headers
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');

// Include database configuration
require_once __DIR__ . '/../config/database.php';

/**
 * Get database connection
 */
function getDbConnection() {
    try {
        $pdo = new PDO(
            "mysql:host=" . DB_HOST . ";port=" . DB_PORT . ";dbname=" . DB_NAME . ";charset=utf8mb4",
            DB_USER,
            DB_PASS,
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]
        );
        return $pdo;
    } catch (PDOException $e) {
        error_log("Database connection error: " . $e->getMessage());
        throw new Exception("Koneksi database gagal.");
    }
}

/**
 * Send JSON response
 */
function sendResponse($status = 'success', $data = null, $message = '', $httpCode = 200) {
    http_response_code($httpCode);
    echo json_encode([
        'status' => $status,
        'message' => $message,
        'data' => $data,
    ], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    exit;
}

/**
 * Get request method
 */
function getRequestMethod() {
    $method = $_SERVER['REQUEST_METHOD'];
    
    // Support method override via header
    if ($method === 'POST' && isset($_SERVER['HTTP_X_HTTP_METHOD_OVERRIDE'])) {
        $method = strtoupper($_SERVER['HTTP_X_HTTP_METHOD_OVERRIDE']);
    }
    
    return $method;
}

/**
 * Parse JSON request body
 */
function parseRequestBody() {
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);
    
    if (json_last_error() !== JSON_ERROR_NONE) {
        throw new Exception('Invalid JSON request body');
    }
    
    return $data ?: [];
}

/**
 * GET handler - Retrieve kendaraan data
 */
function handleGet($pdo, $params) {
    $id = $params['id'] ?? null;

    if ($id) {
        // Get single kendaraan by ID
        $stmt = $pdo->prepare("SELECT * FROM kendaraan WHERE id_kendaraan = :id LIMIT 1");
        $stmt->execute(['id' => $id]);
        $kendaraan = $stmt->fetch();

        if ($kendaraan) {
            sendResponse('success', $kendaraan, 'Data kendaraan ditemukan');
        } else {
            sendResponse('error', null, 'Data kendaraan tidak ditemukan', 404);
        }
    } else {
        // Build query with optional filters
        $conditions = [];
        $queryParams = [];

        // Filter by kor_kendaraan (koridor code/name)
        // Supports both: single value (K1) and comma-separated (K1,K2,K3)
        if (!empty($_GET['kor_kendaraan'])) {
            $korCode = trim($_GET['kor_kendaraan']);
            // Use FIND_IN_SET to match in comma-separated values
            // e.g., FIND_IN_SET('K1', 'K1,K2,K3') returns 1 (true)
            $conditions[] = 'FIND_IN_SET(:kor_kendaraan, kor_kendaraan) > 0';
            $queryParams['kor_kendaraan'] = $korCode;
        }

        // Filter by koridor_id (foreign key relationship if column exists)
        if (!empty($_GET['koridor_id'])) {
            $hasKoridorId = columnExists($pdo, 'kendaraan', 'id_koridor');
            if ($hasKoridorId) {
                $conditions[] = 'id_koridor = :koridor_id';
                $queryParams['koridor_id'] = (int)$_GET['koridor_id'];
            }
        }

        // Filter by status_aktif (only if column exists)
        if (isset($_GET['status_aktif']) && $_GET['status_aktif'] !== '') {
            $hasStatusAktif = columnExists($pdo, 'kendaraan', 'status_aktif');
            if ($hasStatusAktif) {
                $conditions[] = 'status_aktif = :status_aktif';
                $queryParams['status_aktif'] = (int)$_GET['status_aktif'];
            }
        }

        // Search filter (supports both schemas)
        if (!empty($_GET['search'])) {
            $searchConditions = [];
            $searchTerm = '%' . $_GET['search'] . '%';
            
            // Check if columns exist before adding to search
            $hasNomorPolisi = columnExists($pdo, 'kendaraan', 'nomor_polisi');
            $hasNamaKendaraan = columnExists($pdo, 'kendaraan', 'nama_kendaraan');
            $hasJenis = columnExists($pdo, 'kendaraan', 'jenis');
            $hasLambung = columnExists($pdo, 'kendaraan', 'lambung');
            $hasKorKendaraan = columnExists($pdo, 'kendaraan', 'kor_kendaraan');

            if ($hasNomorPolisi) $searchConditions[] = 'nomor_polisi LIKE :search';
            if ($hasNamaKendaraan) $searchConditions[] = 'nama_kendaraan LIKE :search';
            if ($hasJenis) $searchConditions[] = 'jenis LIKE :search';
            if ($hasLambung) $searchConditions[] = 'lambung LIKE :search';
            // For kor_kendaraan, support both exact and comma-separated search
            if ($hasKorKendaraan) {
                $searchConditions[] = 'kor_kendaraan LIKE :search';
                // Also support searching within comma-separated values
                // e.g., search for "K1" should find "K1,K2,K3"
            }

            if (!empty($searchConditions)) {
                $conditions[] = '(' . implode(' OR ', $searchConditions) . ')';
                $queryParams['search'] = $searchTerm;
            }
        }

        // Build WHERE clause
        $whereClause = !empty($conditions) ? 'WHERE ' . implode(' AND ', $conditions) : '';

        // Get total count
        $countStmt = $pdo->prepare("SELECT COUNT(*) as total FROM kendaraan {$whereClause}");
        $countStmt->execute($queryParams);
        $total = $countStmt->fetch()['total'];

        // Get data with pagination
        $page = isset($_GET['page']) ? max(1, (int)$_GET['page']) : 1;
        $perPage = isset($_GET['per_page']) ? max(1, min(100, (int)$_GET['per_page'])) : 20;
        $offset = ($page - 1) * $perPage;

        $stmt = $pdo->prepare("
            SELECT * FROM kendaraan
            {$whereClause}
            ORDER BY urutan ASC, id_kendaraan ASC
            LIMIT :limit OFFSET :offset
        ");

        // Bind pagination parameters
        $stmt->bindValue(':limit', $perPage, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);

        // Bind filter parameters (need to re-bind for the main query)
        foreach ($queryParams as $key => $value) {
            $stmt->bindValue(':' . $key, $value);
        }

        $stmt->execute();
        $kendaraanList = $stmt->fetchAll();

        sendResponse('success', [
            'data' => $kendaraanList,
            'pagination' => [
                'page' => $page,
                'per_page' => $perPage,
                'total' => $total,
                'total_pages' => ceil($total / $perPage),
            ]
        ], 'Data kendaraan berhasil diambil');
    }
}

/**
 * Check if a column exists in a table
 * @param PDO $pdo
 * @param string $table
 * @param string $column
 * @return bool
 */
function columnExists($pdo, $table, $column) {
    try {
        $stmt = $pdo->prepare("
            SELECT COUNT(*) 
            FROM information_schema.COLUMNS 
            WHERE TABLE_SCHEMA = DATABASE() 
            AND TABLE_NAME = :table 
            AND COLUMN_NAME = :column
        ");
        $stmt->execute([
            'table' => $table,
            'column' => $column
        ]);
        return $stmt->fetchColumn() > 0;
    } catch (Exception $e) {
        return false;
    }
}

/**
 * POST handler - Create new kendaraan
 */
function handlePost($pdo) {
    $data = parseRequestBody();
    
    // Validate required fields
    if (empty($data['kor_kendaraan'])) {
        sendResponse('error', null, 'Kor kendaraan wajib diisi', 400);
    }
    
    if (empty($data['lambung'])) {
        sendResponse('error', null, 'Lambung wajib diisi', 400);
    }
    
    // Validate length
    if (strlen($data['kor_kendaraan']) > 50) {
        sendResponse('error', null, 'Kor kendaraan maksimal 50 karakter', 400);
    }
    
    if (strlen($data['lambung']) > 50) {
        sendResponse('error', null, 'Lambung maksimal 50 karakter', 400);
    }
    
    try {
        $stmt = $pdo->prepare("
            INSERT INTO kendaraan (urutan, kor_kendaraan, lambung) 
            VALUES (:urutan, :kor_kendaraan, :lambung)
        ");
        
        $stmt->execute([
            'urutan' => isset($data['urutan']) ? (int)$data['urutan'] : null,
            'kor_kendaraan' => trim($data['kor_kendaraan']),
            'lambung' => trim($data['lambung']),
        ]);
        
        $newId = (int)$pdo->lastInsertId();
        
        sendResponse('success', [
            'id_kendaraan' => $newId,
            'urutan' => $data['urutan'] ?? null,
            'kor_kendaraan' => trim($data['kor_kendaraan']),
            'lambung' => trim($data['lambung']),
        ], 'Data kendaraan berhasil ditambahkan', 201);
        
    } catch (PDOException $e) {
        if ($e->getCode() == 23000) { // Duplicate entry
            sendResponse('error', null, 'Kombinasi kor kendaraan dan lambung sudah ada', 409);
        }
        throw $e;
    }
}

/**
 * PUT handler - Update existing kendaraan
 */
function handlePut($pdo, $params) {
    $id = $params['id'] ?? null;
    
    if (!$id) {
        sendResponse('error', null, 'ID kendaraan harus disertakan', 400);
    }
    
    // Check if kendaraan exists
    $checkStmt = $pdo->prepare("SELECT id_kendaraan FROM kendaraan WHERE id_kendaraan = :id LIMIT 1");
    $checkStmt->execute(['id' => $id]);
    
    if (!$checkStmt->fetch()) {
        sendResponse('error', null, 'Data kendaraan tidak ditemukan', 404);
    }
    
    $data = parseRequestBody();
    
    // Validate required fields
    if (empty($data['kor_kendaraan'])) {
        sendResponse('error', null, 'Kor kendaraan wajib diisi', 400);
    }
    
    if (empty($data['lambung'])) {
        sendResponse('error', null, 'Lambung wajib diisi', 400);
    }
    
    // Validate length
    if (strlen($data['kor_kendaraan']) > 50) {
        sendResponse('error', null, 'Kor kendaraan maksimal 50 karakter', 400);
    }
    
    if (strlen($data['lambung']) > 50) {
        sendResponse('error', null, 'Lambung maksimal 50 karakter', 400);
    }
    
    try {
        $stmt = $pdo->prepare("
            UPDATE kendaraan 
            SET urutan = :urutan, 
                kor_kendaraan = :kor_kendaraan, 
                lambung = :lambung 
            WHERE id_kendaraan = :id
        ");
        
        $stmt->execute([
            'id' => (int)$id,
            'urutan' => isset($data['urutan']) ? (int)$data['urutan'] : null,
            'kor_kendaraan' => trim($data['kor_kendaraan']),
            'lambung' => trim($data['lambung']),
        ]);
        
        sendResponse('success', [
            'id_kendaraan' => (int)$id,
            'urutan' => $data['urutan'] ?? null,
            'kor_kendaraan' => trim($data['kor_kendaraan']),
            'lambung' => trim($data['lambung']),
        ], 'Data kendaraan berhasil diperbarui');
        
    } catch (PDOException $e) {
        if ($e->getCode() == 23000) { // Duplicate entry
            sendResponse('error', null, 'Kombinasi kor kendaraan dan lambung sudah ada', 409);
        }
        throw $e;
    }
}

/**
 * DELETE handler - Delete kendaraan
 */
function handleDelete($pdo, $params) {
    $id = $params['id'] ?? null;
    
    if (!$id) {
        sendResponse('error', null, 'ID kendaraan harus disertakan', 400);
    }
    
    // Check if kendaraan exists
    $checkStmt = $pdo->prepare("SELECT id_kendaraan, kor_kendaraan, lambung FROM kendaraan WHERE id_kendaraan = :id LIMIT 1");
    $checkStmt->execute(['id' => $id]);
    $kendaraan = $checkStmt->fetch();
    
    if (!$kendaraan) {
        sendResponse('error', null, 'Data kendaraan tidak ditemukan', 404);
    }
    
    try {
        $stmt = $pdo->prepare("DELETE FROM kendaraan WHERE id_kendaraan = :id");
        $stmt->execute(['id' => (int)$id]);
        
        sendResponse('success', null, 'Kendaraan "' . $kendaraan['lambung'] . '" berhasil dihapus');
        
    } catch (PDOException $e) {
        sendResponse('error', null, 'Gagal menghapus data kendaraan: ' . $e->getMessage(), 500);
    }
}

// ============================================
// Main Router
// ============================================

try {
    $pdo = getDbConnection();
    $method = getRequestMethod();
    
    // Extract ID from URL path (e.g., /api/kendaraan.php/123)
    $pathInfo = $_SERVER['PATH_INFO'] ?? '';
    $pathParts = explode('/', trim($pathInfo, '/'));
    $id = $pathParts[0] ?? null;
    
    // Route to handler
    switch ($method) {
        case 'GET':
            handleGet($pdo, ['id' => $id]);
            break;
            
        case 'POST':
            handlePost($pdo);
            break;
            
        case 'PUT':
            handlePut($pdo, ['id' => $id]);
            break;
            
        case 'DELETE':
            handleDelete($pdo, ['id' => $id]);
            break;
            
        default:
            sendResponse('error', null, 'HTTP method tidak didukung', 405);
            break;
    }
    
} catch (Exception $e) {
    error_log("Kendaraan API Error: " . $e->getMessage());
    sendResponse('error', null, 'Terjadi kesalahan pada server: ' . $e->getMessage(), 500);
}

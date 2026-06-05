<?php
/**
 * Authentication Middleware
 *
 * Verifies admin authentication for API requests.
 * Must be included before processing any admin-only operations.
 */

// Prevent direct access
if (!defined('API_ENTRY')) {
    define('API_ENTRY', true);
}

// ============================================================================
// 1. HELPER: VERIFY ADMIN TOKEN
// ============================================================================

/**
 * Verify if the request comes from an authenticated admin
 *
 * Expects Authorization header with format: "Bearer <token>"
 * where token is base64-encoded JSON: {"id_karyawan":"admin","departemen":"Admin"}
 *
 * For simplicity with localStorage-based auth, we accept:
 * - Header: X-Auth-User containing base64 user data
 * - Or query param: ?auth_token=<base64_token>
 *
 * @return array User data if authenticated
 * @throws Exception If not authenticated
 */
function verifyAdminAuth() {
    $userData = getAuthUserData();

    if (!$userData) {
        throw new Exception('Token autentikasi tidak ditemukan', 401);
    }

    if (!isset($userData['departemen']) || $userData['departemen'] !== 'Admin') {
        throw new Exception('Akses ditolak. Hanya admin yang diizinkan', 403);
    }

    return $userData;
}

// ============================================================================
// 2. HELPER: EXTRACT USER DATA FROM REQUEST
// ============================================================================

/**
 * Extract user data from authentication headers
 *
 * @return array|null User data or null if not found
 */
function getAuthUserData() {
    // Try X-Auth-User header first
    $headers = getallheaders();
    
    if (isset($headers['X-Auth-User'])) {
        $decoded = base64_decode($headers['X-Auth-User'], true);
        if ($decoded !== false) {
            $userData = json_decode($decoded, true);
            if (json_last_error() === JSON_ERROR_NONE) {
                return $userData;
            }
        }
    }

    // Fallback: Try Authorization Bearer token
    if (isset($headers['Authorization'])) {
        $token = str_replace('Bearer ', '', $headers['Authorization']);
        $decoded = base64_decode($token, true);
        if ($decoded !== false) {
            $userData = json_decode($decoded, true);
            if (json_last_error() === JSON_ERROR_NONE) {
                return $userData;
            }
        }
    }

    // Fallback: Try query parameter
    if (isset($_GET['auth_token'])) {
        $decoded = base64_decode($_GET['auth_token'], true);
        if ($decoded !== false) {
            $userData = json_decode($decoded, true);
            if (json_last_error() === JSON_ERROR_NONE) {
                return $userData;
            }
        }
    }

    return null;
}

// ============================================================================
// 3. HELPER: CREATE AUTH TOKEN
// ============================================================================

/**
 * Create base64 auth token from user data
 *
 * @param array $userData User data array
 * @return string Base64 encoded token
 */
function createAuthToken($userData) {
    return base64_encode(json_encode($userData));
}

?>

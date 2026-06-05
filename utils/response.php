<?php
/**
 * Response Helper
 *
 * Centralized response handler for consistent API responses.
 * Provides standardized JSON response format across all endpoints.
 */

/**
 * Send standardized JSON response
 *
 * @param int $httpCode HTTP status code
 * @param string $status Response status ('success' or 'error')
 * @param string $message Human-readable message
 * @param mixed $data Response data (optional)
 * @param array $headers Additional headers (optional)
 */
function sendResponse($httpCode, $status, $message, $data = null, $headers = []) {
    // Set HTTP status code
    http_response_code($httpCode);

    // Build response array
    $response = [
        'status' => $status,
        'message' => $message
    ];

    // Add data if provided
    if ($data !== null) {
        $response['data'] = $data;
    }

    // Add allowed methods for 405 responses
    if (!empty($headers)) {
        header('Allow: ' . implode(', ', $headers));
    }

    // Send response
    echo json_encode($response, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    exit;
}

/**
 * Send success response
 */
function sendSuccess($message, $data = null, $httpCode = 200) {
    sendResponse($httpCode, 'success', $message, $data);
}

/**
 * Send error response
 */
function sendError($message, $httpCode = 400, $data = null) {
    sendResponse($httpCode, 'error', $message, $data);
}

<?php
/**
 * Check Lokasi Database Structure and Data
 * Diagnostic tool to verify lokasi_absensi table exists and has data
 */

require_once '../config/database.php';

header('Content-Type: application/json');

try {
    $response = [
        'success' => false,
        'message' => '',
        'table_exists' => false,
        'row_count' => 0,
        'data' => []
    ];

    // Check if table exists
    $checkTable = $conn->query("SHOW TABLES LIKE 'lokasi_absensi'");
    
    if ($checkTable->num_rows === 0) {
        $response['message'] = 'Table lokasi_absensi does not exist!';
        $response['solution'] = 'Run SQL migration to create the table';
        echo json_encode($response);
        exit;
    }

    $response['table_exists'] = true;

    // Count rows
    $countResult = $conn->query("SELECT COUNT(*) as total FROM lokasi_absensi");
    $rowCount = $countResult->fetch_assoc()['total'];
    $response['row_count'] = (int)$rowCount;

    if ($rowCount === 0) {
        $response['message'] = 'Table exists but has no data!';
        $response['solution'] = 'Insert location data using admin panel or SQL query';
        echo json_encode($response);
        exit;
    }

    // Get all data
    $result = $conn->query("SELECT * FROM lokasi_absensi ORDER BY id_lokasi");
    while ($row = $result->fetch_assoc()) {
        $response['data'][] = $row;
    }

    $response['success'] = true;
    $response['message'] = "Table exists with {$rowCount} location(s)";

    echo json_encode($response);

} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Database error: ' . $e->getMessage()
    ]);
} finally {
    if ($conn) {
        $conn->close();
    }
}
?>

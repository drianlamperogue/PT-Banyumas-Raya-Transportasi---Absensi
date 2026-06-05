<?php
/**
 * Get Lokasi Absensi API
 * Retrieve all attendance zones/locations from database
 * 
 * Clean Code Principles:
 * - Consistent response format
 * - Proper error handling
 * - Clear variable naming
 * - Scalable for future enhancements
 * 
 * @return JSON response with all locations
 */

require_once '../config/database.php';

// Validate HTTP method
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode([
        'status' => 'error',
        'message' => 'Method tidak diizinkan'
    ]);
    exit;
}

try {
    // Query to retrieve all location data including alamat for display
    $query = "
        SELECT 
            id_lokasi,
            nama_lokasi,
            latitude,
            longitude,
            radius_meter,
            alamat,
            keterangan
        FROM lokasi_absensi
        ORDER BY nama_lokasi ASC
    ";
    
    $result = $conn->query($query);
    
    if (!$result) {
        throw new Exception("Query Error: " . $conn->error);
    }
    
    // Build location array
    $lokasi = [];
    while ($row = $result->fetch_assoc()) {
        // Ensure all fields are present for frontend consistency
        $lokasi[] = [
            'id_lokasi' => (int)$row['id_lokasi'],
            'nama_lokasi' => $row['nama_lokasi'],
            'latitude' => (float)$row['latitude'],
            'longitude' => (float)$row['longitude'],
            'radius_meter' => (int)$row['radius_meter'],
            'alamat' => $row['alamat'] ?? '',
            'keterangan' => $row['keterangan'] ?? ''
        ];
    }
    
    // Send success response
    http_response_code(200);
    echo json_encode([
        'status' => 'success',
        'message' => 'Data lokasi berhasil diambil',
        'data' => $lokasi
    ]);
    
} catch (Exception $e) {
    // Log error and return error response
    error_log("Get Lokasi Error: " . $e->getMessage());
    
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'message' => 'Gagal mengambil data lokasi'
    ]);
} finally {
    // Close database connection
    if ($conn) {
        $conn->close();
    }
}
?>
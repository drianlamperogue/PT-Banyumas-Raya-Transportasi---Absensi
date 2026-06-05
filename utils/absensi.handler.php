<?php
/**
 * Absensi Handler Utility - Reusable functions for attendance operations
 * 
 * Clean Code Principles:
 * - Single Responsibility: Each function handles one specific task
 * - DRY: Reusable across absen_masuk.php and absen_keluar.php
 * - Error Handling: Centralized error handling with logging
 * - Consistency: Uniform response and error formats
 * 
 * Scalability:
 * - Easy to add new validation rules
 * - Centralized configuration
 * - Simple to extend for future requirements
 * 
 * @version 1.0.0
 * @date 2026-04-14
 */

class AbsensiHandler {
    /**
     * Configuration constants
     */
    private static $CONFIG = [
        'UPLOADS_DIR' => '../uploads/selfies/',
        'FILE_PERMISSIONS' => 0777,
        'FILE_FORMAT' => 'webp',
        'MAX_FILE_SIZE' => 5 * 1024 * 1024, // 5MB
        'ERROR_LOG_FILE' => '../logs/absensi_errors.log',
    ];

    /**
     * Validate required POST parameters
     * 
     * @param array $required - Array of required field names
     * @param array $post - $_POST data
     * @return array - {isValid: bool, errors: array}
     */
    public static function validateRequiredFields($required, $post) {
        $errors = [];
        
        foreach ($required as $field) {
            $value = $post[$field] ?? '';
            
            if (empty($value)) {
                $errors[] = "Field '{$field}' wajib diisi";
            }
        }
        
        return [
            'isValid' => count($errors) === 0,
            'errors' => $errors,
        ];
    }

    /**
     * Ensure uploads directory exists and is writable
     * 
     * @return array - {success: bool, message: string}
     */
    public static function ensureUploadsDirectory() {
        $dir = self::$CONFIG['UPLOADS_DIR'];
        
        try {
            if (!file_exists($dir)) {
                if (!mkdir($dir, self::$CONFIG['FILE_PERMISSIONS'], true)) {
                    return [
                        'success' => false,
                        'message' => 'Gagal membuat direktori uploads',
                    ];
                }
            }
            
            if (!is_writable($dir)) {
                return [
                    'success' => false,
                    'message' => 'Direktori uploads tidak dapat ditulis',
                ];
            }
            
            return ['success' => true];
            
        } catch (Exception $e) {
            self::logError('ensureUploadsDirectory', $e);
            return [
                'success' => false,
                'message' => 'Error: ' . $e->getMessage(),
            ];
        }
    }

    /**
     * Save uploaded file and return path
     * 
     * @param array $file - $_FILES['foto']
     * @param string $prefix - Filename prefix (e.g., id_karyawan)
     * @param string $suffix - Filename suffix (e.g., 'masuk' or 'keluar')
     * @return array - {success: bool, path: string, message: string}
     */
    public static function saveUploadedFile($file, $prefix, $suffix) {
        try {
            // Validate file exists
            if (!$file || !isset($file['tmp_name']) || !isset($file['error'])) {
                return [
                    'success' => false,
                    'message' => 'File tidak ditemukan',
                ];
            }

            // Check upload error
            if ($file['error'] !== UPLOAD_ERR_OK) {
                return [
                    'success' => false,
                    'message' => 'Error upload: ' . self::getUploadErrorMessage($file['error']),
                ];
            }

            // Ensure directory exists
            $dir_check = self::ensureUploadsDirectory();
            if (!$dir_check['success']) {
                return $dir_check;
            }

            // Build filename
            $filename = $prefix . '_' . date('Ymd_His') . '_' . $suffix . '.' . self::$CONFIG['FILE_FORMAT'];
            $filepath = self::$CONFIG['UPLOADS_DIR'] . $filename;
            $relative_path = 'uploads/selfies/' . $filename;

            // Move file
            if (!move_uploaded_file($file['tmp_name'], $filepath)) {
                return [
                    'success' => false,
                    'message' => 'Gagal menyimpan file foto (permission denied)',
                ];
            }

            return [
                'success' => true,
                'filepath' => $filepath,
                'relative_path' => $relative_path,
                'filename' => $filename,
            ];

        } catch (Exception $e) {
            self::logError('saveUploadedFile', $e);
            return [
                'success' => false,
                'message' => 'Error: ' . $e->getMessage(),
            ];
        }
    }

    /**
     * Get human-readable upload error message
     * 
     * @param int $errorCode - Upload error code
     * @return string - Error message
     */
    private static function getUploadErrorMessage($errorCode) {
        $messages = [
            UPLOAD_ERR_OK => 'Tidak ada error',
            UPLOAD_ERR_INI_SIZE => 'File melebihi upload_max_filesize',
            UPLOAD_ERR_FORM_SIZE => 'File melebihi MAX_FILE_SIZE',
            UPLOAD_ERR_PARTIAL => 'Upload terputus',
            UPLOAD_ERR_NO_FILE => 'File tidak dipilih',
            UPLOAD_ERR_NO_TMP_DIR => 'Direktori temporary tidak ada',
            UPLOAD_ERR_CANT_WRITE => 'Gagal menulis ke disk',
            UPLOAD_ERR_EXTENSION => 'Ekstensi file tidak diizinkan',
        ];
        
        return $messages[$errorCode] ?? 'Upload error tidak dikenal';
    }

    /**
     * Find active attendance record for today
     * 
     * @param mysqli $conn - Database connection
     * @param string $id_karyawan - Employee ID
     * @param bool $must_exist - If true, error when not found
     * @return array - {success: bool, data: array, message: string}
     */
    public static function findActiveAttendance($conn, $id_karyawan, $must_exist = true) {
        try {
            $tanggal = date('Y-m-d');
            $query = "SELECT id_absensi, waktu_masuk, waktu_keluar, shift, koridor, no_bis 
                     FROM absensi 
                     WHERE id_karyawan = ? AND tanggal = ? AND waktu_keluar IS NULL 
                     ORDER BY id_absensi DESC LIMIT 1";
            
            $stmt = $conn->prepare($query);
            if (!$stmt) {
                return [
                    'success' => false,
                    'message' => 'Database error: ' . $conn->error,
                ];
            }

            $stmt->bind_param("ss", $id_karyawan, $tanggal);
            $stmt->execute();
            $result = $stmt->get_result();

            if ($result->num_rows === 0) {
                $message = $must_exist 
                    ? 'Tidak ada shift berjalan atau Anda sudah absen keluar hari ini'
                    : 'Tidak ada shift berjalan';
                    
                return [
                    'success' => false,
                    'message' => $message,
                ];
            }

            $attendance = $result->fetch_assoc();
            $stmt->close();

            return [
                'success' => true,
                'data' => $attendance,
            ];

        } catch (Exception $e) {
            self::logError('findActiveAttendance', $e);
            return [
                'success' => false,
                'message' => 'Error: ' . $e->getMessage(),
            ];
        }
    }

    /**
     * Update attendance exit data
     * 
     * @param mysqli $conn - Database connection
     * @param int $id_absensi - Attendance record ID
     * @param array $data - Data to update
     * @return array - {success: bool, message: string}
     */
    public static function updateAttendanceExit($conn, $id_absensi, $data) {
        try {
            $query = "UPDATE absensi 
                     SET id_lokasi_keluar = ?,
                         waktu_keluar = ?,
                         latitude_keluar = ?,
                         longitude_keluar = ?,
                         foto_keluar = ?
                     WHERE id_absensi = ?";
            
            $stmt = $conn->prepare($query);
            if (!$stmt) {
                return [
                    'success' => false,
                    'message' => 'Database error: ' . $conn->error,
                ];
            }

            $stmt->bind_param("issssi",
                $data['id_lokasi'],
                $data['waktu_keluar'],
                $data['latitude'],
                $data['longitude'],
                $data['foto_path'],
                $id_absensi
            );

            if (!$stmt->execute()) {
                return [
                    'success' => false,
                    'message' => 'Gagal update data: ' . $stmt->error,
                ];
            }

            $stmt->close();
            
            return [
                'success' => true,
                'message' => 'Data updated successfully',
            ];

        } catch (Exception $e) {
            self::logError('updateAttendanceExit', $e);
            return [
                'success' => false,
                'message' => 'Error: ' . $e->getMessage(),
            ];
        }
    }

    /**
     * Log errors to file for debugging
     * 
     * @param string $context - Where error occurred
     * @param Exception $exception - Exception object
     * @return void
     */
    public static function logError($context, $exception) {
        $message = sprintf(
            "[%s] %s - %s (Line: %d)\n",
            date('Y-m-d H:i:s'),
            $context,
            $exception->getMessage(),
            $exception->getLine()
        );

        $log_file = self::$CONFIG['ERROR_LOG_FILE'];
        $log_dir = dirname($log_file);

        if (!file_exists($log_dir)) {
            mkdir($log_dir, 0777, true);
        }

        error_log($message, 3, $log_file);
    }

    /**
     * Build standard response
     * 
     * @param bool $success - Operation success status
     * @param string $message - Response message
     * @param array $data - Additional data
     * @param int $httpCode - HTTP response code
     * @return void (outputs JSON and exits)
     */
    public static function respond($success, $message, $data = [], $httpCode = 200) {
        if ($success) {
            $httpCode = 200;
            $status = 'success';
        } else {
            $httpCode = $httpCode < 200 ? 400 : $httpCode;
            $status = 'error';
        }

        http_response_code($httpCode);
        
        echo json_encode([
            'status' => $status,
            'message' => $message,
            'data' => $data,
            'timestamp' => date('c'),
        ]);

        exit;
    }

    /**
     * Get configuration value
     * 
     * @param string $key - Config key
     * @return mixed - Config value or null
     */
    public static function getConfig($key) {
        return self::$CONFIG[$key] ?? null;
    }
}
?>
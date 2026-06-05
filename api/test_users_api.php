<?php
/**
 * Comprehensive Test Script for User Management API
 * 
 * Tests all CRUD operations and edge cases.
 * Run from command line: php test_users_api.php
 * Or access via browser: http://localhost/absensi/api/test_users_api.php
 */

// Set CLI mode
$isCli = php_sapi_name() === 'cli';

// ============================================================================
// 1. CONFIGURATION
// ============================================================================
$baseUrl = 'http://localhost/absensi/api';
$adminToken = base64_encode(json_encode([
    'id_karyawan' => 'admin',
    'nama_karyawan' => 'Administrator',
    'role' => 'admin'
]));

$testResults = [];
$testCount = 0;
$passCount = 0;
$failCount = 0;

// ============================================================================
// 2. HELPER FUNCTIONS
// ============================================================================

function sendRequest($url, $method = 'GET', $data = null, $token = null) {
    $ch = curl_init();
    
    $headers = [
        'Content-Type: application/json',
        'Accept: application/json'
    ];
    
    if ($token) {
        $headers[] = 'X-Auth-User: ' . $token;
    }
    
    curl_setopt($ch, CURLOPT_URL, $url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);
    curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
    curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, false);
    
    if ($data && in_array($method, ['POST', 'PUT'])) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
    }
    
    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $error = curl_error($ch);
    
    curl_close($ch);
    
    if ($error) {
        return [
            'http_code' => 0,
            'body' => null,
            'error' => $error
        ];
    }
    
    return [
        'http_code' => $httpCode,
        'body' => json_decode($response, true),
        'error' => null
    ];
}

function runTest($testName, $callback) {
    global $testResults, $testCount, $passCount, $failCount;
    
    $testCount++;
    echo "\n" . str_repeat('-', 70) . "\n";
    echo "Test {$testCount}: {$testName}\n";
    echo str_repeat('-', 70) . "\n";
    
    try {
        $result = $callback();
        
        if ($result['success']) {
            echo "✓ PASS: {$result['message']}\n";
            $passCount++;
        } else {
            echo "✗ FAIL: {$result['message']}\n";
            $failCount++;
        }
        
        $testResults[] = [
            'test' => $testName,
            'success' => $result['success'],
            'message' => $result['message']
        ];
        
    } catch (Exception $e) {
        echo "✗ ERROR: " . $e->getMessage() . "\n";
        $failCount++;
        $testResults[] = [
            'test' => $testName,
            'success' => false,
            'message' => $e->getMessage()
        ];
    }
}

// ============================================================================
// 3. TEST SUITE
// ============================================================================

echo "\n" . str_repeat('=', 70) . "\n";
echo "USER MANAGEMENT API - COMPREHENSIVE TEST SUITE\n";
echo str_repeat('=', 70);

// TEST 1: List users without authentication (should fail)
runTest('List users without auth (should return 401)', function() use ($baseUrl) {
    $response = sendRequest($baseUrl . '/users.php', 'GET');
    
    if ($response['http_code'] === 401 && $response['body']['status'] === 'error') {
        return ['success' => true, 'message' => 'Correctly denied access without auth'];
    }
    
    return [
        'success' => false,
        'message' => "Expected 401, got {$response['http_code']}. Response: " . json_encode($response['body'])
    ];
});

// TEST 2: List users with non-admin auth (should fail)
runTest('List users with non-admin auth (should return 403)', function() use ($baseUrl) {
    $nonAdminToken = base64_encode(json_encode([
        'id_karyawan' => 'K001',
        'role' => 'karyawan'
    ]));
    
    $response = sendRequest($baseUrl . '/users.php', 'GET', null, $nonAdminToken);
    
    if ($response['http_code'] === 403 && $response['body']['status'] === 'error') {
        return ['success' => true, 'message' => 'Correctly denied access for non-admin'];
    }
    
    return [
        'success' => false,
        'message' => "Expected 403, got {$response['http_code']}. Response: " . json_encode($response['body'])
    ];
});

// TEST 3: List all users with admin auth (should succeed)
runTest('List all users with admin auth (should return 200)', function() use ($baseUrl, $adminToken) {
    $response = sendRequest($baseUrl . '/users.php', 'GET', null, $adminToken);
    
    if ($response['http_code'] === 200 && $response['body']['status'] === 'success') {
        $data = $response['body']['data'];
        return [
            'success' => true,
            'message' => "Successfully retrieved " . count($data['users']) . " users"
        ];
    }
    
    return [
        'success' => false,
        'message' => "Expected 200, got {$response['http_code']}. Response: " . json_encode($response['body'])
    ];
});

// TEST 4: Create new user (should succeed)
runTest('Create new user (should return 201)', function() use ($baseUrl, $adminToken) {
    $userData = [
        'id_karyawan' => 'TEST001',
        'nama_karyawan' => 'Test User One',
        'password' => 'testpass123',
        'departemen' => 'Supir',
        'status_aktif' => 1
    ];
    
    $response = sendRequest($baseUrl . '/users.php', 'POST', $userData, $adminToken);
    
    if ($response['http_code'] === 201 && $response['body']['status'] === 'success') {
        return ['success' => true, 'message' => 'User created successfully'];
    }
    
    return [
        'success' => false,
        'message' => "Expected 201, got {$response['http_code']}. Response: " . json_encode($response['body'])
    ];
});

// TEST 5: Create duplicate user (should fail)
runTest('Create duplicate user (should return 409)', function() use ($baseUrl, $adminToken) {
    $userData = [
        'id_karyawan' => 'TEST001',
        'nama_karyawan' => 'Test User One Duplicate',
        'password' => 'testpass123',
        'departemen' => 'Supir'
    ];
    
    $response = sendRequest($baseUrl . '/users.php', 'POST', $userData, $adminToken);
    
    if ($response['http_code'] === 409 && $response['body']['status'] === 'error') {
        return ['success' => true, 'message' => 'Correctly rejected duplicate user'];
    }
    
    return [
        'success' => false,
        'message' => "Expected 409, got {$response['http_code']}. Response: " . json_encode($response['body'])
    ];
});

// TEST 6: Create user with missing fields (should fail)
runTest('Create user with missing required fields (should return 400)', function() use ($baseUrl, $adminToken) {
    $userData = [
        'id_karyawan' => 'TEST002',
        'nama_karyawan' => 'Incomplete User'
        // Missing password
    ];
    
    $response = sendRequest($baseUrl . '/users.php', 'POST', $userData, $adminToken);
    
    if ($response['http_code'] === 400 && $response['body']['status'] === 'error') {
        return ['success' => true, 'message' => 'Correctly rejected incomplete user'];
    }
    
    return [
        'success' => false,
        'message' => "Expected 400, got {$response['http_code']}. Response: " . json_encode($response['body'])
    ];
});

// TEST 7: Get single user (should succeed)
runTest('Get single user by ID (should return 200)', function() use ($baseUrl, $adminToken) {
    $response = sendRequest($baseUrl . '/users.php?id=TEST001', 'GET', null, $adminToken);
    
    if ($response['http_code'] === 200 && $response['body']['status'] === 'success') {
        $user = $response['body']['data'];
        if ($user['id_karyawan'] === 'TEST001') {
            return ['success' => true, 'message' => 'Successfully retrieved user TEST001'];
        }
    }
    
    return [
        'success' => false,
        'message' => "Expected 200, got {$response['http_code']}. Response: " . json_encode($response['body'])
    ];
});

// TEST 8: Get non-existent user (should fail)
runTest('Get non-existent user (should return 404)', function() use ($baseUrl, $adminToken) {
    $response = sendRequest($baseUrl . '/users.php?id=NONEXISTENT', 'GET', null, $adminToken);
    
    if ($response['http_code'] === 404 && $response['body']['status'] === 'error') {
        return ['success' => true, 'message' => 'Correctly returned 404 for non-existent user'];
    }
    
    return [
        'success' => false,
        'message' => "Expected 404, got {$response['http_code']}. Response: " . json_encode($response['body'])
    ];
});

// TEST 9: Update user (should succeed)
runTest('Update user data (should return 200)', function() use ($baseUrl, $adminToken) {
    $updateData = [
        'id_karyawan' => 'TEST001',
        'nama_karyawan' => 'Test User One Updated',
        'departemen' => 'Kenek'
    ];
    
    $response = sendRequest($baseUrl . '/users.php', 'PUT', $updateData, $adminToken);
    
    if ($response['http_code'] === 200 && $response['body']['status'] === 'success') {
        $user = $response['body']['data'];
        if ($user['nama_karyawan'] === 'Test User One Updated' && $user['departemen'] === 'Kenek') {
            return ['success' => true, 'message' => 'User updated successfully'];
        }
    }
    
    return [
        'success' => false,
        'message' => "Expected 200, got {$response['http_code']}. Response: " . json_encode($response['body'])
    ];
});

// TEST 10: Update non-existent user (should fail)
runTest('Update non-existent user (should return 404)', function() use ($baseUrl, $adminToken) {
    $updateData = [
        'id_karyawan' => 'NONEXISTENT',
        'nama_karyawan' => 'Ghost User'
    ];
    
    $response = sendRequest($baseUrl . '/users.php', 'PUT', $updateData, $adminToken);
    
    if ($response['http_code'] === 404 && $response['body']['status'] === 'error') {
        return ['success' => true, 'message' => 'Correctly returned 404 for non-existent user'];
    }
    
    return [
        'success' => false,
        'message' => "Expected 404, got {$response['http_code']}. Response: " . json_encode($response['body'])
    ];
});

// TEST 11: List users with search filter
runTest('List users with search filter (should return filtered results)', function() use ($baseUrl, $adminToken) {
    $response = sendRequest($baseUrl . '/users.php?search=Test', 'GET', null, $adminToken);
    
    if ($response['http_code'] === 200 && $response['body']['status'] === 'success') {
        $users = $response['body']['data']['users'];
        if (count($users) > 0) {
            return [
                'success' => true,
                'message' => "Search returned " . count($users) . " results"
            ];
        }
    }
    
    return [
        'success' => false,
        'message' => "Search filter failed. Response: " . json_encode($response['body'])
    ];
});

// TEST 12: List users with pagination
runTest('List users with pagination (should respect limit)', function() use ($baseUrl, $adminToken) {
    $response = sendRequest($baseUrl . '/users.php?limit=2&page=1', 'GET', null, $adminToken);
    
    if ($response['http_code'] === 200 && $response['body']['status'] === 'success') {
        $users = $response['body']['data']['users'];
        $pagination = $response['body']['data']['pagination'];
        
        if (count($users) <= 2 && $pagination['limit'] === 2) {
            return [
                'success' => true,
                'message' => "Pagination working correctly ({$pagination['total']} total users)"
            ];
        }
    }
    
    return [
        'success' => false,
        'message' => "Pagination failed. Response: " . json_encode($response['body'])
    ];
});

// TEST 13: Create second test user for deletion
runTest('Create second test user for deletion test', function() use ($baseUrl, $adminToken) {
    $userData = [
        'id_karyawan' => 'TEST002',
        'nama_karyawan' => 'Test User Two',
        'password' => 'testpass456',
        'departemen' => 'Supir'
    ];
    
    $response = sendRequest($baseUrl . '/users.php', 'POST', $userData, $adminToken);
    
    if ($response['http_code'] === 201 && $response['body']['status'] === 'success') {
        return ['success' => true, 'message' => 'Second test user created successfully'];
    }
    
    return [
        'success' => false,
        'message' => "Expected 201, got {$response['http_code']}. Response: " . json_encode($response['body'])
    ];
});

// TEST 14: Delete user (should succeed)
runTest('Delete user (should return 200)', function() use ($baseUrl, $adminToken) {
    $response = sendRequest($baseUrl . '/users.php?id=TEST002', 'DELETE', null, $adminToken);
    
    if ($response['http_code'] === 200 && $response['body']['status'] === 'success') {
        return ['success' => true, 'message' => 'User deleted successfully'];
    }
    
    return [
        'success' => false,
        'message' => "Expected 200, got {$response['http_code']}. Response: " . json_encode($response['body'])
    ];
});

// TEST 15: Delete non-existent user (should fail)
runTest('Delete non-existent user (should return 404)', function() use ($baseUrl, $adminToken) {
    $response = sendRequest($baseUrl . '/users.php?id=NONEXISTENT', 'DELETE', null, $adminToken);
    
    if ($response['http_code'] === 404 && $response['body']['status'] === 'error') {
        return ['success' => true, 'message' => 'Correctly returned 404 for non-existent user'];
    }
    
    return [
        'success' => false,
        'message' => "Expected 404, got {$response['http_code']}. Response: " . json_encode($response['body'])
    ];
});

// TEST 16: Try to delete admin user (should fail)
runTest('Delete admin user (should return 403)', function() use ($baseUrl, $adminToken) {
    $response = sendRequest($baseUrl . '/users.php?id=admin', 'DELETE', null, $adminToken);
    
    if ($response['http_code'] === 403 && $response['body']['status'] === 'error') {
        return ['success' => true, 'message' => 'Correctly protected admin user from deletion'];
    }
    
    return [
        'success' => false,
        'message' => "Expected 403, got {$response['http_code']}. Response: " . json_encode($response['body'])
    ];
});

// TEST 17: Update user password
runTest('Update user password (should return 200)', function() use ($baseUrl, $adminToken) {
    $updateData = [
        'id_karyawan' => 'TEST001',
        'password' => 'newpassword123'
    ];
    
    $response = sendRequest($baseUrl . '/users.php', 'PUT', $updateData, $adminToken);
    
    if ($response['http_code'] === 200 && $response['body']['status'] === 'success') {
        return ['success' => true, 'message' => 'Password updated successfully'];
    }
    
    return [
        'success' => false,
        'message' => "Expected 200, got {$response['http_code']}. Response: " . json_encode($response['body'])
    ];
});

// TEST 18: Update user status to inactive
runTest('Update user status to inactive (should return 200)', function() use ($baseUrl, $adminToken) {
    $updateData = [
        'id_karyawan' => 'TEST001',
        'status_aktif' => 0
    ];
    
    $response = sendRequest($baseUrl . '/users.php', 'PUT', $updateData, $adminToken);
    
    if ($response['http_code'] === 200 && $response['body']['status'] === 'success') {
        $user = $response['body']['data'];
        if ($user['status_aktif'] === 0) {
            return ['success' => true, 'message' => 'User status updated to inactive'];
        }
    }
    
    return [
        'success' => false,
        'message' => "Expected 200, got {$response['http_code']}. Response: " . json_encode($response['body'])
    ];
});

// TEST 19: List users with status filter
runTest('List users filtered by inactive status', function() use ($baseUrl, $adminToken) {
    $response = sendRequest($baseUrl . '/users.php?status_aktif=0', 'GET', null, $adminToken);
    
    if ($response['http_code'] === 200 && $response['body']['status'] === 'success') {
        $users = $response['body']['data']['users'];
        return [
            'success' => true,
            'message' => "Found " . count($users) . " inactive users"
        ];
    }
    
    return [
        'success' => false,
        'message' => "Status filter failed. Response: " . json_encode($response['body'])
    ];
});

// TEST 20: Clean up - Delete test user
runTest('Clean up: Delete test user TEST001', function() use ($baseUrl, $adminToken) {
    $response = sendRequest($baseUrl . '/users.php?id=TEST001', 'DELETE', null, $adminToken);
    
    if ($response['http_code'] === 200 && $response['body']['status'] === 'success') {
        return ['success' => true, 'message' => 'Test user cleaned up successfully'];
    }
    
    return [
        'success' => false,
        'message' => "Expected 200, got {$response['http_code']}. Response: " . json_encode($response['body'])
    ];
});

// TEST 21: Test invalid HTTP method
runTest('Test invalid HTTP method (DELETE without ID should return 400)', function() use ($baseUrl, $adminToken) {
    $response = sendRequest($baseUrl . '/users.php', 'DELETE', null, $adminToken);
    
    if ($response['http_code'] === 400 && $response['body']['status'] === 'error') {
        return ['success' => true, 'message' => 'Correctly rejected DELETE without ID'];
    }
    
    return [
        'success' => false,
        'message' => "Expected 400, got {$response['http_code']}. Response: " . json_encode($response['body'])
    ];
});

// ============================================================================
// 4. TEST SUMMARY
// ============================================================================

echo "\n\n" . str_repeat('=', 70) . "\n";
echo "TEST SUMMARY\n";
echo str_repeat('=', 70) . "\n";
echo "Total Tests:  {$testCount}\n";
echo "Passed:       {$passCount} ✓\n";
echo "Failed:       {$failCount} ✗\n";
echo str_repeat('=', 70) . "\n";

if ($failCount === 0) {
    echo "\n🎉 ALL TESTS PASSED! API is working correctly.\n\n";
} else {
    echo "\n⚠️  SOME TESTS FAILED. Please review the errors above.\n\n";
}

// Detailed results table
echo "\nDETAILED RESULTS:\n";
echo str_repeat('-', 70) . "\n";
printf("%-3s | %-50s | %s\n", "#", "Test", "Status");
echo str_repeat('-', 70) . "\n";

foreach ($testResults as $index => $result) {
    $status = $result['success'] ? '✓ PASS' : '✗ FAIL';
    printf("%-3d | %-50s | %s\n", $index + 1, substr($result['test'], 0, 50), $status);
}

echo str_repeat('-', 70) . "\n\n";

// Exit with error code if tests failed
if ($isCli && $failCount > 0) {
    exit(1);
}

?>

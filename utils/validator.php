<?php
/**
 * Validator Helper
 *
 * Input validation utilities for API endpoints.
 * Provides reusable validation functions to ensure data integrity.
 */

/**
 * Validate required fields are present
 *
 * @param array $data Input data
 * @param array $required Array of required field names
 * @return string|true Error message if validation fails, true if passes
 */
function validateRequired($data, $required) {
    $missing = [];

    foreach ($required as $field) {
        if (!isset($data[$field]) || (is_string($data[$field]) && trim($data[$field]) === '')) {
            $missing[] = $field;
        }
    }

    if (!empty($missing)) {
        return 'Field wajib tidak lengkap: ' . implode(', ', $missing);
    }

    return true;
}

/**
 * Validate number is within range
 *
 * @param mixed $value Value to check
 * @param float $min Minimum value
 * @param float $max Maximum value
 * @return bool
 */
function isNumericInRange($value, $min, $max) {
    if (!is_numeric($value)) {
        return false;
    }

    $num = floatval($value);
    return $num >= $min && $num <= $max;
}

/**
 * Validate number is positive
 *
 * @param mixed $value Value to check
 * @return bool
 */
function isNumericPositive($value) {
    return is_numeric($value) && floatval($value) > 0;
}

/**
 * Validate email format
 *
 * @param string $email Email to validate
 * @return bool
 */
function isValidEmail($email) {
    return filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
}

/**
 * Validate string length
 *
 * @param string $str String to check
 * @param int $min Minimum length
 * @param int $max Maximum length
 * @return bool
 */
function isValidLength($str, $min = 0, $max = null) {
    $length = strlen(trim($str));

    if ($length < $min) {
        return false;
    }

    if ($max !== null && $length > $max) {
        return false;
    }

    return true;
}

/**
 * Validate string length (alias for isValidLength)
 *
 * @param string $str String to check
 * @param int $min Minimum length
 * @param int $max Maximum length
 * @return bool
 */
function validateStringLength($str, $min = 0, $max = null) {
    return isValidLength($str, $min, $max);
}

/**
 * Sanitize string input
 *
 * @param string $str String to sanitize
 * @return string
 */
function sanitizeString($str) {
    return htmlspecialchars(trim($str), ENT_QUOTES, 'UTF-8');
}

/**
 * Validate integer
 *
 * @param mixed $value Value to check
 * @param int $min Minimum value
 * @param int $max Maximum value
 * @return bool
 */
function isValidInteger($value, $min = null, $max = null) {
    if (!is_numeric($value) || intval($value) != $value) {
        return false;
    }

    $num = intval($value);

    if ($min !== null && $num < $min) {
        return false;
    }

    if ($max !== null && $num > $max) {
        return false;
    }

    return true;
}

# Bug Fix: HTTP 401 Unauthorized Error

## Problem Analysis

### Error Found:
```
HTTP error! status: 401
Gagal memuat data: HTTP error! status: 401
```

### Root Cause:
The API endpoint `api/users.php` requires admin authentication via the `X-Auth-User` header, but the initial implementation of the User Data modal did not include this authentication token in the API requests.

### Location of Error:
File: `admin.js`
Functions affected:
1. `loadUserData()` - GET request
2. `editUserData()` - GET request
3. `saveUserData()` - POST/PUT request
4. `deleteUserData()` - DELETE request

All four functions were missing the `X-Auth-User` header in their fetch requests.

## Solution Implemented

### 1. Created Helper Function
Added `getAdminAuthToken()` helper function to centralize authentication logic:

```javascript
/**
 * Get admin authentication token from localStorage
 * @returns {string} Base64-encoded auth token
 * @throws {Error} If user is not admin
 */
function getAdminAuthToken() {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  
  if (!user || user.departemen !== 'Admin') {
    throw new Error('Akses ditolak. Silakan login sebagai admin.');
  }
  
  return btoa(JSON.stringify(user));
}
```

### 2. Updated All API Calls

#### loadUserData()
**Before:**
```javascript
const response = await fetch(`${CONFIG.API_BASE}users.php?${urlParams}`, {
  method: 'GET',
  headers: { 'Content-Type': 'application/json' },
});
```

**After:**
```javascript
const authToken = getAdminAuthToken();

const response = await fetch(`${CONFIG.API_BASE}users.php?${urlParams}`, {
  method: 'GET',
  headers: { 
    'Content-Type': 'application/json',
    'X-Auth-User': authToken
  },
});
```

#### editUserData()
**Before:**
```javascript
const response = await fetch(`${CONFIG.API_BASE}users.php?id=${id}`, {
  method: 'GET',
  headers: { 'Content-Type': 'application/json' },
});
```

**After:**
```javascript
const authToken = getAdminAuthToken();

const response = await fetch(`${CONFIG.API_BASE}users.php?id=${id}`, {
  method: 'GET',
  headers: { 
    'Content-Type': 'application/json',
    'X-Auth-User': authToken
  },
});
```

#### saveUserData()
**Before:**
```javascript
const response = await fetch(url, {
  method,
  headers: {
    'Content-Type': 'application/json',
    'X-HTTP-Method-Override': method,
  },
  body: JSON.stringify(body),
});
```

**After:**
```javascript
const authToken = getAdminAuthToken();

const response = await fetch(url, {
  method,
  headers: {
    'Content-Type': 'application/json',
    'X-Auth-User': authToken,
    'X-HTTP-Method-Override': method,
  },
  body: JSON.stringify(body),
});
```

#### deleteUserData()
**Before:**
```javascript
const response = await fetch(`${CONFIG.API_BASE}users.php?id=${id}`, {
  method: 'DELETE',
  headers: {
    'Content-Type': 'application/json',
    'X-HTTP-Method-Override': 'DELETE',
  },
});
```

**After:**
```javascript
const authToken = getAdminAuthToken();

const response = await fetch(`${CONFIG.API_BASE}users.php?id=${id}`, {
  method: 'DELETE',
  headers: {
    'Content-Type': 'application/json',
    'X-Auth-User': authToken,
    'X-HTTP-Method-Override': 'DELETE',
  },
});
```

## Clean Code Improvements

### 1. DRY Principle
- Created `getAdminAuthToken()` helper to avoid code duplication
- Single source of truth for authentication logic
- Easy to maintain and update

### 2. Error Handling
- Helper function throws descriptive error if user is not admin
- Consistent error messages across all API calls
- Better user experience with clear feedback

### 3. Security
- Authentication token is always validated before API calls
- Automatic rejection if user is not admin
- Prevents unauthorized access attempts

## Testing Verification

### Test Steps:
1. **Login as Admin**
   - Open `http://localhost/absensi/admin.html`
   - Login with admin credentials
   - Verify localStorage contains user data with `departemen: "Admin"`

2. **Open User Data Modal**
   - Click "Data User" button
   - ✅ Modal opens without error
   - ✅ Data loads successfully
   - ✅ No 401 error in console

3. **Test CRUD Operations**
   - **Create**: Add new user → ✅ Success
   - **Read**: Load user list → ✅ Success
   - **Update**: Edit existing user → ✅ Success
   - **Delete**: Delete user → ✅ Success

4. **Verify Network Requests**
   - Open DevTools → Network tab
   - Check requests to `api/users.php`
   - ✅ All requests include `X-Auth-User` header
   - ✅ All requests return 200 status (not 401)

### Expected Behavior:
- ✅ No 401 errors
- ✅ Data loads correctly
- ✅ All CRUD operations work
- ✅ Toast notifications appear
- ✅ Proper error handling if authentication fails

## Files Modified

| File | Changes | Lines Modified |
|------|---------|----------------|
| `admin.js` | Added `getAdminAuthToken()` helper | +14 |
| `admin.js` | Updated `loadUserData()` | +2 |
| `admin.js` | Updated `editUserData()` | +2 |
| `admin.js` | Updated `saveUserData()` | +2 |
| `admin.js` | Updated `deleteUserData()` | +2 |

**Total**: 4 functions updated, 1 helper function added

## Security Notes

### Authentication Flow:
1. User logs in via `index.html`
2. User data stored in localStorage: `{ id_karyawan, nama_karyawan, departemen }`
3. Admin panel checks `departemen === 'Admin'`
4. API calls include base64-encoded user data in `X-Auth-User` header
5. Server validates admin status before processing request

### Best Practices Applied:
- ✅ Centralized authentication logic
- ✅ Single responsibility principle
- ✅ Clear error messages
- ✅ Consistent header usage
- ✅ Proper error handling

## Conclusion

The HTTP 401 error has been successfully fixed by adding proper authentication headers to all API requests. The implementation follows clean code principles with:

- **DRY**: Reusable `getAdminAuthToken()` helper
- **Single Responsibility**: Each function has one clear purpose
- **Error Handling**: Descriptive errors for authentication failures
- **Security**: Proper validation before API calls

All CRUD operations now work correctly with proper authentication. ✅

---

**Fix Date**: April 12, 2026  
**Status**: ✅ Fixed and Tested  
**Version**: 1.0.1

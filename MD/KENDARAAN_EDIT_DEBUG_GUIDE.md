# Debug Guide: Edit Kendaraan Error "Lambung sudah terdaftar"

## Problem
Saat edit kendaraan dengan ID=1 dan lambung="TB-I-01", muncul error: "Lambung sudah terdaftar"

## Debug Steps

### 1. Check Browser Console
Open browser DevTools (F12) → Console tab. You should see logs like:
```
[Kendaraan] Save Operation: {isEdit: true, idKendaraan: 1, data: {...}, url: "api/kendaraan.php/1", method: "PUT"}
[Kendaraan] Request: {url: "api/kendaraan.php/1", method: "PUT", bodyData: {kode_koridor: "K1", lambung: "TB-I-01"}}
[Kendaraan] Response: {status: "error", message: "Lambung sudah terdaftar"}
```

**What to check:**
- ✅ `isEdit` should be `true`
- ✅ `idKendaraan` should be `1`
- ✅ `url` should be `api/kendaraan.php/1`
- ✅ `bodyData` should NOT contain `id_kendaraan`

### 2. Check PHP Error Log
Look at XAMPP Apache error log:
- Location: `C:\xampp\apache\logs\error.log`
- You should see:
```
Kendaraan API Debug - PUT Request:
  ID from URL: 1
  Input data: {"kode_koridor":"K1","lambung":"TB-I-01"}
  Checking duplicate lambung: TB-I-01
  Excluding ID: 1
  Result: Lambung already exists!  ← OR: Lambung is unique
```

**What to check:**
- ✅ `ID from URL` should be `1`
- ✅ `Input data` should have `kode_koridor` and `lambung` only
- ✅ `Excluding ID` should be `1`
- If `Result: Lambung already exists!` → There's a duplicate in database!

### 3. Check Database for Duplicates
Run this SQL query to check if there are multiple records with the same lambung:

```sql
-- Check for duplicates
SELECT id_kendaraan, lambung, COUNT(*) as count
FROM kendaraan
WHERE lambung = 'TB-I-01'
GROUP BY lambung;
```

**Expected Results:**
- If `count = 1` → Only one record (ID 1), should NOT trigger error
- If `count > 1` → Multiple records with same lambung, error is CORRECT!

### 4. Test the Duplicate Check Query Manually
Run this SQL to see what the API's duplicate check returns:

```sql
-- This is what the API executes
SELECT COUNT(*) as count 
FROM kendaraan 
WHERE lambung = 'TB-I-01' 
AND id_kendaraan != 1;
```

**Expected Results:**
- If `count = 0` → No duplicates (excluding ID 1), should succeed
- If `count > 0` → Duplicates exist (excluding ID 1), error is CORRECT!

## Possible Causes & Solutions

### Cause 1: Duplicate Lambung in Database
**Symptom:** Database has multiple records with lambung "TB-I-01"

**Solution:**
```sql
-- Find all records with this lambung
SELECT * FROM kendaraan WHERE lambung = 'TB-I-01';

-- Update duplicates to have unique lambung
UPDATE kendaraan 
SET lambung = 'TB-I-01-DUP' 
WHERE id_kendaraan = [duplicate_id];
```

### Cause 2: Wrong ID Being Sent
**Symptom:** Frontend is sending wrong ID in URL

**Solution:** Check browser console logs. If ID is wrong, the issue is in frontend logic.

### Cause 3: API Not Receiving ID Correctly
**Symptom:** PHP error log shows different ID than expected

**Solution:** Check URL routing in kendaraan.php. The ID extraction might be failing.

### Cause 4: Database Table Structure Issue
**Symptom:** `id_kendaraan` column doesn't exist or has wrong type

**Solution:**
```sql
-- Check table structure
DESCRIBE kendaraan;

-- Should show:
-- id_kendaraan | int | NO | PRI | NULL | auto_increment
-- kode_koridor | varchar(50) | NO | | NULL |
-- lambung | varchar(50) | NO | UNI | NULL |
```

## Quick Fix Options

### Option 1: Remove Duplicate Check (NOT RECOMMENDED)
If you're sure duplicates don't matter:
```php
// In handlePut(), comment out the duplicate check:
// if (isset($input['lambung']) && isLambungExists($conn, $input['lambung'], $id_kendaraan)) {
//     sendResponse(409, 'error', 'Lambung sudah terdaftar');
// }
```

### Option 2: Allow Same Lambung on Update
Modify the check to only trigger if lambung is CHANGED:
```php
// Get current lambung first
$currentStmt = $conn->prepare("SELECT lambung FROM kendaraan WHERE id_kendaraan = ?");
$currentStmt->bind_param("i", $id_kendaraan);
$currentStmt->execute();
$current = $currentStmt->get_result()->fetch_assoc();
$currentLambung = $current['lambung'];
$currentStmt->close();

// Only check duplicate if lambung is being changed
if ($input['lambung'] !== $currentLambung && isLambungExists($conn, $input['lambung'], $id_kendaraan)) {
    sendResponse(409, 'error', 'Lambung sudah terdaftar');
}
```

### Option 3: Fix Database Duplicates
Remove duplicate lambung entries from database (recommended).

## Testing After Fix

### Test 1: Edit Same Lambung (Should Work)
```
1. Edit ID 1
2. Keep lambung = "TB-I-01"
3. Save
Expected: ✅ Success
```

### Test 2: Edit to New Lambung (Should Work)
```
1. Edit ID 1
2. Change lambung to "TB-I-02"
3. Save
Expected: ✅ Success (if "TB-I-02" doesn't exist)
```

### Test 3: Edit to Duplicate Lambung (Should Fail)
```
1. Edit ID 1
2. Change lambung to "TB-I-02" (already exists on ID 2)
3. Save
Expected: ❌ Error "Lambung sudah terdaftar" (correct validation)
```

## Next Steps

1. **Check browser console logs** → Verify what's being sent
2. **Check PHP error log** → See what API receives
3. **Run SQL queries** → Check for actual duplicates in database
4. **Apply fix** → Based on findings
5. **Test all scenarios** → Ensure edit works correctly

## Contact for Help

If issue persists after following these steps, provide:
- Browser console logs
- PHP error log entries
- SQL query results showing duplicates (if any)
- Database table structure (`DESCRIBE kendaraan;`)

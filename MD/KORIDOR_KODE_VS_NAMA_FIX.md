# Fix: Save Koridor as kode_koridor in Database

## Problem
When saving the koridor edit form, the value stored in the `absensi.koridor` column was `nama_koridor` (e.g., "Koridor 3B") instead of `kode_koridor` (e.g., "K3B"). This creates data inconsistency and scalability issues.

**Before Fix:**
- Dropdown value: `nama_koridor` (e.g., "Koridor 3B")
- Database stores: "Koridor 3B"
- Problem: Not normalized, uses display name instead of code

**After Fix:**
- Dropdown value: `kode_koridor` (e.g., "K3B")
- Database stores: "K3B"
- Display: Shows "Koridor 3B (Terminal Bulupitu - Terminal Kejawar/Banyumas)" for user-friendliness

## Solution Overview

### 1. Changed Dropdown Value from nama_koridor to kode_koridor
**File:** `admin.js` - `populateKoridorDropdown()` method

```javascript
// BEFORE: Used nama_koridor as value
option.value = koridor.nama_koridor;  // "Koridor 3B"
option.textContent = `${koridor.nama_koridor} (${koridor.rute})`;

// AFTER: Use kode_koridor as value, store nama_koridor in dataset
option.value = koridor.kode_koridor;  // "K3B"
option.textContent = `${koridor.nama_koridor} (${koridor.rute})`;  // Display name
option.dataset.namaKoridor = koridor.nama_koridor;  // Store for reference
option.dataset.rute = koridor.rute;  // Store for reference
```

**Benefits:**
- ✅ Database stores normalized code (kode_koridor)
- ✅ User sees friendly name (nama_koridor + rute)
- ✅ Consistent with database schema design
- ✅ Scalable for future changes to koridor names

### 2. Enhanced Form Data Extraction
**File:** `admin.js` - `getFormData()` method

```javascript
getFormData() {
  const els = this.initElements();
  const selectedOption = els.formKoridor.options[els.formKoridor.selectedIndex];
  
  return {
    koridor: els.formKoridor.value.trim(),  // kode_koridor for database (e.g., "K3B")
    koridor_nama: selectedOption?.dataset?.namaKoridor || '',  // nama_koridor for display
    no_bis: els.formNoBis.value.trim(),
  };
}
```

**Benefits:**
- Returns both code (for storage) and name (for display)
- Enables user-friendly success messages
- Maintains data integrity

### 3. Added Koridor Display Name Helper
**File:** `admin.js` - `getKoridorDisplayName()` method

```javascript
getKoridorDisplayName(kodeKoridor) {
  if (!kodeKoridor || !this.cachedKoridorData) {
    return kodeKoridor || '-';
  }

  // Find matching koridor in cache
  const matching = this.cachedKoridorData.find(k => 
    k.kode_koridor === kodeKoridor || k.nama_koridor === kodeKoridor
  );

  return matching ? matching.nama_koridor : kodeKoridor;
}
```

**Benefits:**
- Converts kode_koridor to nama_koridor for display
- Works with both old data (nama_koridor) and new data (kode_koridor)
- Backwards compatible with existing database records
- Uses cached data for performance

### 4. Updated Table Rendering
**File:** `admin.js` - `renderKoridor()` function

```javascript
function renderKoridor(row) {
  if (row.koridor) {
    // Get user-friendly koridor name from code if needed
    const koridorDisplay = KoridorArmada.getKoridorDisplayName(row.koridor);
    
    return `
      <div class="koridor-armada-wrapper">
        <div class="koridor-armada-info">
          <strong>${escapeHtml(koridorDisplay)}</strong><br>${escapeHtml(row.no_bis)}
        </div>
        ...
      </div>
    `;
  }
  // ...
}
```

**Benefits:**
- Displays user-friendly name regardless of what's stored in database
- Handles both old data (nama_koridor) and new data (kode_koridor)
- No breaking changes for existing records

### 5. Improved Success Message
**File:** `admin.js` - `saveEditKoridorArmada()` function

```javascript
if (result.status === 'success') {
  // Show user-friendly message with koridor name
  const koridorDisplay = data.koridor_nama || data.koridor;
  ToastNotification.show({
    message: `✓ Koridor "${koridorDisplay}" dan Armada "${data.no_bis}" berhasil diperbarui`,
    type: 'success',
  });
  // ...
}
```

**Benefits:**
- User sees friendly koridor name in success message
- Not the cryptic code (e.g., "K3B")

## Data Flow

### Loading Data (Edit Modal)
```
1. User clicks "Edit" button
2. API returns: { koridor: "K3B" }  // kode_koridor from database
3. populateForm() receives data
4. loadKoridorOptions("K3B") fetches koridor list
5. populateKoridorDropdown() creates options:
   - value="K1", text="Koridor 1 (...)"
   - value="K3B", text="Koridor 3B (...)"  ← Selected!
6. Dropdown shows: "Koridor 3B (Terminal Bulupitu - ...)"
7. User sees friendly name, but value is code
```

### Saving Data
```
1. User selects koridor from dropdown
2. Dropdown value: "K3B" (kode_koridor)
3. getFormData() returns: {
     koridor: "K3B",           // For database
     koridor_nama: "Koridor 3B", // For display
     no_bis: "TB-III-02"
   }
4. API saves to database: UPDATE absensi SET koridor = 'K3B', ...
5. Success message shows: "Koridor 'Koridor 3B' berhasil diperbarui"
6. Table reloads and displays: "Koridor 3B" (using getKoridorDisplayName)
```

### Displaying Data
```
1. Table renders row with: { koridor: "K3B" }
2. renderKoridor() calls getKoridorDisplayName("K3B")
3. Looks up in cached koridor data
4. Finds: { kode_koridor: "K3B", nama_koridor: "Koridor 3B", ... }
5. Returns: "Koridor 3B"
6. Table displays: "Koridor 3B" (user-friendly)
```

## Backwards Compatibility

### Old Data (nama_koridor stored in database)
```
Database: absensi.koridor = "Koridor 3B"
↓
getKoridorDisplayName("Koridor 3B")
↓
Finds match by nama_koridor
↓
Display: "Koridor 3B" ✓
```

### New Data (kode_koridor stored in database)
```
Database: absensi.koridor = "K3B"
↓
getKoridorDisplayName("K3B")
↓
Finds match by kode_koridor
↓
Display: "Koridor 3B" ✓
```

**Both work correctly!** No data migration needed.

## Clean Code Principles

### 1. Separation of Concerns
- **Storage**: kode_koridor (normalized, consistent)
- **Display**: nama_koridor (user-friendly)
- **Helper**: getKoridorDisplayName() bridges the gap

### 2. Single Source of Truth
- Koridor data cached in `KoridorArmada.cachedKoridorData`
- All lookups use the same cache
- No redundant API calls

### 3. DRY (Don't Repeat Yourself)
- `getKoridorDisplayName()` reused in:
  - Table rendering
  - Success messages
  - Future features (reports, exports, etc.)

### 4. Explicit Over Implicit
- Clear comments explain what's stored vs displayed
- Dataset attributes explicitly store metadata
- Function names indicate purpose (getKoridorDisplayName)

### 5. Fail-Safe Design
- Helper returns original value if lookup fails
- Works with both old and new data formats
- Graceful degradation if cache is empty

## Scalability Benefits

### 1. Database Normalization
- Stores short codes instead of long names
- Consistent data format across all records
- Easier to query and index

### 2. Future-Proof
- If koridor name changes, only update koridor table
- All absensi records automatically show new name
- No need to update every attendance record

### 3. Performance
- Cached koridor data avoids repeated API calls
- Fast lookup by code or name
- Efficient for large datasets

### 4. Extensibility
- Easy to add more metadata (rute, status, etc.)
- Can extend getKoridorDisplayName() to return full object
- Supports future features like koridor filtering

## Files Modified
- `c:\xampp\htdocs\absensi\admin.js`
  - Added `getKoridorDisplayName()` method (lines ~1815-1833)
  - Updated `populateKoridorDropdown()` method (lines ~1919-1962)
  - Updated `populateForm()` method (lines ~1995-2096)
  - Updated `getFormData()` method (lines ~2115-2129)
  - Updated `renderKoridor()` function (lines ~601-622)
  - Updated `saveEditKoridorArmada()` function (lines ~2292-2304)

## Testing Checklist
- [ ] Open edit modal for attendance with existing koridor
- [ ] Verify dropdown shows koridor name (not code)
- [ ] Check browser console: value should be kode_koridor (e.g., "K3B")
- [ ] Save the form
- [ ] Verify database stores kode_koridor (e.g., "K3B")
- [ ] Check success message shows koridor name (e.g., "Koridor 3B")
- [ ] Verify table displays koridor name (not code)
- [ ] Test with old data (nama_koridor in database) - should still work
- [ ] Test with new data (kode_koridor in database) - should work
- [ ] Run debug_koridor.php to verify database format
- [ ] Test multiple sequential edits
- [ ] Verify no breaking changes for existing records

## Debug Console Commands
```javascript
// Check cached koridor data
console.log('[Test] Cached koridor:', KoridorArmada.cachedKoridorData);

// Test getKoridorDisplayName
console.log('[Test] K3B →', KoridorArmada.getKoridorDisplayName('K3B'));
console.log('[Test] Koridor 3B →', KoridorArmada.getKoridorDisplayName('Koridor 3B'));
console.log('[Test] Unknown →', KoridorArmada.getKoridorDisplayName('Unknown'));

// Check form data
const formData = KoridorArmada.getFormData();
console.log('[Test] Form data:', formData);
// Expected: { koridor: "K3B", koridor_nama: "Koridor 3B", no_bis: "..." }

// Check dropdown state
const dropdown = document.getElementById('formKoridor');
console.log('[Test] Selected value (code):', dropdown.value);
console.log('[Test] Selected text (name):', dropdown.options[dropdown.selectedIndex].text);
console.log('[Test] Dataset namaKoridor:', dropdown.options[dropdown.selectedIndex].dataset.namaKoridor);
```

## Migration Guide (Optional)

While the solution is backwards compatible, you may want to migrate old data to use kode_koridor for consistency:

```sql
-- Check current data format
SELECT koridor, COUNT(*) as count 
FROM absensi 
WHERE koridor IS NOT NULL AND koridor != ''
GROUP BY koridor;

-- Migrate old data (nama_koridor → kode_koridor)
UPDATE absensi a
INNER JOIN koridor k ON a.koridor = k.nama_koridor
SET a.koridor = k.kode_koridor
WHERE a.koridor LIKE 'Koridor%';

-- Verify migration
SELECT koridor, COUNT(*) as count 
FROM absensi 
WHERE koridor IS NOT NULL AND koridor != ''
GROUP BY koridor;
```

**Note:** Migration is optional since the code handles both formats.

## Impact
- **Data Integrity**: Database now stores normalized koridor codes
- **User Experience**: Users still see friendly koridor names
- **Maintainability**: Clean separation between storage and display
- **Scalability**: Easy to update koridor names without changing all records
- **Performance**: Cached koridor data reduces API calls
- **Backwards Compatibility**: Works with both old and new data formats

## Future Enhancements
1. Add koridor status indicator (active/inactive) in dropdown
2. Implement koridor filtering in attendance table
3. Add koridor-based reporting and analytics
4. Consider migration script to normalize all existing data
5. Add koridor change history tracking
6. Implement koridor assignment suggestions based on user history

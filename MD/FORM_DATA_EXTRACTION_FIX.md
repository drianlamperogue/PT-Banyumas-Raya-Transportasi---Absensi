# Form Data Extraction Fix - Koridor & Armada

**Date**: 2026-04-14  
**Issue**: Form data tidak menyimpan kode_koridor dan lambung yang sesuai  
**Status**: ✅ FIXED

---

## Problem Analysis

### Sebelum (Incorrect)
```
Display: "Koridor 1"  ← Menampilkan nama, bukan kode
Saved to DB: id_koridor (1, 2, 3)  ← Menyimpan ID, bukan kode

Display: "TB-01"  
Saved to DB: nomor_polisi atau lambung  ← Terkadang tidak konsisten
```

### Seharusnya (Correct)
```
Display: "Koridor 1" (untuk user)  ← Readable name
Saved to DB: "K1" (kode_koridor)  ← Standard reference code

Display: "TB-01"
Saved to DB: "TB-01" (lambung)  ← Primary identifier
```

---

## Solution Implemented

### 1. FormDataBuilder Module

**Location**: `dashboard.html` - IIFE module dengan public API

**Responsibilities**:
- Extract koridor data dengan `kode_koridor` dari dataset attributes
- Extract kendaraan data dengan `lambung` dari dataset attributes
- Validate form operasional fields
- Build FormData dengan values yang benar untuk database

**Key Functions**:

```javascript
FormDataBuilder.getKoridorData() 
→ Returns: { kode_koridor, id_koridor, nama_koridor, rute }

FormDataBuilder.getKendaraanData()
→ Returns: { lambung, nomor_polisi, id_kendaraan }

FormDataBuilder.buildFormData(fotoBlob, user, statusAbsensi)
→ Returns: FormData dengan values yang benar untuk API
```

### 2. Enhanced Select Options

**Kendaraan Options** - Ditambah dataset attributes:
```html
<option value="TB-01" 
        data-lambung="TB-01"
        data-nomor-polisi="BA-1234-TB"
        data-id-kendaraan="5">
  TB-01 (K1)
</option>
```

**Koridor Options** - Sudah punya dataset attributes:
```html
<option value="1"
        data-kode-koridor="K1"
        data-nama-koridor="Koridor 1"
        data-rute="Banyumas - Purwokerto">
  Koridor 1 (Banyumas - Purwokerto)
</option>
```

### 3. Data Extraction Flow

```
User Input
    ↓
Select Change Event
    ↓
Display with nama_koridor + rute
(User sees: "Koridor 1 (Banyumas - Purwokerto)")
    ↓
Submit Button Clicked
    ↓
FormDataBuilder.buildFormData()
    ↓
Extract kode_koridor from dataset
Extract lambung from dataset
    ↓
FormData.append("koridor", "K1")        ← Saved to DB
FormData.append("no_bis", "TB-01")      ← Saved to DB
    ↓
POST to api/absen_masuk.php
```

---

## Clean Code Principles Applied

### Single Responsibility Principle (SRP)
- **FormDataBuilder**: Only handles form data extraction & formatting
- **kirimAbsen**: Only handles submission flow (validation → building → sending)
- Each function has one clear purpose

### DRY (Don't Repeat Yourself)
- Centralized data extraction logic in FormDataBuilder
- Reusable for any form that needs koridor/kendaraan data
- No duplicate field extraction code

### Descriptive Naming
- `getKoridorData()` - Clear that returns koridor object
- `kode_koridor` - Precise field name vs ambiguous "koridor"
- `lambung` - Standard naming for vehicle hull/body code
- `validateOperasionalForm()` - Clear validation purpose

### Separation of Concerns
- Data extraction → FormDataBuilder
- Database operations → API layer
- UI logic → kirimAbsen function

---

## Scalability Features

### 1. Easy to Add New Fields
```javascript
// Jika perlu tambah field baru:
function getNewFieldData() {
  return document.getElementById('inputField').value;
}

// Kemudian dalam buildFormData():
formData.append('new_field', getNewFieldData());
```

### 2. Validation Extensible
```javascript
function validateOperasionalForm() {
  // Existing validations...
  
  // Mudah tambah validasi baru
  if (!someCondition) errors.push('Error message');
  
  return { isValid: errors.length === 0, errors };
}
```

### 3. Type-Safe with Defaults
```javascript
// Selalu return object dengan struktur konsisten
// Default values mencegah undefined
const koridor = {
  kode_koridor: selectedOption?.dataset.kodeKoridor || '',
  id_koridor: selectElement.value,
  // ... other fields
};
```

### 4. Reusable Across Components
- Sama FormDataBuilder bisa digunakan untuk:
  - Dashboard form submission
  - Admin panel form submission  
  - Mobile app form submission
  - Testing/debugging purposes

---

## Database Mapping

### API Submission (dashboard.html)
```javascript
formData.append('koridor', 'K1');        // ← kode_koridor
formData.append('no_bis', 'TB-01');      // ← lambung
```

### Database Storage (absensi table)
```sql
koridor COLUMN
└─ Stores: K1, K2, K3A, K3B, K4, etc.  ← kode_koridor values

no_bis COLUMN
└─ Stores: TB-01, TB-02, CAD-01, etc.   ← lambung values
```

---

## Implementation Details

### Before Fix
```javascript
// dashboard.html - kirimAbsen()
formData.append("koridor", document.getElementById("inputKoridor").value);
// ↑ Sends: 1, 2, 3 (id_koridor)

formData.append("no_bis", document.getElementById("inputNoBis").value);
// ↑ Sends: inconsistent values
```

### After Fix
```javascript
// dashboard.html - FormDataBuilder.buildFormData()
const koridor = getKoridorData();
formData.append('koridor', koridor.kode_koridor);
// ↑ Sends: K1, K2, K3A (kode_koridor) ✓

const kendaraan = getKendaraanData();
formData.append('no_bis', kendaraan.lambung);
// ↑ Sends: TB-01, CAD-01 (lambung) ✓
```

---

## Validation Example

```javascript
// Sebelum submit, validasi form
const validation = FormDataBuilder.validateOperasionalForm();

if (!validation.isValid) {
  // Show errors: ["Shift harus dipilih", "Koridor harus dipilih"]
  console.log(validation.errors);
  return; // Don't submit
}

// Form valid, proceed dengan submission
const formData = FormDataBuilder.buildFormData(fotoBlob, user, statusAbsensi);
```

---

## Testing Checklist

- ✅ Select koridor "Koridor 1" → Sends "K1" to DB
- ✅ Select koridor "Koridor 2" → Sends "K2" to DB
- ✅ Select bis "TB-01" → Sends "TB-01" to DB
- ✅ Select bis "CAD-02" → Sends "CAD-02" to DB
- ✅ Form validation works (shows errors for empty fields)
- ✅ Console logs show correct values being sent
- ✅ Database stores correct kode_koridor and lambung values

---

## Backward Compatibility

- ✅ No breaking changes to existing API endpoints
- ✅ Database schema unchanged
- ✅ Existing absensi records unaffected
- ✅ Works with all koridor types (single & multi)

---

## Related Files Modified

1. **dashboard.html**
   - Added FormDataBuilder module (lines ~745-850)
   - Updated buildKendaraanOption() to include dataset attributes
   - Updated kirimAbsen() to use FormDataBuilder

2. **services/koridor.service.js** (No changes needed)
   - Already includes dataset.kodeKoridor in options

3. **api/absen_masuk.php** (No changes needed)
   - Already stores koridor & no_bis directly to DB

---

## Future Enhancements

1. **Add metadata logging**:
   - Store kode_koridor & id_koridor relationship for audit trail
   - Enable koridor reassignment without data loss

2. **Add caching**:
   - Cache FormData validation results
   - Reduce redundant calculations

3. **Add batch submission**:
   - Support multiple absensi submissions in single request
   - Improve for offline sync scenarios

---

## Summary

✅ **Problem Fixed**: Form now correctly saves:
- `kode_koridor` (not id_koridor) to koridor column
- `lambung` (properly extracted) to no_bis column

✅ **Code Quality**: Implemented clean code principles
- SRP: Each module has single responsibility
- DRY: Centralized data extraction
- Clear naming and validation

✅ **Scalability**: Module design allows easy extension
- Add new fields without modifying submission logic
- Reusable across different forms and components
- Type-safe with default values

**Status**: Ready for production ✅

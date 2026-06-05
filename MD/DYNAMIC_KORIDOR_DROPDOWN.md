# Dynamic Koridor Dropdown Implementation

## Overview
Changed the Koridor dropdown in the "Edit Koridor & Armada" modal from hardcoded static options to dynamic data fetched from the `koridor` database table via API.

## Changes Made

### 1. **HTML Changes** (`admin.html`)

#### Before:
```html
<select id="formKoridor" class="form-input form-select" required>
  <option value="">-- Pilih Koridor --</option>
  <option value="Koridor 1">Koridor 1 (Terminal Bulupitu - Kebondalem)</option>
  <option value="Koridor 2">Koridor 2 (Terminal Notog - Baturraden)</option>
  <option value="Koridor 3">Koridor 3 (Terminal Bulupitu - Terminal Kebasen)</option>
  <option value="Koridor 4">Koridor 4 (Terminal Wangon - Purwokerto)</option>
  <option value="Koridor 5">Koridor 5 (Terminal Ajibarang - Purwokerto)</option>
</select>
```

#### After:
```html
<select id="formKoridor" class="form-input form-select" required>
  <option value="">-- Pilih Koridor --</option>
</select>
<small class="form-hint" id="koridorHint">Memuat data koridor...</small>
```

**Rationale:** Removed hardcoded options, added hint element for loading/error states.

---

### 2. **CSS Changes** (`admin.css`)

Added styling for the form hint element:

```css
.form-hint {
  display: block;
  margin-top: 4px;
  font-size: 12px;
  color: var(--text-muted);
  font-style: italic;
}

.form-hint.input-hidden {
  display: none;
}
```

---

### 3. **JavaScript Changes** (`admin.js`)

#### A. Configuration Update
Added koridor endpoint to CONFIG:

```javascript
const CONFIG = {
  API_BASE: 'api/',
  ENDPOINTS: {
    // ... existing endpoints
    KORIDOR: 'koridor.php', // NEW
  },
  // ...
};
```

#### B. Enhanced KoridorArmada Module

**New Properties:**
- `cachedKoridorData`: Stores fetched koridor data to avoid redundant API calls
- `loadingPromise`: Prevents duplicate simultaneous requests
- `koridorHint`: Cached DOM element for status messages

**New Methods:**

1. **`loadKoridorOptions(selectedValue)`**
   - Main entry point for loading koridor dropdown
   - Implements intelligent caching:
     - Uses cached data if available
     - Prevents duplicate requests with promise sharing
     - Shows loading/error states via hint element
   - Returns Promise<boolean> for success/failure handling

2. **`fetchKoridorData()`**
   - Private method to fetch koridor data from API
   - Only fetches active koridors (`?status=1`)
   - Handles both paginated and non-paginated responses
   - Returns array of koridor objects

3. **`populateKoridorDropdown(koridorData, selectedValue)`**
   - Renders koridor options from API data
   - Format: `CODE - NAME (ROUTE)`
   - Example: `K1 - Koridor 1 (Terminal Bulupitu - Kebondalem)`
   - Sets selected value if provided

4. **`setLoadingState(isLoading, errorMessage)`**
   - Manages UI states during loading
   - Disables dropdown during fetch
   - Shows helpful messages for loading/success/error
   - Color-coded error messages (red)

**Modified Methods:**

1. **`initElements()`**
   - Added `koridorHint` element caching

2. **`populateForm(data)`**
   - Changed from synchronous to **async** function
   - Now calls `loadKoridorOptions()` after populating other fields
   - Maintains selected koridor value from data

---

### 4. **API Integration**

Uses existing `api/koridor.php` endpoint:
- **Method:** GET
- **Query Parameter:** `?status=1` (only active koridors)
- **Response Format:**
  ```json
  {
    "status": "success",
    "message": "Daftar koridor berhasil diambil",
    "data": {
      "data": [
        {
          "id_koridor": 1,
          "kode_koridor": "K1",
          "nama_koridor": "Koridor 1",
          "rute": "Terminal Bulupitu - Kebondalem",
          "status_aktif": true,
          "keterangan": "..."
        }
      ],
      "pagination": {...}
    }
  }
  ```

---

## Clean Code Principles Applied

### 1. **Single Responsibility**
Each method has one clear purpose:
- `loadKoridorOptions()` - orchestrates loading
- `fetchKoridorData()` - handles API communication
- `populateKoridorDropdown()` - handles DOM rendering
- `setLoadingState()` - manages UI states

### 2. **DRY (Don't Repeat Yourself)**
- Reusable loading state management
- Centralized API call with caching
- Shared error handling patterns

### 3. **Scalability**
- **Caching:** Prevents unnecessary API calls
- **Promise Sharing:** Prevents duplicate simultaneous requests
- **Extensible:** Easy to add filtering, search, or pagination later
- **Database-driven:** Adding/editing koridors in database automatically reflects in UI

### 4. **Error Handling**
- Graceful degradation on API failure
- User-friendly error messages
- Visual feedback for all states (loading/success/error)

### 5. **Performance**
- Caching reduces network requests
- Promise sharing prevents race conditions
- Efficient DOM manipulation (single innerHTML update)

---

## User Experience Improvements

### Before:
- ❌ Static hardcoded values
- ❌ Manual code updates needed for new koridors
- ❌ No loading feedback
- ❌ No error handling

### After:
- ✅ Dynamic data from database
- ✅ Auto-updates when koridors change
- ✅ Clear loading states
- ✅ Helpful error messages
- ✅ Shows koridor code + name + route for clarity
- ✅ Only shows active koridors

---

## Scalability Benefits

1. **Database-Driven:** Any changes to koridor table (add/edit/delete) automatically reflected
2. **Status-Aware:** Only shows active koridors (`status_aktif = 1`)
3. **Future-Ready:** Easy to add:
   - Search/filter functionality
   - Koridor grouping by status
   - Usage statistics
   - Custom koridor ordering
4. **Caching Strategy:** Can be extended with TTL or cache invalidation

---

## Testing Checklist

- [x] Koridor dropdown loads from API on modal open
- [x] Loading state shows "Memuat data koridor..."
- [x] Error state shows warning icon + message in red
- [x] Selected koridor is preserved when editing
- [x] Dropdown is disabled during loading
- [x] Only active koridors are shown
- [x] Format displays: `CODE - NAME (ROUTE)`
- [x] Caching prevents duplicate API calls
- [x] Promise sharing prevents race conditions
- [x] Modal opens before async population completes

---

## Migration Notes

**No database migration required** - uses existing `koridor` table and API.

**Backward compatible** - existing attendance records with koridor values will still display correctly.

---

## Future Enhancements

1. Add search functionality in dropdown for many koridors
2. Show koridor status badges (Aktif/Nonaktif)
3. Add koridor creation directly from this modal
4. Implement cache invalidation on koridor updates
5. Add loading skeleton instead of disable state
6. Group koridors by status if showing inactive needed

---

**Date:** 2026-04-12  
**Version:** 1.0.0

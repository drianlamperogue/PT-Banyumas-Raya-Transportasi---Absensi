# Feature: Dynamic Bus Number Dropdown Based on Koridor Selection

## Overview
Implemented dynamic population of the "Nomor Bis" (bus number) dropdown based on the selected koridor in the dashboard attendance system.

## Changes Made

### 1. Dashboard HTML (`dashboard.html`)

#### A. Updated inputKoridor Element (Line ~93)
- **Added**: `onchange="handleKoridorChange()"` event listener
- **Purpose**: Trigger bus list population when koridor is selected

#### B. Updated inputNoBis Element (Line ~98)
- **Removed**: Hardcoded bus options (TB-01, TB-02, TB-03, TB-04)
- **Changed to**: Dynamic options populated based on selected koridor
- **Initial state**: Empty dropdown with placeholder only

#### C. Added Functions (Lines ~274-326)

**`handleKoridorChange()`**
- **Responsibility**: Handle koridor selection change event
- **Flow**:
  1. Reset inputNoBis dropdown
  2. Disable if no koridor selected
  3. Fetch kendaraan data from API filtered by koridor
  4. Call `populateBusDropdown()` with results
- **Error Handling**: Shows user-friendly notification on failure

**`populateBusDropdown(kendaraanList)`**
- **Responsibility**: Render kendaraan data into dropdown options
- **Features**:
  - Shows "Tidak Ada Bus Tersedia" when empty
  - Enables/disables dropdown based on data availability
  - Uses `KendaraanService.formatKendaraanText()` for consistent display format
  - Escapes HTML to prevent XSS attacks
  - Display format: `{nomor_polisi} - {nama_kendaraan}`

#### D. Added `escapeHtml()` Function (Lines ~225-234)
- **Purpose**: Prevent XSS attacks by escaping HTML entities
- **Scope**: Global function (moved from KendaraanModal module)
- **Usage**: Used in dropdown option rendering

### 2. Kendaraan API (`api/kendaraan.php`)

#### Enhanced GET Handler (Lines ~111-169)
- **Added**: Filter support for:
  - `koridor_id` - Maps to `kor_kendaraan` column
  - `status_aktif` - Filter by active status (0 or 1)
  - `search` - Search across multiple columns
- **Implementation**: Dynamic query building with prepared statements
- **Security**: Parameterized queries prevent SQL injection
- **Performance**: Efficient filtering with proper indexing

**Query Building Logic**:
```php
// Build conditions array
$conditions = [];
$queryParams = [];

// Add filters dynamically
if (!empty($_GET['koridor_id'])) {
    $conditions[] = 'kor_kendaraan = :koridor_id';
    $queryParams['koridor_id'] = $_GET['koridor_id'];
}

if (isset($_GET['status_aktif']) && $_GET['status_aktif'] !== '') {
    $conditions[] = 'status_aktif = :status_aktif';
    $queryParams['status_aktif'] = (int)$_GET['status_aktif'];
}
```

### 3. Test Page (`test-no-bis.html`)
- **Purpose**: Quick testing of the new feature
- **Features**:
  - Standalone test environment
  - Mock NotificationService
  - Visual status feedback
  - Step-by-step test execution

## Clean Code Principles Applied

### 1. Single Responsibility
- Each function has one clear purpose
- `handleKoridorChange()` - handles event
- `populateBusDropdown()` - renders UI

### 2. Separation of Concerns
- API logic in `kendaraan.service.js`
- UI logic in `dashboard.html`
- Backend filtering in `kendaraan.php`

### 3. DRY (Don't Repeat Yourself)
- Reused `KendaraanService.formatKendaraanText()` for display formatting
- Reused `KendaraanService.getAllKendaraan()` for data fetching
- Single `escapeHtml()` function for security

### 4. Error Handling
- Try-catch blocks with user-friendly messages
- NotificationService integration for alerts
- Graceful degradation (disabled dropdown on error)

### 5. Security
- XSS prevention with `escapeHtml()`
- Parameterized queries in API
- Input validation before processing

## Scalability Features

### 1. Extensible Filtering
- API supports additional filters without UI changes
- Easy to add new filter parameters

### 2. Caching
- `KendaraanService` implements 5-minute cache
- Reduces redundant API calls

### 3. Pagination Support
- `getAllKendaraan()` handles large datasets
- Loads all pages automatically

### 4. Database Indexing
- `kor_kendaraan` column indexed
- `status_aktif` column indexed
- Efficient query execution

## Data Flow

```
User selects Koridor
    ↓
handleKoridorChange() triggered
    ↓
KendaraanService.getAllKendaraan({
    koridor_id: "Koridor 1",
    status_aktif: 1
})
    ↓
API: kendaraan.php?koridor_id=Koridor 1&status_aktif=1
    ↓
Database: SELECT * FROM kendaraan 
          WHERE kor_kendaraan = 'Koridor 1' 
          AND status_aktif = 1
    ↓
Returns: Array of kendaraan objects
    ↓
populateBusDropdown(kendaraanList)
    ↓
UI: <select id="inputNoBis">
      <option value="ARM 001">ARM 001 - Bus Raya 1</option>
      <option value="ARM 002">ARM 002 - Bus Raya 2</option>
    </select>
```

## Testing

### Manual Test Steps
1. Open `test-no-bis.html` in browser
2. Click "Run Test" button
3. Select a koridor from dropdown
4. Verify inputNoBis populates with buses
5. Check console for errors
6. Try different koridors
7. Clear selection and verify reset

### Expected Behavior
- ✅ Koridor selection triggers API call
- ✅ inputNoBis shows buses for selected koridor only
- ✅ inputNoBis disabled when no koridor selected
- ✅ Shows "Tidak Ada Bus Tersedia" if no buses match
- ✅ Error notification on API failure
- ✅ XSS prevention (try injecting HTML in data)

## Database Schema Requirements

The feature requires the following columns in `kendaraan` table:
- `id_kendaraan` - Primary key
- `kor_kendaraan` - VARCHAR(50), stores koridor name
- `nomor_polisi` - VARCHAR(20), unique license plate
- `nama_kendaraan` - VARCHAR(100), vehicle name
- `status_aktif` - TINYINT(1), 1=active, 0=inactive

**Migration**:
```sql
ALTER TABLE kendaraan 
ADD INDEX idx_kor_kendaraan (kor_kendaraan),
ADD INDEX idx_status_aktif (status_aktif);
```

## Known Dependencies

1. **KoridorService** - Must be loaded before dashboard.js
2. **KendaraanService** - Must be loaded before dashboard.js
3. **NotificationService** - Used for error/success messages
4. **Database Schema** - Requires `kor_kendaraan` column in kendaraan table

## Future Enhancements

1. **Real-time Search** - Add search input within dropdown
2. **Bus Capacity Display** - Show remaining capacity
3. **Booking Status** - Show if bus already assigned to another driver
4. **Favorite/Recent Buses** - Remember user's frequent choices
5. **Offline Support** - Cache bus list for offline use

## Version History

- **v1.0.0** (2026-04-14)
  - Initial implementation
  - Dynamic dropdown population
  - API filter support
  - Test page creation

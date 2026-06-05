# Quick Test Checklist - Input No Bis Feature

## ✅ Pre-Test Verification

### Code Quality Checks
- [x] Functions properly named (handleKoridorChange, populateBusDropdown, escapeHtml)
- [x] escapeHtml function defined before usage (line 230)
- [x] handleKoridorChange function defined (line 275)
- [x] populateBusDropdown function defined (line 310)
- [x] Event listener attached to inputKoridor (onchange="handleKoridorChange()")
- [x] inputNoBis hardcoded options removed
- [x] API endpoint supports koridor_id filter parameter
- [x] Proper error handling with NotificationService

### Clean Code Principles
- [x] Single Responsibility - Each function has one clear purpose
- [x] DRY - Reuses KendaraanService.formatKendaraanText()
- [x] Separation of Concerns - API, Service, UI separated
- [x] Security - XSS prevention with escapeHtml()
- [x] Error Handling - Try-catch with user-friendly messages

### Scalability
- [x] API supports filtering (koridor_id, status_aktif, search)
- [x] Caching implemented (5 minutes in KendaraanService)
- [x] Pagination support (getAllKendaraan loads all pages)
- [x] Database indexing (kor_kendaraan, status_aktif)

## 🧪 Manual Test Steps

### Test 1: Basic Functionality
1. Open `http://localhost/absensi/test-no-bis.html`
2. Click "▶️ Run Test" button
3. **Expected**: Koridor dropdown populates with options
4. Select a koridor (e.g., "Koridor 1")
5. **Expected**: inputNoBis shows buses for that koridor
6. **Expected**: Format is "NOMOR_POLISI - NAMA_KENDARAAN"

### Test 2: Empty State
1. Select a koridor with no buses
2. **Expected**: Shows "-- Tidak Ada Bus Tersedia --"
3. **Expected**: Dropdown is disabled

### Test 3: Reset Behavior
1. Select a koridor with buses
2. Change back to "-- Pilih Koridor --"
3. **Expected**: inputNoBis resets to placeholder only
4. **Expected**: inputNoBis is disabled

### Test 4: Error Handling
1. Stop XAMPP MySQL server
2. Try selecting a koridor
3. **Expected**: Error notification appears
4. **Expected**: User-friendly message in Indonesian

### Test 5: Dashboard Integration
1. Open `http://localhost/absensi/dashboard.html`
2. Login with valid credentials
3. Select a shift
4. Select a koridor
5. **Expected**: inputNoBis populates automatically
6. **Expected**: Can select a bus from the dropdown

## 🔍 Code Review Points

### dashboard.html
- [x] Line ~93: inputKoridor has onchange handler
- [x] Line ~98: inputNoBis starts empty (placeholder only)
- [x] Line 230: escapeHtml function defined globally
- [x] Line 275: handleKoridorChange function
- [x] Line 310: populateBusDropdown function
- [x] Line 297: API call with koridor_id and status_aktif filters
- [x] Line 304: Error handling with NotificationService

### api/kendaraan.php
- [x] Line 115: koridor_id filter support
- [x] Line 120: status_aktif filter support
- [x] Line 125: search filter support
- [x] Line 130-135: Dynamic WHERE clause building
- [x] Line 139-141: Count query with filters
- [x] Line 147-162: Main query with filters
- [x] Line 155-157: Parameter binding for security

### services/kendaraan.service.js
- [x] getAllKendaraan function exists
- [x] formatKendaraanText function exists
- [x] Caching implemented
- [x] Error handling centralized

## 🐛 Common Issues & Solutions

### Issue 1: "KendaraanService is not defined"
**Solution**: Ensure `<script src="services/kendaraan.service.js"></script>` is loaded before main script

### Issue 2: "NotificationService is not defined"
**Solution**: Ensure `<script src="utils/notification.js"></script>` is loaded

### Issue 3: No buses showing
**Possible Causes**:
- Database has no kendaraan records
- kor_kendaraan values don't match koridor names
- status_aktif = 0 for all records
**Solution**: Check database data and run: 
```sql
SELECT * FROM kendaraan WHERE status_aktif = 1 LIMIT 10;
```

### Issue 4: API returns error
**Check**:
1. MySQL server is running
2. Database connection in config/database.php
3. Browser console for detailed error messages
4. API URL is correct: api/kendaraan.php?koridor_id=...

## 📊 Success Criteria

- ✅ Dropdown populates within 2 seconds
- ✅ No console errors
- ✅ XSS attempts are escaped
- ✅ Works on mobile browsers
- ✅ Error messages in Indonesian
- ✅ Graceful degradation on failure

## 📝 Notes

- Feature requires `kor_kendaraan` column in kendaraan table
- Koridor values must match exactly (case-sensitive)
- API caches responses for 5 minutes
- Test page uses mock NotificationService

## 🎯 Next Steps After Testing

1. Verify database has correct schema
2. Add sample data if needed
3. Test on production environment
4. Monitor API performance metrics
5. Gather user feedback

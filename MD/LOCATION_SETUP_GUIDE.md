# 🔧 LOCATION SETUP GUIDE - FIX "Di Luar Zona Absensi" Error

## Problem
Dashboard shows **"Di Luar Zona Absensi"** even when you're at the office.

## Root Cause
The database has **no location zones** configured, so the system cannot validate your GPS position.

---

## ✅ Solution Steps

### Step 1: Check Current Status

1. Open: `http://localhost/absensi/diagnostic-location.html`
2. Click **"🔄 Fetch API Data"**
3. If you see **"No Location Data Found"**, proceed to Step 2

---

### Step 2: Get Your Office GPS Coordinates

**Method A - Using Google Maps:**
1. Open [Google Maps](https://maps.google.com)
2. Find your office location
3. **Right-click** on your office building
4. Click **"What's here?"**
5. Copy the coordinates (e.g., `-7.4315604, 109.2498451`)

**Method B - Using Diagnostic Tool:**
1. Open: `http://localhost/absensi/diagnostic-location.html`
2. Click **"📍 Get My GPS Location"**
3. Allow browser permission
4. Copy the Latitude & Longitude shown

---

### Step 3: Insert Location Data

**Option A - Using SQL File (Recommended):**

1. Open file: `database/insert_sample_lokasi.sql`
2. Replace the coordinates with YOUR office coordinates:
   ```sql
   -7.4315604,  -- REPLACE with YOUR latitude
   109.2498451, -- REPLACE with YOUR longitude
   ```
3. Run the SQL in phpMyAdmin or MySQL command line:
   ```bash
   mysql -u root -P 3308 absensi_db < database/insert_sample_lokasi.sql
   ```

**Option B - Using phpMyAdmin:**

1. Open phpMyAdmin: `http://localhost/phpmyadmin`
2. Select database: `absensi_db`
3. Go to SQL tab
4. Paste this query (REPLACE coordinates!):
   ```sql
   INSERT INTO lokasi_absensi (nama_lokasi, latitude, longitude, radius_meter, alamat, keterangan)
   VALUES
   (
       'Kantor Pool Banyumas',
       -7.4315604,    -- YOUR LATITUDE HERE
       109.2498451,   -- YOUR LONGITUDE HERE
       100,
       'Jl. Raya Banyumas',
       'Lokasi utama absensi'
   );
   ```

**Option C - Using Admin Panel:**

1. Login to admin panel: `http://localhost/absensi/admin.html`
2. Go to **Lokasi** section
3. Click **"Tambah Lokasi"**
4. Fill in:
   - **Nama Lokasi**: Kantor Pool Banyumas
   - **Latitude**: Your latitude (e.g., `-7.4315604`)
   - **Longitude**: Your longitude (e.g., `109.2498451`)
   - **Radius (meter)**: 100
   - **Alamat**: Your office address
5. Save

---

### Step 4: Verify Setup

1. Open: `http://localhost/absensi/diagnostic-location.html`
2. Click **"🔄 Fetch API Data"** → Should show your location data
3. Click **"📍 Get My GPS Location"** → Should show your current GPS
4. Click **"✅ Validate My Location"** → Should show validation result
5. Go to the office and check if you're within the radius

---

### Step 5: Test Attendance

1. Login with employee credentials
2. Check if **"Verifikasi Lokasi & Identitas"** shows green ✅
3. Try to start attendance

---

##  Quick Test Checklist

- [ ] Database table `lokasi_absensi` exists
- [ ] At least 1 location zone is configured
- [ ] Latitude & Longitude are correct for your office
- [ ] Radius is set (recommended: 100-200 meters)
- [ ] Diagnostic tool shows location data
- [ ] GPS permission is allowed in browser
- [ ] You're physically at the office when testing

---

## 🔍 Troubleshooting

### Still showing "Di Luar Zona Absensi"?

**Check 1: Verify data in database**
```sql
SELECT * FROM lokasi_absensi;
```
Should show at least 1 row with your office coordinates.

**Check 2: Test API endpoint**
Open: `http://localhost/absensi/api/get_lokasi.php`
Should return JSON with your location data.

**Check 3: Check browser console**
Press `F12` → Console tab → Look for errors

**Check 4: Verify GPS accuracy**
- Must be using HTTPS or localhost
- Allow GPS permission in browser
- Use phone with GPS for better accuracy

**Check 5: Check distance calculation**
Use diagnostic tool to see:
- Your current distance from office center
- Required radius
- Coverage percentage

---

## 📐 Recommended Radius Settings

| Environment | Recommended Radius |
|-------------|-------------------|
| Office building | 50-100 meters |
| Pool area | 100-200 meters |
| Large compound | 200-500 meters |
| Multiple buildings | Add multiple zones |

---

## 🚀 Advanced: Add Multiple Zones

If you have multiple attendance locations:

```sql
INSERT INTO lokasi_absensi (nama_lokasi, latitude, longitude, radius_meter, alamat, keterangan)
VALUES
('Kantor Pusat', -7.4315604, 109.2498451, 100, 'Jl. Pusat No. 1', 'Lokasi utama'),
('Pool Cabang A', -7.4400000, 109.2600000, 150, 'Jl. Cabang A', 'Pool cabang'),
('Terminal B', -7.4500000, 109.2700000, 100, 'Jl. Terminal', 'Terminal keberangkatan');
```

---

## 📝 Clean Code & Scalability Notes

### Current Implementation:
- ✅ Modular functions in `getLokasi()`
- ✅ Separation of concerns (API, UI, validation)
- ✅ Reusable distance calculation (Haversine)
- ✅ Proper error handling
- ✅ Type-safe data casting

### Future Enhancements:
- [ ] Add location caching to reduce API calls
- [ ] Support for polygon zones (not just radius circles)
- [ ] Multiple GPS validation points
- [ ] Offline mode with cached zones
- [ ] Location history tracking
- [ ] Geofencing alerts

---

## 🆘 Need Help?

1. Run diagnostic: `http://localhost/absensi/diagnostic-location.html`
2. Check database: `http://localhost/absensi/api/check_lokasi_structure.php`
3. Review logs: Browser console (F12)
4. Verify PHP error logs: `c:\xampp\php\logs\php_error_log`

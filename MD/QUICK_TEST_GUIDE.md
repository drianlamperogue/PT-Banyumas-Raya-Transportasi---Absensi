# 🧪 Quick Test Guide - User Data Modal

## Cara Testing

### 1️⃣ Buka Admin Panel
1. Buka browser dan akses: `http://localhost/absensi/admin.html`
2. Login dengan akun admin
3. Klik tombol **"Data User"** di header

### 2️⃣ Test Modal Tampil
Setelah klik "Data User", modal akan muncul dengan:
- ✅ Header merah dengan ikon 👥
- ✅ Tombol **🔄 Refresh** (ungu gradient)
- ✅ Tombol **+ Tambah User** (merah gradient)
- ✅ Search bar dengan placeholder "🔍 Cari berdasarkan ID atau nama..."
- ✅ Filter Departemen dropdown
- ✅ Filter Status dropdown
- ✅ Tabel dengan kolom: ID, Nama, Departemen, Status, Aksi

### 3️⃣ Test Load Data (Read)
1. Klik tombol **🔄 Refresh**
2. Tunggu data muncul di tabel
3. Verifikasi:
   - ✅ Data user ditampilkan
   - ✅ Status badge hijau (Aktif) atau merah (Nonaktif)
   - ✅ Tombol Edit dan Hapus muncul di setiap baris

### 4️⃣ Test Search & Filter
1. **Search by ID**:
   - Ketik "K001" di search box
   - Tunggu 1 detik
   - ✅ Hanya user dengan ID "K001" muncul

2. **Search by Name**:
   - Ketik nama seperti "Ahmad"
   - ✅ User dengan nama yang cocok muncul

3. **Filter Departemen**:
   - Pilih "Supir" dari dropdown
   - ✅ Hanya user dengan departemen "Supir" muncul

4. **Filter Status**:
   - Pilih "Aktif" atau "Nonaktif"
   - ✅ Hanya user dengan status tersebut muncul

5. **Reset Filter**:
   - Klik "X" di search box
   - Pilih "Semua Departemen" dan "Semua Status"
   - ✅ Semua user muncul kembali

### 5️⃣ Test Pagination
1. Jika data lebih dari 20 user:
   - ✅ Muncul pagination di bawah tabel
   - ✅ Tombol "← Sebelumnya" aktif di halaman > 1
   - ✅ Tombol "Selanjutnya →" aktif jika masih ada halaman berikutnya
   - ✅ Info halaman: "Halaman 1 dari X"

### 6️⃣ Test Tambah User (Create)
1. Klik tombol **+ Tambah User**
2. Modal form muncul dengan judul "Tambah User Baru"
3. Isi form:
   ```
   ID Karyawan: TEST001
   Nama Lengkap: Test User
   Password: password123
   Departemen: Admin
   Status Aktif: Aktif
   ```
4. Klik tombol **💾 Simpan**
5. ✅ Verifikasi:
   - Form validation bekerja
   - Loading state "⏳ Menyimpan..."
   - Notifikasi sukses muncul
   - Form tertutup otomatis
   - Data baru muncul di tabel

### 7️⃣ Test Edit User (Update)
1. Klik tombol **✏️ Edit** di salah satu user
2. Modal form muncul dengan judul "Edit User"
3. ✅ Verifikasi data terisi otomatis
4. Ubah data:
   - Ganti nama menjadi "Updated Test User"
   - Biarkan password kosong
5. Klik **💾 Simpan**
6. ✅ Verifikasi:
   - Data berhasil diupdate
   - Notifikasi sukses muncul
   - Perubahan terlihat di tabel

### 8️⃣ Test Password Update
1. Klik **✏️ Edit** pada user
2. Isi field Password dengan nilai baru
3. Klik **💾 Simpan**
4. ✅ Password berhasil diupdate

### 9️⃣ Test Form Validation
1. Klik **+ Tambah User**
2. Kosongkan semua field
3. Klik **💾 Simpan**
4. ✅ Verifikasi error muncul:
   - "ID Karyawan harus diisi"
   - "Nama Lengkap harus diisi"
   - "Password harus diisi untuk user baru"
   - "Departemen harus dipilih"

### 🔟 Test Hapus User (Delete)
1. Klik tombol **🗑️ Hapus** di salah satu user
2. ✅ Dialog konfirmasi muncul:
   - Judul: "Hapus User"
   - Subtitle: "Tindakan ini tidak dapat dibatalkan"
   - Highlight: Nama dan ID user
   - Tombol "🗑️ Hapus" dan "Batal"
3. Klik **"Batal"**
4. ✅ Modal tertutup, user tidak terhapus
5. Klik **🗑️ Hapus** lagi
6. Klik **"🗑️ Hapus"** untuk konfirmasi
7. ✅ Verifikasi:
   - Loading "Menghapus user..."
   - Notifikasi sukses muncul
   - User hilang dari tabel

### 1️⃣1️⃣ Test Responsive Design
1. Resize browser window ke ukuran mobile (375px)
2. ✅ Verifikasi:
   - Modal menyesuaikan lebar layar
   - Filter menjadi 1 kolom
   - Tabel bisa di-scroll horizontal
   - Tombol action tetap accessible
   - Pagination menjadi vertikal

### 1️⃣2️ Test Keyboard Navigation
1. Buka modal User Data
2. Tekan **ESC**
3. ✅ Modal tertutup
4. Buka form Tambah User
5. Tekan **ESC**
6. ✅ Form tertutup

### 1️⃣3️⃣ Test Click Outside
1. Buka modal User Data
2. Klik di area gelap di luar modal
3. ✅ Modal tertutup
4. Buka form Tambah User
5. Klik di area gelap
6. ✅ Form tertutup

## ⚡ Test API Langsung

### Test via Browser Console:
Buka Developer Tools (F12) → Console tab

```javascript
// Test 1: Load users
fetch('api/users.php?page=1&limit=5')
  .then(r => r.json())
  .then(d => console.log('✅ Load users:', d))
  .catch(e => console.error('❌ Error:', e));

// Test 2: Get single user
fetch('api/users.php?id=K001')
  .then(r => r.json())
  .then(d => console.log('✅ Get user:', d))
  .catch(e => console.error('❌ Error:', e));
```

### Test via Test File:
1. Buka: `http://localhost/absensi/quick-test-user-modal.html`
2. Ikuti instruksi di halaman
3. Test setiap CRUD operation

## 📊 Expected Results

### ✅ Success Indicators:
- Modal terbuka dengan smooth animation
- Data load dalam < 2 detik
- Search/filter responsif (< 500ms)
- Form validation real-time
- Toast notification muncul di pojok kanan atas
- Tabel update otomatis setelah CRUD
- Pagination bekerja dengan benar

### ❌ Error Indicators:
- Modal tidak muncul → Check console errors
- Data tidak load → Check API endpoint
- Form tidak submit → Check validation
- Toast tidak muncul → Check ToastNotification module

## 🎯 Checklist Testing

### Core Features
- [ ] Modal opens correctly
- [ ] User data loads in table
- [ ] Search works (ID and name)
- [ ] Department filter works
- [ ] Status filter works
- [ ] Pagination works
- [ ] Add user works
- [ ] Edit user works
- [ ] Delete user works
- [ ] Form validation works

### UI/UX Features
- [ ] Loading states visible
- [ ] Error states visible
- [ ] Empty states visible
- [ ] Toast notifications appear
- [ ] Confirmation dialog works
- [ ] Responsive on mobile
- [ ] Keyboard navigation works
- [ ] Click outside to close works

### Data Integrity
- [ ] New user appears in list
- [ ] Updated user reflects changes
- [ ] Deleted user removed from list
- [ ] Password optional on edit
- [ ] Status badge colors correct
- [ ] Search results accurate

## 🚀 Quick Smoke Test

**5-Minute Test:**
1. Open admin panel
2. Click "Data User"
3. Search for "K001"
4. Click "Tambah User"
5. Fill form with test data
6. Save and verify
7. Edit the new user
8. Change name and save
9. Delete the user
10. Verify deletion

**Expected:** All operations complete successfully with toast notifications.

## 📝 Notes

- **Test Data**: Use test IDs like TEST001, TEST002 to avoid conflicts
- **Password**: Use simple passwords for testing (e.g., "password123")
- **Cleanup**: Delete test users after testing
- **Browser**: Test on Chrome/Edge for best experience
- **Network**: Ensure stable connection for API calls

## 🐛 Bug Report Template

Jika menemukan bug, gunakan format:

```
**Bug**: [Deskripsi singkat]
**Steps to Reproduce**:
1. Step 1
2. Step 2
3. Step 3

**Expected**: [Apa yang seharusnya terjadi]
**Actual**: [Apa yang sebenarnya terjadi]
**Browser**: [Chrome/Firefox/Safari]
**Screenshot**: [Jika ada]
```

---

**Happy Testing! 🎉**

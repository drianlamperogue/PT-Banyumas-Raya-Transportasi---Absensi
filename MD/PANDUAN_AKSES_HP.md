# 📱 Panduan Akses Absensi dari HP

## ✅ Masalah yang Sudah Diperbaiki
- ✓ Login API sekarang **otomatis mendeteksi IP address** (tidak hardcoded ke localhost)
- ✓ Bisa diakses dari HP menggunakan IP: `http://192.168.43.224/absensi/index.html`

---

## 🚀 Cara Akses dari HP

### Langkah 1: Pastikan XAMPP Running
1. Buka **XAMPP Control Panel** di komputer
2. Klik **Start** pada module:
   - ✅ **Apache** (harus berwarna hijau)
   - ✅ **MySQL** (harus berwarna hijau)

### Langkah 2: Pastikan HP & Komputer di WiFi Yang Sama
- Komputer dan HP harus terhubung ke **jaringan WiFi yang sama**
- IP Komputer saat ini: `192.168.43.224`

### Langkah 3: Akses dari Browser HP
1. Buka browser di HP (Chrome/Safari)
2. Ketik URL:
   ```
   http://192.168.43.224/absensi/index.html
   ```
3. Login dengan akun test:
   - ID Karyawan: `admin`
   - Password: `admin123`

---

## 🔧 Troubleshooting

### ❌ Jika Masih Gagal Login

#### Test 1: Cek Koneksi dari HP
Buka browser HP dan akses:
```
http://192.168.43.224/absensi/test-koneksi.html
```
Halaman ini akan otomatis test semua API endpoint.

#### Test 2: Cek dari Browser Komputer
Buka browser di komputer dan akses:
```
http://192.168.43.224/absensi/index.html
```
Jika berhasil di komputer tapi gagal di HP → masalah di **firewall** atau **jaringan**.

#### Test 3: Cek Firewall Windows
1. Buka **Windows Defender Firewall**
2. Klik **Advanced settings**
3. Pastikan ada rule untuk **Apache HTTP Server** dengan status **Enabled**
4. Atau jalankan command ini sebagai **Administrator**:
   ```
   netsh advfirewall firewall add rule name="Apache HTTP Server" dir=in action=allow program="C:\xampp\apache\bin\httpd.exe" enable=yes
   ```

#### Test 4: Cek Apache Listening
Buka Command Prompt dan jalankan:
```
netstat -ano | findstr ":80"
```
Harus ada output: `0.0.0.0:80 ... LISTENING`

#### Test 5: Restart XAMPP
1. Stop **Apache** dan **MySQL** di XAMPP
2. Tunggu 5 detik
3. Start kembali **Apache** dan **MySQL**

---

## 📋 Checklist Sebelum Akses dari HP

- [ ] XAMPP Apache running (hijau)
- [ ] XAMPP MySQL running (hijau)
- [ ] HP dan komputer di WiFi yang sama
- [ ] Firewall Windows mengizinkan Apache
- [ ] Browser HP: `http://192.168.43.224/absensi/index.html`

---

## 🔐 Catatan Keamanan

> **PENTING**: IP address `192.168.43.224` bisa berubah jika:
> - Komputer reconnect ke WiFi lain
> - Router restart dan assign IP baru
> - Anda pindah jaringan

**Jika IP berubah**, update URL di HP sesuai IP baru. Cek IP dengan:
```
ipconfig | findstr "IPv4"
```

---

## 🆘 Masih Bermasalah?

1. Test dulu di komputer: `http://localhost/absensi/index.html`
2. Jika berhasil → test dengan IP: `http://192.168.43.224/absensi/index.html`
3. Jika gagal → buka `test-koneksi.html` untuk diagnosa lengkap
4. Screenshot error dan kirim ke tim IT

---

**Last Updated**: April 13, 2026

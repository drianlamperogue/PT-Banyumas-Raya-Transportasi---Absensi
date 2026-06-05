# 🚌 Sistem Absensi — PT Transportasi Banyumas Raya

Sistem manajemen absensi berbasis web untuk karyawan PT Transportasi Banyumas Raya. Dibangun dengan HTML, CSS, JavaScript, dan PHP + MySQL (XAMPP).

---

## ✨ Fitur Utama

- 🔐 **Login** — Autentikasi berdasarkan ID Karyawan & password
- 📍 **Absensi berbasis GPS** — Verifikasi lokasi titik absen
- 📷 **Foto selfie** — Bukti visual saat absen masuk/keluar
- 📊 **Dashboard Admin** — Rekap statistik absensi harian
- 👥 **Kelola Data User** — Tambah, edit, nonaktifkan karyawan
- 🚌 **Kelola Koridor Bus** — Manajemen rute & armada
- 📅 **Hapus Data Massal** — Per hari, minggu, atau bulan
- 📤 **Export Excel** — Ekspor data absensi ke spreadsheet

---

## 🛠️ Teknologi

| Layer     | Teknologi                  |
|-----------|----------------------------|
| Frontend  | HTML5, CSS3, JavaScript    |
| Backend   | PHP 8+                     |
| Database  | MySQL (via XAMPP)          |
| Server    | Apache (XAMPP)             |

---

## 🚀 Cara Instalasi

### 1. Prasyarat
- [XAMPP](https://www.apachefriends.org/) sudah terinstall
- PHP 8.0+, MySQL 5.7+

### 2. Clone Repository
```bash
git clone https://github.com/USERNAME/REPO-NAME.git
```
Letakkan folder project di: `C:\xampp\htdocs\absensi\`

### 3. Setup Database
1. Buka **phpMyAdmin** → `http://localhost/phpmyadmin`
2. Buat database baru bernama `absensi_db`
3. Import file SQL dari folder `database/`

### 4. Konfigurasi Database
```bash
# Salin file contoh konfigurasi
cp config/database.example.php config/database.php
```
Buka `config/database.php` dan sesuaikan:
```php
define('DB_USER', 'root');       // username MySQL Anda
define('DB_PASS', '');           // password MySQL Anda
define('DB_NAME', 'absensi_db');
```

### 5. Buat Folder Uploads
```bash
mkdir uploads
```
Pastikan folder `uploads/` dapat ditulis (writable).

### 6. Jalankan Aplikasi
Buka browser → `http://localhost/absensi`

---

## 📁 Struktur Project

```
absensi/
├── index.html              # Halaman login
├── dashboard.html          # Dashboard karyawan
├── admin.html              # Panel admin
├── admin.js                # Logika admin
├── style.css               # Style global
├── admin.css               # Style admin panel
├── admin-koridor.css       # Style modal koridor
├── api/                    # Endpoint API PHP
├── config/
│   ├── database.php        # Konfigurasi DB (tidak di-commit)
│   └── database.example.php # Contoh konfigurasi
├── database/               # File SQL schema & seed
├── services/               # Service layer PHP
├── utils/                  # Helper/utility functions
└── uploads/                # Foto absensi (tidak di-commit)
```

---

## ⚠️ Penting

> File `config/database.php` dan folder `uploads/` **tidak disertakan** di repository karena berisi data sensitif.
> Gunakan `config/database.example.php` sebagai template.

---

## 📄 Lisensi

Hak cipta © 2025 PT Transportasi Banyumas Raya. Seluruh hak dilindungi.

# Database Setup - Kendaraan Table

## Overview
Dokumen ini berisi instruksi untuk membuat dan mengkonfigurasi tabel `kendaraan` untuk sistem Absensi Transportasi Banyumas.

## Struktur Tabel

### Tabel: `kendaraan`

| Kolom | Tipe | Constraints | Deskripsi |
|-------|------|-------------|-----------|
| `id_kendaraan` | INT UNSIGNED | PRIMARY KEY, AUTO_INCREMENT | ID unik untuk setiap kendaraan |
| `urutan` | INT UNSIGNED | NULLABLE, INDEX | Urutan kendaraan (opsional) |
| `kor_kendaraan` | VARCHAR(50) | NOT NULL, INDEX | Koridor kendaraan (e.g., "Koridor 1", "Koridor 2") |
| `lambung` | VARCHAR(50) | NOT NULL, INDEX | Nomor lambung kendaraan (e.g., "ARM 001", "BUS 123") |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Waktu pembuatan record |
| `updated_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP ON UPDATE | Waktu update terakhir |

### Indexes
- **PRIMARY KEY**: `id_kendaraan`
- **UNIQUE INDEX**: `idx_kendaraan_unique` (`kor_kendaraan`, `lambung`)
- **INDEX**: `idx_urutan` (`urutan`)
- **INDEX**: `idx_kor_kendaraan` (`kor_kendaraan`)

## Cara Setup Database

### Metode 1: Menggunakan phpMyAdmin (Recommended)

1. **Buka phpMyAdmin**
   - Akses: `http://localhost/phpmyadmin`
   - Login dengan kredensial MySQL Anda

2. **Import File SQL**
   - Klik tab "Import" di bagian atas
   - Klik "Choose File" dan pilih: `database/kendaraan_table.sql`
   - Klik "Go" atau "Kirim"
   - Tunggu hingga proses selesai

3. **Verifikasi**
   - Cek di sidebar kiri, harus ada database `absensi_trans_banyumas`
   - Klik database tersebut, harus ada tabel `kendaraan`
   - Klik tabel `kendaraan`, harus ada 8 sample data

### Metode 2: Menggunakan MySQL Command Line

1. **Buka Command Prompt / Terminal**

2. **Login ke MySQL**
   ```bash
   mysql -u root -p
   ```
   (Masukkan password MySQL Anda)

3. **Jalankan File SQL**
   ```bash
   mysql -u root -p < database/kendaraan_table.sql
   ```
   ATAU
   
   Di dalam MySQL prompt:
   ```sql
   source c:/xampp/htdocs/absensi/database/kendaraan_table.sql
   ```

4. **Verifikasi**
   ```sql
   USE absensi_trans_banyumas;
   SHOW TABLES;
   DESCRIBE kendaraan;
   SELECT * FROM kendaraan;
   ```

### Metode 3: Manual SQL Query

1. **Buka phpMyAdmin**

2. **Klik Tab "SQL"**

3. **Copy-Paste Script dari file `kendaraan_table.sql`**

4. **Klik "Go"**

## Konfigurasi Database

### File: `config/database.php`

Pastikan file konfigurasi database sudah benar:

```php
<?php
define('DB_HOST', 'localhost');
define('DB_NAME', 'absensi_trans_banyumas');
define('DB_USER', 'root');
define('DB_PASS', ''); // Ganti dengan password MySQL Anda
?>
```

Jika file `config/database.php` belum ada, buat file baru:

```php
<?php
/**
 * Database Configuration
 * Absensi Transportasi Banyumas
 */

// Database credentials
define('DB_HOST', 'localhost');
define('DB_NAME', 'absensi_trans_banyumas');
define('DB_USER', 'root');
define('DB_PASS', ''); // Ganti dengan password MySQL Anda

// Create connection
try {
    $pdo = new PDO(
        "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4",
        DB_USER,
        DB_PASS,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]
    );
} catch (PDOException $e) {
    die("Database connection failed: " . $e->getMessage());
}
?>
```

## API Endpoint

### Base URL
```
http://localhost/absensi/api/kendaraan.php
```

### Available Endpoints

#### 1. GET - Get All Kendaraan
```
GET /api/kendaraan.php
GET /api/kendaraan.php?page=1&per_page=20
```

**Response:**
```json
{
  "status": "success",
  "message": "Data kendaraan berhasil diambil",
  "data": {
    "data": [...],
    "pagination": {
      "page": 1,
      "per_page": 20,
      "total": 8,
      "total_pages": 1
    }
  }
}
```

#### 2. GET - Get Single Kendaraan
```
GET /api/kendaraan.php/1
```

**Response:**
```json
{
  "status": "success",
  "message": "Data kendaraan ditemukan",
  "data": {
    "id_kendaraan": 1,
    "urutan": 1,
    "kor_kendaraan": "Koridor 1",
    "lambung": "ARM 001",
    "created_at": "2026-04-14 10:00:00",
    "updated_at": "2026-04-14 10:00:00"
  }
}
```

#### 3. POST - Create Kendaraan
```
POST /api/kendaraan.php
Content-Type: application/json

{
  "urutan": 9,
  "kor_kendaraan": "Koridor 6",
  "lambung": "ARM 601"
}
```

**Response:**
```json
{
  "status": "success",
  "message": "Data kendaraan berhasil ditambahkan",
  "data": {
    "id_kendaraan": 9,
    "urutan": 9,
    "kor_kendaraan": "Koridor 6",
    "lambung": "ARM 601"
  }
}
```

#### 4. PUT - Update Kendaraan
```
PUT /api/kendaraan.php/1
Content-Type: application/json
X-HTTP-Method-Override: PUT

{
  "urutan": 1,
  "kor_kendaraan": "Koridor 1 Updated",
  "lambung": "ARM 001"
}
```

**Response:**
```json
{
  "status": "success",
  "message": "Data kendaraan berhasil diperbarui",
  "data": {
    "id_kendaraan": 1,
    "urutan": 1,
    "kor_kendaraan": "Koridor 1 Updated",
    "lambung": "ARM 001"
  }
}
```

#### 5. DELETE - Delete Kendaraan
```
DELETE /api/kendaraan.php/1
X-HTTP-Method-Override: DELETE
```

**Response:**
```json
{
  "status": "success",
  "message": "Kendaraan \"ARM 001\" berhasil dihapus",
  "data": null
}
```

## Sample Data

Tabel sudah terisi dengan 8 sample data:

| ID | Urutan | Kor Kendaraan | Lambung |
|----|--------|---------------|---------|
| 1 | 1 | Koridor 1 | ARM 001 |
| 2 | 2 | Koridor 1 | ARM 002 |
| 3 | 3 | Koridor 2 | BUS 201 |
| 4 | 4 | Koridor 2 | BUS 202 |
| 5 | 5 | Koridor 3 | ARM 301 |
| 6 | 6 | Koridor 3 | BUS 302 |
| 7 | 7 | Koridor 4 | ARM 401 |
| 8 | 8 | Koridor 5 | BUS 501 |

## Troubleshooting

### Error: "Database connection failed"
- Pastikan MySQL service sudah running
- Cek kredensial di `config/database.php`
- Pastikan database `absensi_trans_banyumas` sudah dibuat

### Error: "Table 'kendaraan' doesn't exist"
- Jalankan ulang file `database/kendaraan_table.sql`
- Cek apakah SQL sudah dieksekusi dengan benar

### Error: "Duplicate entry"
- Kombinasi `kor_kendaraan` dan `lambung` harus unik
- Ubah salah satu nilai sebelum menyimpan

### Error: "Access denied for user"
- Pastikan user MySQL memiliki akses ke database
- Cek username dan password di `config/database.php`

## File Structure

```
absensi/
├── database/
│   └── kendaraan_table.sql          # SQL script untuk membuat tabel
├── api/
│   └── kendaraan.php                # API endpoint untuk CRUD kendaraan
├── config/
│   └── database.php                 # Konfigurasi database (buat jika belum ada)
├── admin.html                       # Frontend UI
└── admin.js                         # Frontend JavaScript
```

## Testing

Untuk test API, Anda bisa menggunakan:

1. **Browser** (untuk GET request)
   ```
   http://localhost/absensi/api/kendaraan.php
   ```

2. **Postman** (untuk semua HTTP method)
   - Import collection atau buat request manual
   - Set header: `Content-Type: application/json`

3. **cURL** (Command Line)
   ```bash
   # GET all
   curl http://localhost/absensi/api/kendaraan.php
   
   # POST
   curl -X POST http://localhost/absensi/api/kendaraan.php \
     -H "Content-Type: application/json" \
     -d '{"urutan":9,"kor_kendaraan":"Koridor 6","lambung":"ARM 601"}'
   
   # PUT
   curl -X PUT http://localhost/absensi/api/kendaraan.php/1 \
     -H "Content-Type: application/json" \
     -H "X-HTTP-Method-Override: PUT" \
     -d '{"urutan":1,"kor_kendaraan":"Koridor 1","lambung":"ARM 001"}'
   
   # DELETE
   curl -X DELETE http://localhost/absensi/api/kendaraan.php/1 \
     -H "X-HTTP-Method-Override: DELETE"
   ```

## Notes

- ✅ Tabel menggunakan InnoDB engine untuk support transactions
- ✅ Charset utf8mb4 untuk support emoji dan karakter special
- ✅ Timestamps otomatis untuk tracking created_at dan updated_at
- ✅ Unique constraint untuk mencegah duplikasi data
- ✅ Indexes untuk optimasi query performance
- ✅ Prepared statements untuk mencegah SQL injection

## Support

Jika ada pertanyaan atau masalah, silakan hubungi developer atau buat issue di repository.

---

**Created**: 2026-04-14  
**Version**: 2.0.0  
**Last Updated**: 2026-04-14

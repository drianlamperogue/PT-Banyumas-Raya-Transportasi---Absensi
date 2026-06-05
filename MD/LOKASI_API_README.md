# Lokasi Absensi API Documentation

API untuk mengelola tabel lokasi absensi (`lokasi_absensi`).

## Base URL
```
/api/lokasi.php
```

## Authentication
Tidak diperlukan untuk endpoint ini.

---

## Endpoints

### 1. Get All Locations
**Method:** `GET`  
**URL:** `/api/lokasi.php`

**Response:**
```json
{
    "status": "success",
    "message": "Daftar lokasi berhasil diambil",
    "data": [
        {
            "id_lokasi": 1,
            "nama_lokasi": "Pool A",
            "latitude": -6.200000,
            "longitude": 106.816666,
            "radius_meter": 100,
            "alamat": "Jl. Contoh No. 1",
            "keterangan": "Lokasi utama"
        }
    ]
}
```

---

### 2. Get Single Location
**Method:** `GET`  
**URL:** `/api/lokasi.php/{id}`

**Example:**
```
GET /api/lokasi.php/1
```

**Response:**
```json
{
    "status": "success",
    "message": "Detail lokasi berhasil diambil",
    "data": {
        "id_lokasi": 1,
        "nama_lokasi": "Pool A",
        "latitude": -6.200000,
        "longitude": 106.816666,
        "radius_meter": 100,
        "alamat": "Jl. Contoh No. 1",
        "keterangan": "Lokasi utama"
    }
}
```

**Error (404):**
```json
{
    "status": "error",
    "message": "Lokasi tidak ditemukan"
}
```

---

### 3. Create New Location
**Method:** `POST`  
**URL:** `/api/lokasi.php`

**Content-Type:** `application/json` atau `application/x-www-form-urlencoded`

**Request Body:**
```json
{
    "nama_lokasi": "Pool B",
    "latitude": -6.210000,
    "longitude": 106.820000,
    "radius_meter": 150,
    "alamat": "Jl. Contoh No. 2",
    "keterangan": "Lokasi sekunder"
}
```

**Required Fields:**
- `nama_lokasi` (string): Nama lokasi (harus unik)
- `latitude` (float): -90 sampai 90
- `longitude` (float): -180 sampai 180
- `radius_meter` (float): Harus > 0

**Optional Fields:**
- `alamat` (string): Alamat lengkap
- `keterangan` (string): Keterangan tambahan

**Response (201):**
```json
{
    "status": "success",
    "message": "Lokasi berhasil ditambahkan",
    "data": {
        "id_lokasi": 2,
        "nama_lokasi": "Pool B"
    }
}
```

**Error (400 - Validation):**
```json
{
    "status": "error",
    "message": "Field wajib tidak lengkap: nama_lokasi, latitude"
}
```

**Error (409 - Duplicate):**
```json
{
    "status": "error",
    "message": "Nama lokasi sudah ada"
}
```

---

### 4. Update Location
**Method:** `PUT`  
**URL:** `/api/lokasi.php/{id}`

**Example:**
```
PUT /api/lokasi.php/1
```

**Request Body:**
```json
{
    "nama_lokasi": "Pool A - Updated",
    "radius_meter": 200
}
```

**Note:** Hanya field yang dikirim akan diupdate (partial update).

**Response (200):**
```json
{
    "status": "success",
    "message": "Lokasi berhasil diperbarui",
    "data": {
        "id_lokasi": 1
    }
}
```

**Error (404):**
```json
{
    "status": "error",
    "message": "Lokasi tidak ditemukan"
}
```

**Error (400):**
```json
{
    "status": "error",
    "message": "Tidak ada data yang diubah"
}
```

---

### 5. Delete Location
**Method:** `DELETE`  
**URL:** `/api/lokasi.php/{id}`

**Example:**
```
DELETE /api/lokasi.php/1
```

**Response (200):**
```json
{
    "status": "success",
    "message": "Lokasi berhasil dihapus",
    "data": {
        "id_lokasi": 1
    }
}
```

**Error (404):**
```json
{
    "status": "error",
    "message": "Lokasi tidak ditemukan"
}
```

**Error (409 - In Use):**
```json
{
    "status": "error",
    "message": "Lokasi masih digunakan dalam data absensi"
}
```

---

## Error Responses

### 405 Method Not Allowed
```json
{
    "status": "error",
    "message": "Method tidak diizinkan"
}
```

### 500 Server Error
```json
{
    "status": "error",
    "message": "Terjadi kesalahan pada server"
}
```

---

## Usage Examples

### JavaScript (Fetch API)

**Get All Locations:**
```javascript
fetch('/api/lokasi.php')
    .then(res => res.json())
    .then(data => console.log(data));
```

**Create Location:**
```javascript
fetch('/api/lokasi.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
        nama_lokasi: 'Pool C',
        latitude: -6.220000,
        longitude: 106.830000,
        radius_meter: 120,
        alamat: 'Jl. Baru No. 3'
    })
})
.then(res => res.json())
.then(data => console.log(data));
```

**Update Location:**
```javascript
fetch('/api/lokasi.php/1', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
        radius_meter: 250
    })
})
.then(res => res.json())
.then(data => console.log(data));
```

**Delete Location:**
```javascript
fetch('/api/lokasi.php/1', {
    method: 'DELETE'
})
.then(res => res.json())
.then(data => console.log(data));
```

---

## Database Schema

```sql
CREATE TABLE lokasi_absensi (
    id_lokasi INT AUTO_INCREMENT PRIMARY KEY,
    nama_lokasi VARCHAR(100) NOT NULL UNIQUE,
    latitude DECIMAL(10, 7) NOT NULL,
    longitude DECIMAL(10, 7) NOT NULL,
    radius_meter INT NOT NULL,
    alamat TEXT,
    keterangan TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

---

## Architecture Notes

### Clean Code Principles
- **Single Responsibility**: Setiap handler function hanya menangani satu HTTP method
- **DRY**: Validasi dan response logic di-reuse melalui helper functions
- **Separation of Concerns**: Business logic terpisah dari response formatting
- **Clear Naming**: Nama function dan variabel deskriptif

### Scalability Features
- **Prepared Statements**: Mencegah SQL injection
- **Dynamic Updates**: PUT handler hanya update field yang dikirim
- **Validation Layer**: Input validation sebelum database operations
- **Foreign Key Checks**: Prevents deletion of locations in use
- **Consistent Response Format**: Easy to parse and handle in frontend

### Future Enhancements
- Add pagination for large datasets
- Add search/filter query parameters
- Add authentication middleware
- Add rate limiting
- Add caching headers
- Add geospatial queries for nearby locations

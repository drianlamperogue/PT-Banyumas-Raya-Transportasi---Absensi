# Kendaraan API Documentation

## Base URL
```
http://localhost:3308/absensi/api/kendaraan
```

## Table Structure

The `kendaraan` table stores vehicle information with the following fields:
- `id_kendaraan` (INT, PK, Auto Increment)
- `nomor_polisi` (VARCHAR 20, UNIQUE) - License plate number
- `nama_kendaraan` (VARCHAR 100) - Vehicle name
- `jenis` (VARCHAR 50) - Vehicle type (e.g., Bus, Minibus, Truck)
- `merk` (VARCHAR 50) - Brand/manufacturer
- `tahun` (YEAR) - Manufacturing year
- `warna` (VARCHAR 30) - Color
- `kapasitas` (INT) - Passenger capacity
- `status_aktif` (TINYINT 1) - Active status (1 = active, 0 = inactive)
- `keterangan` (TEXT) - Additional notes
- `created_at` (TIMESTAMP)
- `updated_at` (TIMESTAMP)

---

## API Endpoints

### 1. Get All Vehicles (List)

**Endpoint:** `GET /api/kendaraan`

**Description:** Retrieve a paginated list of all vehicles with optional filtering.

**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `search` | string | No | Search by nomor_polisi, nama_kendaraan, or jenis |
| `jenis` | string | No | Filter by vehicle type (e.g., "Bus", "Minibus") |
| `status_aktif` | int | No | Filter by active status (0 or 1) |
| `page` | int | No | Page number (default: 1) |
| `per_page` | int | No | Items per page (default: 20, min: 10, max: 100) |

**Example Request:**
```http
GET /absensi/api/kendaraan?search=Bus&status_aktif=1&page=1&per_page=10
```

**Example Response (200 OK):**
```json
{
    "status": "success",
    "message": "Daftar kendaraan berhasil diambil",
    "data": {
        "data": [
            {
                "id_kendaraan": 1,
                "nomor_polisi": "AB1234CD",
                "nama_kendaraan": "Bus Raya 1",
                "jenis": "Bus",
                "merk": "Mercedes-Benz",
                "tahun": 2020,
                "warna": "Biru",
                "kapasitas": 50,
                "status_aktif": true,
                "keterangan": "Bus untuk koridor 1",
                "created_at": "2026-04-14 10:00:00",
                "updated_at": "2026-04-14 10:00:00"
            }
        ],
        "pagination": {
            "page": 1,
            "per_page": 10,
            "total": 1,
            "total_pages": 1
        }
    }
}
```

---

### 2. Get Vehicle Detail

**Endpoint:** `GET /api/kendaraan/{id}`

**Description:** Retrieve details of a specific vehicle by ID.

**Example Request:**
```http
GET /absensi/api/kendaraan/1
```

**Example Response (200 OK):**
```json
{
    "status": "success",
    "message": "Detail kendaraan berhasil diambil",
    "data": {
        "id_kendaraan": 1,
        "nomor_polisi": "AB1234CD",
        "nama_kendaraan": "Bus Raya 1",
        "jenis": "Bus",
        "merk": "Mercedes-Benz",
        "tahun": 2020,
        "warna": "Biru",
        "kapasitas": 50,
        "status_aktif": true,
        "keterangan": "Bus untuk koridor 1",
        "created_at": "2026-04-14 10:00:00",
        "updated_at": "2026-04-14 10:00:00"
    }
}
```

**Error Response (404 Not Found):**
```json
{
    "status": "error",
    "message": "Kendaraan tidak ditemukan"
}
```

---

### 3. Create Vehicle

**Endpoint:** `POST /api/kendaraan`

**Description:** Create a new vehicle record.

**Request Headers:**
```
Content-Type: application/json
```

**Request Body:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `nomor_polisi` | string | Yes | License plate (1-20 chars, unique) |
| `nama_kendaraan` | string | Yes | Vehicle name (1-100 chars) |
| `jenis` | string | Yes | Vehicle type (1-50 chars) |
| `merk` | string | No | Brand/manufacturer |
| `tahun` | int | No | Manufacturing year (1900-current+1) |
| `warna` | string | No | Color |
| `kapasitas` | int | No | Passenger capacity (1-1000) |
| `status_aktif` | int | No | Active status (0 or 1, default: 1) |
| `keterangan` | string | No | Additional notes |

**Example Request:**
```json
{
    "nomor_polisi": "B5678XY",
    "nama_kendaraan": "Bus Raya 2",
    "jenis": "Bus",
    "merk": "Scania",
    "tahun": 2021,
    "warna": "Merah",
    "kapasitas": 45,
    "status_aktif": 1,
    "keterangan": "Bus untuk koridor 2"
}
```

**Example Response (201 Created):**
```json
{
    "status": "success",
    "message": "Kendaraan berhasil ditambahkan",
    "data": {
        "id_kendaraan": 2,
        "nomor_polisi": "B5678XY",
        "nama_kendaraan": "Bus Raya 2"
    }
}
```

**Error Response (409 Conflict):**
```json
{
    "status": "error",
    "message": "Nomor polisi sudah terdaftar"
}
```

**Error Response (400 Bad Request):**
```json
{
    "status": "error",
    "message": "Field wajib tidak lengkap: nomor_polisi, nama_kendaraan, jenis"
}
```

---

### 4. Update Vehicle

**Endpoint:** `PUT /api/kendaraan/{id}` or `PATCH /api/kendaraan/{id}`

**Description:** Update an existing vehicle record. Only provided fields will be updated.

**Request Headers:**
```
Content-Type: application/json
```

**Request Body:** (All fields optional)
| Field | Type | Description |
|-------|------|-------------|
| `nomor_polisi` | string | License plate (must be unique) |
| `nama_kendaraan` | string | Vehicle name |
| `jenis` | string | Vehicle type |
| `merk` | string | Brand/manufacturer |
| `tahun` | int | Manufacturing year |
| `warna` | string | Color |
| `kapasitas` | int | Passenger capacity |
| `status_aktif` | int | Active status (0 or 1) |
| `keterangan` | string | Additional notes |

**Example Request:**
```json
{
    "warna": "Hitam",
    "kapasitas": 40
}
```

**Example Response (200 OK):**
```json
{
    "status": "success",
    "message": "Kendaraan berhasil diperbarui",
    "data": {
        "id_kendaraan": 2
    }
}
```

**Error Response (404 Not Found):**
```json
{
    "status": "error",
    "message": "Kendaraan tidak ditemukan"
}
```

**Error Response (400 Bad Request):**
```json
{
    "status": "error",
    "message": "Tidak ada data yang diubah"
}
```

---

### 5. Delete Vehicle

**Endpoint:** `DELETE /api/kendaraan/{id}`

**Description:** Delete a vehicle record by ID.

**Example Request:**
```http
DELETE /absensi/api/kendaraan/2
```

**Example Response (200 OK):**
```json
{
    "status": "success",
    "message": "Kendaraan berhasil dihapus",
    "data": {
        "id_kendaraan": 2
    }
}
```

**Error Response (404 Not Found):**
```json
{
    "status": "error",
    "message": "Kendaraan tidak ditemukan"
}
```

**Error Response (409 Conflict):**
```json
{
    "status": "error",
    "message": "Kendaraan masih digunakan dalam data lain. Nonaktifkan kendaraan sebagai alternatif."
}
```

---

### 6. Method Not Allowed

**Description:** Returned when an unsupported HTTP method is used.

**Example Response (405 Method Not Allowed):**
```json
{
    "status": "error",
    "message": "Method tidak diizinkan"
}
```
Header: `Allow: GET, POST, PUT, DELETE`

---

## Error Codes

| HTTP Code | Meaning | Example |
|-----------|---------|---------|
| 200 | Success | GET, PUT, DELETE operations |
| 201 | Created | POST (create) operation |
| 400 | Bad Request | Validation errors, missing required fields |
| 404 | Not Found | Resource doesn't exist |
| 405 | Method Not Allowed | Invalid HTTP method |
| 409 | Conflict | Duplicate entry (e.g., nomor_polisi already exists) |
| 500 | Internal Server Error | Server-side error |

---

## Usage Examples

### JavaScript (Fetch API)

#### Get All Vehicles
```javascript
const response = await fetch('http://localhost:3308/absensi/api/kendaraan?page=1&per_page=10');
const data = await response.json();
console.log(data);
```

#### Create Vehicle
```javascript
const response = await fetch('http://localhost:3308/absensi/api/kendaraan', {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json'
    },
    body: JSON.stringify({
        nomor_polisi: 'D9012JK',
        nama_kendaraan: 'Minibus 1',
        jenis: 'Minibus',
        merk: 'Toyota HiAce',
        tahun: 2019,
        warna: 'Putih',
        kapasitas: 15,
        status_aktif: 1
    })
});
const data = await response.json();
```

#### Update Vehicle
```javascript
const response = await fetch('http://localhost:3308/absensi/api/kendaraan/1', {
    method: 'PUT',
    headers: {
        'Content-Type': 'application/json'
    },
    body: JSON.stringify({
        status_aktif: 0
    })
});
```

#### Delete Vehicle
```javascript
const response = await fetch('http://localhost:3308/absensi/api/kendaraan/1', {
    method: 'DELETE'
});
const data = await response.json();
```

---

## Database Setup

Before using the API, run the migration to create the table:

```sql
-- Execute this SQL in your database
CREATE TABLE IF NOT EXISTS kendaraan (
    id_kendaraan INT AUTO_INCREMENT PRIMARY KEY,
    nomor_polisi VARCHAR(20) NOT NULL UNIQUE,
    nama_kendaraan VARCHAR(100) NOT NULL,
    jenis VARCHAR(50) NOT NULL,
    merk VARCHAR(50) DEFAULT '',
    tahun YEAR NULL,
    warna VARCHAR(30) DEFAULT '',
    kapasitas INT NULL COMMENT 'Kapasitas penumpang',
    status_aktif TINYINT(1) DEFAULT 1 COMMENT '1 = aktif, 0 = nonaktif',
    keterangan TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_nomor_polisi (nomor_polisi),
    INDEX idx_nama (nama_kendaraan),
    INDEX idx_jenis (jenis),
    INDEX idx_status (status_aktif)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

Or use the migration file:
```bash
mysql -u root -p absensi_db < database/migrations/002_create_kendaraan_table.sql
```

---

## Notes

1. **Validation Rules:**
   - `nomor_polisi`: Must match Indonesian license plate format (e.g., AB1234CD, B1234XYZ)
   - `tahun`: Must be between 1900 and current year + 1
   - `kapasitas`: Must be between 1 and 1000

2. **Unique Constraints:**
   - `nomor_polisi` must be unique across all vehicles

3. **Soft Delete Alternative:**
   - Instead of deleting, consider setting `status_aktif = 0` to maintain historical data

4. **Extensibility:**
   - The `isKendaraanInUse()` function can be extended to check foreign key relationships
   - Add more query parameters as needed (e.g., filter by tahun, merk, etc.)

5. **Security:**
   - All queries use prepared statements (SQL injection prevention)
   - Input sanitization via `sanitizeString()` helper
   - Consider adding authentication middleware for production use

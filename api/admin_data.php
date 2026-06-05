<?php
require_once '../config/database.php';

// Fitur Auto Checkout
$auto_checkout_sql = "UPDATE absensi 
    SET waktu_keluar = ADDTIME(waktu_masuk, '08:00:00'), 
        foto_keluar = ''
    WHERE waktu_keluar IS NULL 
    AND CAST(CONCAT(tanggal, ' ', waktu_masuk) AS DATETIME) <= DATE_SUB(NOW(), INTERVAL 8 HOUR)";
$conn->query($auto_checkout_sql);

$tanggal = $_GET['tanggal'] ?? date('Y-m-d');

// Memanggil kolom 'a.keterangan' dari database
$query = "
    SELECT 
        a.id_absensi,
        a.id_karyawan,
        k.nama_karyawan,
        k.departemen,
        a.shift,
        a.koridor,
        COALESCE(ko.nama_koridor, a.koridor) AS koridor_nama,
        a.no_bis,
        a.waktu_masuk,
        a.waktu_keluar,
        l.nama_lokasi as lokasi_masuk,
        a.status,
        a.foto_masuk,
        a.foto_keluar,
        a.is_lembur,
        a.keterangan
    FROM absensi a
    LEFT JOIN karyawan k ON a.id_karyawan = k.id_karyawan
    LEFT JOIN koridor ko ON a.koridor COLLATE utf8mb4_unicode_ci = ko.kode_koridor
    LEFT JOIN lokasi_absensi l ON a.id_lokasi_masuk = l.id_lokasi
    WHERE a.tanggal = ?
    ORDER BY a.waktu_masuk ASC
";

$stmt = $conn->prepare($query);
$stmt->bind_param("s", $tanggal);
$stmt->execute();
$result = $stmt->get_result();

$data = [];
while ($row = $result->fetch_assoc()) {
    $data[] = $row;
}

echo json_encode(['status' => 'success', 'data' => $data]);

$stmt->close();
$conn->close();
?>
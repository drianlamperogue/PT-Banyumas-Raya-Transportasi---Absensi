<?php
require_once '../config/database.php';

$tanggal = $_GET['tanggal'] ?? date('Y-m-d');

header("Content-Type: application/vnd-ms-excel");
header("Content-Disposition: attachment; filename=Laporan_Absensi_PT_Banyumas_Raya_" . $tanggal . ".xls");
header("Pragma: no-cache");
header("Expires: 0");

$query = "
    SELECT 
        a.id_karyawan,
        k.nama_karyawan,
        k.departemen,
        a.shift,
        a.koridor,
        a.no_bis,
        a.waktu_masuk,
        a.waktu_keluar,
        l.nama_lokasi as lokasi_masuk,
        a.status,
        a.is_lembur,
        a.keterangan
    FROM absensi a
    LEFT JOIN karyawan k ON a.id_karyawan = k.id_karyawan
    LEFT JOIN lokasi_absensi l ON a.id_lokasi_masuk = l.id_lokasi
    WHERE a.tanggal = ?
    ORDER BY a.waktu_masuk ASC
";

$stmt = $conn->prepare($query);

if (!$stmt) {
    die("Gagal mempersiapkan data dari database.");
}

$stmt->bind_param("s", $tanggal);
$stmt->execute();
$result = $stmt->get_result();
?>

<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
</head>
<body>
    <h2 style="text-align: center;">Laporan Absensi Operasional PT Transportasi Banyumas Raya</h2>
    <h3 style="text-align: center;">Tanggal: <?php echo date('d-m-Y', strtotime($tanggal)); ?></h3>
    
    <table border="1" cellpadding="5" cellspacing="0">
        <thead>
            <tr style="background-color: #D32F2F; color: white;">
                <th>No</th>
                <th>ID Karyawan</th>
                <th>Nama Driver/Karyawan</th>
                <th>Departemen</th>
                <th>Shift Tugas</th>
                <th>Koridor & Armada</th>
                <th>Jam Masuk</th>
                <th>Jam Keluar</th>
                <th>Lokasi Absensi</th>
                <th>Keterangan Tambahan</th> </tr>
        </thead>
        <tbody>
            <?php
            $no = 1;
            if ($result->num_rows > 0) {
                while ($row = $result->fetch_assoc()) {
                    
                    $shift_text = $row['shift'];
                    if ($row['is_lembur'] == 1) {
                        $labelExtra = ($row['shift'] == 'Longshift') ? 'LONGSHIFT' : 'LEMBUR';
                        $shift_text .= " (" . $labelExtra . ")";
                    }

                    $koridor_armada = "-";
                    if (!empty($row['koridor'])) {
                        $koridor_armada = $row['koridor'] . " / " . $row['no_bis'];
                    }

                    $jam_keluar = $row['waktu_keluar'] ? $row['waktu_keluar'] : "-";
                    $keterangan = $row['keterangan'] ? $row['keterangan'] : "-";

                    echo "<tr>";
                    echo "<td>" . $no++ . "</td>";
                    echo "<td>" . $row['id_karyawan'] . "</td>";
                    echo "<td>" . $row['nama_karyawan'] . "</td>";
                    echo "<td>" . ($row['departemen'] ? $row['departemen'] : "-") . "</td>";
                    echo "<td>" . $shift_text . "</td>";
                    echo "<td>" . $koridor_armada . "</td>";
                    echo "<td>" . $row['waktu_masuk'] . "</td>";
                    echo "<td>" . $jam_keluar . "</td>";
                    echo "<td>" . $row['lokasi_masuk'] . "</td>";
                    echo "<td>" . $keterangan . "</td>";
                    echo "</tr>";
                }
            } else {
                echo "<tr><td colspan='10' style='text-align: center;'>Tidak ada data absensi pada tanggal ini.</td></tr>";
            }
            ?>
        </tbody>
    </table>
</body>
</html>
<?php
$stmt->close();
$conn->close();
?>
<?php
function hitungJarak($lat1, $lon1, $lat2, $lon2) {
    $R = 6371000;
    $phi1 = deg2rad($lat1);
    $phi2 = deg2rad($lat2);
    $deltaPhi = deg2rad($lat2 - $lat1);
    $deltaLambda = deg2rad($lon2 - $lon1);

    $a = sin($deltaPhi/2) * sin($deltaPhi/2) +
         cos($phi1) * cos($phi2) *
         sin($deltaLambda/2) * sin($deltaLambda/2);
    $c = 2 * atan2(sqrt($a), sqrt(1-$a));

    return $R * $c;
}

function cekLokasiValid($conn, $latUser, $lonUser) {
    $result = $conn->query("SELECT * FROM lokasi_absensi");
    
    while($lokasi = $result->fetch_assoc()) {
        $jarak = hitungJarak($latUser, $lonUser, $lokasi['latitude'], $lokasi['longitude']);
        
        if ($jarak <= $lokasi['radius_meter']) {
            return [
                'valid' => true,
                'id_lokasi' => $lokasi['id_lokasi'],
                'nama' => $lokasi['nama_lokasi'],
                'jarak' => round($jarak)
            ];
        }
    }
    return ['valid' => false, 'jarak' => null];
}
?>
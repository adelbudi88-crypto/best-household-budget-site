// KeluargaRapi — data anggaran keluarga Santoso, November 2026.
// Semua angka adalah data contoh keluarga Indonesia yang realistis dan
// konsisten satu sama lain: total per kategori = jumlah transaksinya,
// total keluar + tabungan = pemasukan − sisa. Angka dihitung ulang oleh
// app.js saat render, jadi tabel, grafik, dan KPI tidak pernah bertentangan.
'use strict';

window.KR_DATA = {
  family: {
    name: 'Keluarga Santoso',
    city: 'Banjarnegara, Jawa Tengah',
    monthLabel: 'November 2026',
    monthKey: '2026-11',
    members: 4,
  },

  // Pemasukan bulan ini (diterima, bukan janji).
  income: [
    { id: 'inc-1', source: 'Gaji Ayah Budi — PT Sinar Pangan', date: '2026-11-01', amount: 8750000, note: 'Gaji pokok + tunjangan makan' },
    { id: 'inc-2', source: 'Gaji Ibu Sari — Guru honorer SDN 2', date: '2026-11-01', amount: 4250000, note: 'Gaji + tunjangan sertifikasi' },
    { id: 'inc-3', source: 'Jualan online Ibu — keripik & frozen food', date: '2026-11-15', amount: 1380000, note: 'Laba bersih 42 pesanan' },
  ],

  // Amplop anggaran: budget vs terpakai dihitung dari transaksi di bawah.
  // status: aman (<80%), waspada (80–100%), habis (>100% atau 0 sisa).
  envelopes: [
    { id: 'belanja',   name: 'Belanja Harian',        icon: '🧺', budget: 3800000, color: '#15803d', note: 'Pasar, supermarket, beras & lauk' },
    { id: 'listrik',   name: 'Listrik & Air',         icon: '💡', budget: 700000,  color: '#b45309', note: 'Token PLN + PDAM' },
    { id: 'transport', name: 'Transport & Bensin',    icon: '🛵', budget: 900000,  color: '#0369a1', note: 'Pertalite, parkir, tol, ojek' },
    { id: 'sekolah',   name: 'Sekolah Anak',          icon: '🎒', budget: 1450000, color: '#7c3aed', note: 'SPP Dimas & Putri + les' },
    { id: 'cicilan',   name: 'Cicilan Motor',         icon: '🏍️', budget: 1125000, color: '#be185d', note: 'Honda Beat, tenor 35 bln, sisa 11 bln' },
    { id: 'jajan',     name: 'Makan di Luar & Jajan', icon: '🍜', budget: 600000,  color: '#c2410c', note: 'Warteg, bakso, jajan anak' },
    { id: 'kesehatan', name: 'Kesehatan',             icon: '💊', budget: 500000,  color: '#0f766e', note: 'Apotek, dokter, vitamin' },
    { id: 'hiburan',   name: 'Hiburan & Langganan',   icon: '📺', budget: 350000,  color: '#4d7c0f', note: 'Internet, Netflix, Spotify' },
    { id: 'pakaian',   name: 'Pakaian & Keperluan',   icon: '👕', budget: 400000,  color: '#475569', note: 'Belum dipakai bulan ini' },
  ],

  // Jatah uang saku per anggota — pelacakan terpisah dari amplop.
  members: [
    { id: 'ayah',  name: 'Ayah Budi',  role: 'Kepala keluarga',  allowance: 1200000, spent: 986400,  note: 'Bensin, makan siang, kopi' },
    { id: 'ibu',   name: 'Ibu Sari',   role: 'Ibu rumah tangga', allowance: 1500000, spent: 1124700, note: 'Pasar harian & modal jualan' },
    { id: 'dimas', name: 'Dimas',      role: 'Anak · kelas 5 SD', allowance: 400000,  spent: 312500,  note: 'Jajan sekolah & les' },
    { id: 'putri', name: 'Putri',      role: 'Anak · kelas 2 SMP', allowance: 350000,  spent: 198000,  note: 'Jajan & alat tulis' },
  ],

  // Target tabungan bernama. progress = saved / target.
  goals: [
    { id: 'umroh',   name: 'Tabungan Umroh',      icon: '🕋', target: 45000000, saved: 18450000, monthly: 1500000, note: 'Berangkat berdua, 2028' },
    { id: 'rumah',   name: 'DP Rumah',            icon: '🏠', target: 60000000, saved: 27350000, monthly: 2000000, note: 'Rumah type 36 di pinggir kota' },
    { id: 'sekolah', name: 'Dana Sekolah Dimas',  icon: '🎓', target: 12000000, saved: 8920000,  monthly: 700000,  note: 'Masuk SMP favorit 2027' },
    { id: 'darurat', name: 'Dana Darurat',        icon: '🛟', target: 56633160, saved: 12600000, monthly: 0, note: 'Diisi dari sisa bebas tiap akhir bulan' },
  ],

  // Pengeluaran bulanan 6 bulan terakhir (belanja + cicilan, tanpa tabungan).
  // November masih berjalan s.d. 26 Nov — karena itu lebih rendah.
  monthly: [
    { key: '2026-06', label: 'Jun', spent: 9318400,  income: 14120000 },
    { key: '2026-07', label: 'Jul', spent: 9764200,  income: 14380000 },
    { key: '2026-08', label: 'Agu', spent: 9102500,  income: 14180000 },
    { key: '2026-09', label: 'Sep', spent: 9587900,  income: 14380000 },
    { key: '2026-10', label: 'Okt', spent: 9421300,  income: 14380000 },
    { key: '2026-11', label: 'Nov', spent: 8694190,  income: 14380000, partial: true },
  ],

  // Transaksi November 2026 — sumber kebenaran untuk semua total kategori.
  transactions: [
    { id: 't01', date: '2026-11-01', desc: 'Pasar Minggu — sayur & buah', cat: 'belanja', member: 'ibu', amount: 184500 },
    { id: 't02', date: '2026-11-01', desc: 'Gaji Ayah masuk (pemasukan)', cat: 'income', member: 'ayah', amount: 8750000 },
    { id: 't03', date: '2026-11-01', desc: 'Gaji Ibu masuk (pemasukan)', cat: 'income', member: 'ibu', amount: 4250000 },
    { id: 't04', date: '2026-11-02', desc: 'Indomaret — beras 5 kg + minyak', cat: 'belanja', member: 'ibu', amount: 168000 },
    { id: 't05', date: '2026-11-02', desc: 'Pertalite motor Ayah', cat: 'transport', member: 'ayah', amount: 150000 },
    { id: 't06', date: '2026-11-03', desc: 'Token PLN 200 kWh', cat: 'listrik', member: 'ayah', amount: 350000 },
    { id: 't07', date: '2026-11-03', desc: 'Warteg makan siang Ayah', cat: 'jajan', member: 'ayah', amount: 45000 },
    { id: 't08', date: '2026-11-04', desc: 'Pasar — ayam & ikan', cat: 'belanja', member: 'ibu', amount: 212300 },
    { id: 't09', date: '2026-11-05', desc: 'SPP Dimas (SDN 2)', cat: 'sekolah', member: 'dimas', amount: 650000 },
    { id: 't10', date: '2026-11-05', desc: 'SPP Putri (SMPN 1)', cat: 'sekolah', member: 'putri', amount: 550000 },
    { id: 't11', date: '2026-11-05', desc: 'Super Indo — belanja mingguan', cat: 'belanja', member: 'ibu', amount: 486700 },
    { id: 't12', date: '2026-11-06', desc: 'Bakso malam keluarga', cat: 'jajan', member: 'ayah', amount: 62000 },
    { id: 't13', date: '2026-11-07', desc: 'Tagihan PDAM', cat: 'listrik', member: 'ayah', amount: 128400 },
    { id: 't14', date: '2026-11-08', desc: 'Cicilan motor Honda Beat', cat: 'cicilan', member: 'ayah', amount: 1125000 },
    { id: 't15', date: '2026-11-08', desc: 'Pasar — sayur & telur', cat: 'belanja', member: 'ibu', amount: 176200 },
    { id: 't16', date: '2026-11-09', desc: 'Pertalite motor Ayah', cat: 'transport', member: 'ayah', amount: 150000 },
    { id: 't17', date: '2026-11-09', desc: 'Tukang sayur keliling', cat: 'belanja', member: 'ibu', amount: 84000 },
    { id: 't18', date: '2026-11-10', desc: 'Les matematika Dimas', cat: 'sekolah', member: 'dimas', amount: 250000 },
    { id: 't19', date: '2026-11-10', desc: 'Apotek — vitamin & obat flu', cat: 'kesehatan', member: 'ibu', amount: 86400 },
    { id: 't20', date: '2026-11-11', desc: 'Super Indo — belanja mingguan', cat: 'belanja', member: 'ibu', amount: 512400 },
    { id: 't21', date: '2026-11-12', desc: 'KFC makan keluarga', cat: 'jajan', member: 'ayah', amount: 187500 },
    { id: 't22', date: '2026-11-13', desc: 'Pasar — daging & ikan', cat: 'belanja', member: 'ibu', amount: 238900 },
    { id: 't23', date: '2026-11-14', desc: 'Jajan sekolah Dimas (seminggu)', cat: 'jajan', member: 'dimas', amount: 38000 },
    { id: 't24', date: '2026-11-15', desc: 'Laba jualan online Ibu masuk', cat: 'income', member: 'ibu', amount: 1380000 },
    { id: 't25', date: '2026-11-15', desc: 'Pasar — sayur & buah', cat: 'belanja', member: 'ibu', amount: 167500 },
    { id: 't26', date: '2026-11-16', desc: 'Pertalite motor Ayah', cat: 'transport', member: 'ayah', amount: 150000 },
    { id: 't27', date: '2026-11-17', desc: 'Indomaret — beras + gula', cat: 'belanja', member: 'ibu', amount: 172300 },
    { id: 't28', date: '2026-11-17', desc: 'Netflix langganan bulanan', cat: 'hiburan', member: 'ayah', amount: 54000 },
    { id: 't29', date: '2026-11-18', desc: 'Internet rumah (IndiHome)', cat: 'hiburan', member: 'ayah', amount: 149000 },
    { id: 't30', date: '2026-11-19', desc: 'Super Indo — belanja mingguan', cat: 'belanja', member: 'ibu', amount: 498600 },
    { id: 't31', date: '2026-11-19', desc: 'Jajan sekolah Putri (seminggu)', cat: 'jajan', member: 'putri', amount: 42500 },
    { id: 't32', date: '2026-11-20', desc: 'Dokter gigi Putri — tambal', cat: 'kesehatan', member: 'ibu', amount: 128400 },
    { id: 't33', date: '2026-11-21', desc: 'Token PLN 150 kWh', cat: 'listrik', member: 'ayah', amount: 250000 },
    { id: 't34', date: '2026-11-22', desc: 'Pasar — ayam & sayur', cat: 'belanja', member: 'ibu', amount: 201400 },
    { id: 't35', date: '2026-11-22', desc: 'Spotify keluarga', cat: 'hiburan', member: 'ayah', amount: 54990 },
    { id: 't36', date: '2026-11-23', desc: 'Pertalite motor Ayah', cat: 'transport', member: 'ayah', amount: 150000 },
    { id: 't37', date: '2026-11-23', desc: 'Parkir & tol (antar Dimas les)', cat: 'transport', member: 'ayah', amount: 48200 },
    { id: 't38', date: '2026-11-24', desc: 'Tukang sayur keliling', cat: 'belanja', member: 'ibu', amount: 76500 },
    { id: 't39', date: '2026-11-24', desc: 'Ojek online (Ibu ke pasar)', cat: 'transport', member: 'ibu', amount: 95000 },
    { id: 't40', date: '2026-11-25', desc: 'Super Indo — belanja mingguan', cat: 'belanja', member: 'ibu', amount: 468200 },
    { id: 't41', date: '2026-11-25', desc: 'Majalah anak Dimas', cat: 'hiburan', member: 'dimas', amount: 40000 },
    { id: 't42', date: '2026-11-26', desc: 'Kopi warung Ayah', cat: 'jajan', member: 'ayah', amount: 25000 },
    { id: 't43', date: '2026-11-26', desc: 'Jajan sekolah Dimas', cat: 'jajan', member: 'dimas', amount: 87300 },
  ],

  // Wawasan otomatis untuk halaman Laporan — semua angka merujuk data di atas.
  insights: [    { icon: '⚠️', title: 'Belanja harian hampir habis', body: 'Rp3.647.500 dari Rp3.800.000 (96%) sudah terpakai. Sisa Rp152.500 untuk 4 hari terakhir bulan — masak dari stok kulkas dulu.' },
    { icon: '🔴', title: 'Listrik & air lewat anggaran', body: 'Terpakai Rp728.400 dari Rp700.000 (104,1%). Token kedua dibeli 21 Nov karena AC menyala lebih lama saat cuaca panas.' },
    { icon: '📉', title: 'Pengeluaran turun 7,7%', body: 'November Rp8.694.190 vs rata-rata 5 bulan terakhir Rp9.438.860. Pemicunya: belum ada belanja pakaian bulan ini.' },
    { icon: '🎯', title: 'Tabungan jalan Rp4.200.000/bulan', body: 'Umroh 41%, DP Rumah 45,6%, Dana Sekolah 74,3%. Kalau konsisten, DP Rumah lunas sekitar April 2028.' },
  ],

  // Kerangka 50/30/20 — patokan eksplisit situs ini (dipakai panel Beranda).
  // Kelompoknya dihitung dari amplop nyata: Kebutuhan = belanja, listrik,
  // transport, sekolah, cicilan, kesehatan; Keinginan = jajan, hiburan,
  // pakaian; Tabungan = setoran bulanan 4 target. Aktual November (dari
  // transaksi): Kebutuhan Rp7.908.900 (55,0%), Keinginan Rp785.290 (5,5%),
  // Tabungan Rp4.200.000 (29,2%), sisa bebas Rp1.485.810 (10,3%).
  rule503020: [
    { id: 'needs',   title: 'Kebutuhan', name: 'Kebutuhan', pct: 50, color: '#15803d', ids: ['belanja', 'listrik', 'transport', 'sekolah', 'cicilan', 'kesehatan'], note: 'Belanja, listrik & air, transport, sekolah, cicilan, kesehatan' },
    { id: 'wants',   title: 'Keinginan', name: 'Keinginan', pct: 30, color: '#b45309', ids: ['jajan', 'hiburan', 'pakaian'], note: 'Makan di luar & jajan, hiburan & langganan, pakaian' },
    { id: 'savings', title: 'Tabungan',  name: 'Tabungan',  pct: 20, color: '#0369a1', ids: [], note: 'Umroh, DP Rumah, Dana Sekolah, Dana Darurat' },
  ],

  // Skenario Hemat — 3 skenario interaktif di Beranda. Setiap hemat adalah
  // angka nyata dari transaksi November (bukan perkiraan): langganan =
  // Netflix Rp54.000 + Spotify Rp54.990; masak = jajan Rp487.300 → Rp200.000;
  // transport = ojek Rp95.000 + parkir & tol Rp48.200. Total ketiganya
  // Rp539.490/bulan; kalau dialihkan ke tabungan, DP Rumah lunas 13 bulan
  // (dari 17) dan Dana Darurat 22 bulan (dari 30).
  scenarios: [
    { id: 'langganan', icon: '📺', title: 'Potong langganan', saving: 108990, body: 'Berhenti Netflix Rp54.000 + Spotify Rp54.990. IndiHome Rp149.000 tetap — itu kebutuhan kerja & sekolah.' },
    { id: 'masak', icon: '🍳', title: 'Masak di rumah', saving: 287300, body: 'Ganti KFC Rp187.500 + bakso Rp62.000 + warteg dengan masak; jajan turun dari Rp487.300 jadi Rp200.000.' },
    { id: 'transport', icon: '🛵', title: 'Transport hemat', saving: 143200, body: 'Tanpa ojek online Rp95.000 + parkir & tol Rp48.200; antar-jemput bergilir. Bensin tetap 4× Rp150.000.' },
  ],

  // Metode amplop keluarga — dipakai di halaman Tentang.
  method: [
    { pct: '50%', title: 'Kebutuhan', body: 'Patokan 50/30/20: belanja harian, listrik & air, transport, sekolah, cicilan, kesehatan. Aktual November Rp7.908.900 (55,0%) — Rp718.900 di atas patokan Rp7.190.000.' },
    { pct: '20%', title: 'Tabungan & masa depan', body: 'Patokan 20%: Umroh, DP Rumah, Dana Sekolah, Dana Darurat. Disisihkan tanggal 1, sebelum belanja — Rp4.200.000/bulan (29,2%), Rp1.324.000 di atas patokan Rp2.876.000.' },
    { pct: '30%', title: 'Keinginan', body: 'Patokan 30%: makan di luar, langganan, jajan anak, pakaian. Aktual November Rp785.290 (5,5%) — Rp3.528.710 di bawah patokan Rp4.314.000, jadi ada ruang hemat.' },
  ],

  // Pemilih bulan di Beranda — jujur soal data: hanya November 2026 yang
  // transaksinya lengkap (43 transaksi). Oktober hanya total bulanan
  // (Rp9.421.300, dari deret monthly); Desember belum berjalan.
  monthNotes: {
    '2026-10': 'Oktober 2026 — hanya total bulanan yang tercatat (pengeluaran Rp9.421.300). Rincian amplop, 50/30/20, dan Skenario Hemat hanya tersedia untuk November.',
    '2026-12': 'Desember 2026 belum berjalan — anggaran dibuka 1 Des 2026. Pemasukan yang diharapkan Rp14.380.000 (gaji Ayah + Ibu + laba jualan).',
  },

  // Tips hemat yang dipraktikkan keluarga — strip di Beranda.
  tips: [
    { icon: '🥬', title: 'Belanja pasar pagi', body: 'Sayur & lauk dibeli 2× seminggu di Pasar Minggu, hemat ±Rp180.000/bulan dibanding supermarket.' },
    { icon: '💡', title: 'Token PLN sekali isi', body: 'AC dimatikan pukul 22.00 — tagihan listrik turun dari Rp812.000 (Jul) ke Rp728.400 (Nov).' },
    { icon: '🍱', title: 'Bekal sekolah', body: 'Dimas & Putri bawa bekal 4 hari seminggu; jajan dibatasi Rp15.000/hari per anak.' },
  ],
};

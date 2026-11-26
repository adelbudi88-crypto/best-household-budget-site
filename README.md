# KeluargaRapi — Anggaran Rumah Tangga Keluarga Santoso

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/adelbudi88-crypto/best-household-budget-site/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/adelbudi88-crypto/best-household-budget-site/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

Situs anggaran rumah tangga keluarga Indonesia yang **benar-benar bekerja**:
amplop belanja per kategori, target tabungan bernama, lacak transaksi,
grafik, dan kalkulator dana darurat — semuanya dengan angka nyata yang
konsisten dan bisa dihitung ulang.

## Yang ada di dalam

- **Beranda** — ringkasan bulan: pemasukan Rp14.380.000, terpakai Rp8.694.190,
  tabungan Rp4.200.000, sisa bebas Rp1.485.810; grafik donat + batang 6 bulan;
  amplop paling ketat; target tabungan; transaksi terbaru.
- **Kategori** — 9 amplop anggaran (Belanja Harian s.d. Pakaian) dengan progres,
  filter Aman / Hampir habis / Lewat anggaran, ubah anggaran langsung di kartu,
  plus jatah bulanan 4 anggota keluarga (Ayah Budi, Ibu Sari, Dimas, Putri).
- **Transaksi** — 43 transaksi November 2026; tambah / ubah / hapus (tersimpan
  di localStorage), cari, filter kategori & bulan, urutkan, unduh CSV.
- **Tabungan** — 4 target bernama (Umroh, DP Rumah, Dana Sekolah, Dana Darurat),
  tambah setoran, dan **kalkulator dana darurat** (= 6 × pengeluaran bulanan).
- **Laporan** — tingkat tabungan, perbandingan vs rata-rata 5 bulan, tabel
  amplop terpakai vs anggaran, dan 4 wawasan dari data.
- **Tentang** — metode amplop 60/29/11, profil keluarga, privasi, dan tombol
  kembali ke data contoh.

## Cara kerja teknis

- Statis murni: `app/` tanpa build step, tanpa network request sama sekali
  (font hanya tumpukan sistem, favicon `data:` URI).
- Grafik digambar dengan Canvas mentah (`app/charts.js`), tanpa library.
- Semua total dihitung ulang dari daftar transaksi (`app/data.js` + `app/app.js`),
  jadi KPI, amplop, grafik, dan tabel tidak pernah bertentangan.
- Perubahan pengguna (transaksi, anggaran, setoran) tersimpan di localStorage
  peramban sendiri — tidak dikirim ke mana pun.

## Menjalankan

```bash
node serve.ts        # buka http://localhost:8080
```

## Verifikasi

```bash
node verify.mjs      # Playwright: semua rute + semua kontrol, desktop & ponsel
```

## Kompetisi

Entry untuk [best-household-budget-site-20261126-1457](https://make.fun/bounty/best-household-budget-site-20261126-1457)
di [make.fun](https://make.fun) — hadiah $50, top 10 @ $5, 26–29 Nov 2026.

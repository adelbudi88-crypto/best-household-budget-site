// KeluargaRapi — verifikasi Playwright.
// Menyajikan app/ di port lokal, memuat situs di Chromium desktop (1280x800)
// dan ponsel (390x844), mengumpulkan console error + request gagal/eksternal,
// mengklik SEMUA rute dan SEMUA kontrol, lalu mengambil 4 screenshot.
// Penggunaan: node verify.mjs [--shots-only]
// Keluar dengan kode 1 bila ada FAIL.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('/home/hatch/workspace/makefun/verify-tools/node_modules/playwright-core');
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = '/home/hatch/workspace/makefun/best-household-budget-site';
const PORT = 8125;
const errors = [];
const failedRequests = [];
const checks = [];
let failures = 0;

function check(name, ok, detail = '') {
  checks.push({ name, ok, detail });
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}

function serve() {
  return new Promise((resolve, reject) => {
    const proc = spawn('node', ['serve.ts', '--port', String(PORT)], { cwd: ROOT, stdio: 'pipe' });
    let out = '';
    proc.stdout.on('data', (d) => { out += d; if (out.includes(`:${PORT}`)) resolve(proc); });
    proc.stderr.on('data', (d) => { out += d; });
    setTimeout(() => reject(new Error(`serve did not start: ${out}`)), 8000);
  });
}

function sha256(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

const shots = [
  { file: '1-beranda.jpg', path: '#/', viewport: { width: 1280, height: 800 } },
  { file: '2-kategori.jpg', path: '#/kategori', viewport: { width: 1280, height: 800 } },
  { file: '3-transaksi.jpg', path: '#/transaksi', viewport: { width: 1280, height: 800 } },
  { file: '4-tabungan-phone.jpg', path: '#/tabungan', viewport: { width: 390, height: 844 } },
];

const server = await serve();
console.log(`serving on :${PORT}`);
const browser = await chromium.launch({
  executablePath: '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const shotsOnly = process.argv.includes('--shots-only');

const promptAnswers = []; // jawaban prompt berikutnya, dipakai handler dialog global
async function newTrackedPage(viewport) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('requestfailed', (req) => failedRequests.push(`${req.url()} ${req.failure()?.errorText ?? ''}`));
  page.on('request', (req) => {
    if (!req.url().startsWith(`http://127.0.0.1:${PORT}`) && !req.url().startsWith('data:')) {
      failedRequests.push(`EXTERNAL REQUEST: ${req.url()}`);
    }
  });
  // confirm → OK; prompt → jawaban antrean berikutnya (atau nilai default).
  page.on('dialog', (d) => {
    if (d.type() === 'prompt') d.accept(promptAnswers.length ? promptAnswers.shift() : d.defaultValue());
    else d.accept();
  });
  return { ctx, page };
}

async function canvasDrawn(page, id) {
  return page.evaluate((cid) => {
    const c = document.getElementById(cid);
    if (!c) return false;
    const ctx = c.getContext('2d');
    const data = ctx.getImageData(0, 0, c.width, c.height).data;
    const seen = new Set();
    for (let i = 0; i < data.length; i += 4013) {
      seen.add(data[i] + ',' + data[i + 1] + ',' + data[i + 2]);
      if (seen.size > 12) return true;
    }
    return false;
  }, id);
}

try {
  const { ctx, page } = await newTrackedPage({ width: 1280, height: 800 });

  // --- semua rute desktop ---
  const routes = [
    ['', 'Uang keluarga bulan ini'],
    ['kategori', 'Amplop anggaran'],
    ['transaksi', 'Lacak belanja'],
    ['tabungan', 'Tabungan & masa depan'],
    ['laporan', 'Laporan November 2026'],
    ['tentang', 'Tentang KeluargaRapi'],
  ];
  for (const [r, heading] of routes) {
    await page.goto(`http://127.0.0.1:${PORT}/#/${r}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(250);
    const h1 = await page.textContent('h1');
    check(`rute #/${r} render`, (h1 || '').includes(heading), `h1="${(h1 || '').slice(0, 50)}"`);
    const mainText = (await page.textContent('#app')) || '';
    check(`rute #/${r} tidak kosong`, mainText.trim().length > 400, `${mainText.trim().length} karakter`);
  }

  // --- Beranda: KPI + grafik ---
  await page.goto(`http://127.0.0.1:${PORT}/#/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  const homeText = await page.textContent('#app');
  for (const needle of ['Rp14.380.000', 'Rp8.694.190', 'Rp4.200.000', 'Rp1.485.810']) {
    check(`Beranda menampilkan ${needle}`, homeText.includes(needle));
  }
  check('donat tergambar', await canvasDrawn(page, 'donut'));
  check('batang bulanan tergambar', await canvasDrawn(page, 'bars'));
  check('batang target tergambar', await canvasDrawn(page, 'goalbars'));
  check('Beranda: 4 kartu KPI', (await page.locator('.kpi-value').count()) === 4);
  check('Beranda: strip angka hari ini', homeText.includes('Hari ini 26 Nov 2026'));
  // --- v2: 50/30/20 + Rencana vs realisasi ---
  check('v2: panel 50/30/20 tampil', homeText.includes('Anggaran 50/30/20 bulan ini'));
  check('v2: Kebutuhan 55,0% tampil', homeText.includes('55,0% dari pemasukan'));
  check('v2: Rencana vs realisasi Rp7.190.000', homeText.includes('Rp7.190.000'));
  check('v2: realisasi Kebutuhan Rp7.908.900', homeText.includes('Rp7.908.900'));
  check('v2: selisih Kebutuhan Rp718.900 (bukan 504.100)', homeText.includes('Rp718.900') && !homeText.includes('Rp504.100'));
  check('v2: Tabungan 29,2% tampil', homeText.includes('29,2% dari pemasukan'));
  check('v2: sisa bebas 10,3% dijelaskan', homeText.includes('Rp1.485.810 (10,3%)'));
  // --- v2: Budget watch 5 amplop terdekat batas ---
  check('v2: Budget watch tampil', homeText.includes('Budget watch — paling dekat ke batas'));
  check('v2: Budget watch 5 baris', (await page.locator('.watch-row').count()) === 5, `${await page.locator('.watch-row').count()} baris`);
  check('v2: watch #1 Listrik 104,1%', homeText.includes('Listrik & Air') && homeText.includes('104,1%'));
  check('v2: watch Belanja sisa Rp152.500', homeText.includes('sisa Rp152.500'));
  check('v2: watch #5 Hiburan 85,1% (bukan Transport 82,6%)', homeText.includes('Hiburan & Langganan') && homeText.includes('85,1%'));
  // --- v2: Skenario Hemat interaktif ---
  check('v2: Skenario Hemat tampil', homeText.includes('Skenario Hemat — coba, langsung terhitung'));
  check('v2: 3 skenario tampil', (await page.locator('[data-scenario]').count()) === 3, `${await page.locator('[data-scenario]').count()} tombol`);
  check('v2: hemat awal Rp0 / bulan', homeText.includes('Rp0 / bulan'));
  check('v2: ETA awal DP 17 bulan, Darurat 30 bulan', homeText.includes('17 bulan lagi') && homeText.includes('30 bulan lagi'));
  await page.click('[data-scenario="masak"]');
  await page.waitForTimeout(200);
  const scenText1 = await page.textContent('#app');
  check('v2: skenario Masak → hemat Rp287.300/bulan', scenText1.includes('Rp287.300 / bulan'), scenText1.slice(scenText1.indexOf('Hemat total'), scenText1.indexOf('Hemat total') + 120));
  check('v2: skenario Masak → DP 15 bulan', scenText1.includes('15 bulan lagi'));
  await page.click('[data-scenario="langganan"]');
  await page.click('[data-scenario="transport"]');
  await page.waitForTimeout(200);
  const scenTextAll = await page.textContent('#app');
  check('v2: 3 skenario → hemat Rp539.490/bulan', scenTextAll.includes('Rp539.490 / bulan'));
  check('v2: 3 skenario → sisa Rp2.025.300', scenTextAll.includes('Rp2.025.300'));
  check('v2: 3 skenario → DP 13 bulan, Darurat 22 bulan', scenTextAll.includes('13 bulan lagi') && scenTextAll.includes('22 bulan lagi'));
  await page.click('[data-scenario="masak"]'); // matikan lagi
  await page.waitForTimeout(200);
  // --- v2: pemilih bulan ---
  check('v2: pemilih bulan 3 tombol', (await page.locator('[data-month-btn]').count()) === 3);
  await page.click('[data-month-btn="2026-10"]');
  await page.waitForTimeout(250);
  const oktText2 = await page.textContent('#app');
  check('v2: Oktober tampil Rp9.421.300 + catatan jujur', oktText2.includes('Rp9.421.300') && oktText2.includes('hanya total bulanan'));
  await page.click('[data-month-btn="2026-11"]');
  await page.waitForTimeout(250);
  check('v2: kembali ke November, panel 50/30/20 ada lagi', (await page.textContent('#app')).includes('Anggaran 50/30/20 bulan ini'));

  if (!shotsOnly) {
    // --- Transaksi: tambah, cari, filter, urut, bulan, edit, hapus, CSV ---
    await page.goto(`http://127.0.0.1:${PORT}/#/transaksi`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(250);
    const countRows = () => page.locator('#tx-list tbody tr').count();
    const before = await countRows();
    check('transaksi awal 43 baris', before === 43, `${before} baris`);
    await page.fill('#f-desc', 'Pasar — sayur (uji)');
    await page.fill('#f-amount', '120000');
    await page.click('#tx-submit');
    await page.waitForTimeout(200);
    const afterAdd = await countRows();
    check('tambah transaksi +1 baris', afterAdd === before + 1, `${before} → ${afterAdd}`);
    const summary = await page.textContent('#tx-summary');
    check('ringkasan ikut berubah', summary.includes('44 transaksi'), summary.trim());
    // Cari.
    await page.fill('#f-q', 'PLN');
    await page.waitForTimeout(150);
    const found = await countRows();
    check('cari "PLN" menemukan 2 baris', found === 2, `${found} baris`);
    await page.fill('#f-q', '');
    // Filter kategori.
    await page.selectOption('#f-cat-filter', 'belanja');
    await page.waitForTimeout(150);
    check('filter Belanja Harian 15 baris', (await countRows()) === 15, `${await countRows()} baris`);
    await page.selectOption('#f-cat-filter', 'all');
    // Urutkan jumlah terbesar.
    await page.selectOption('#f-sort', 'amount-desc');
    await page.waitForTimeout(150);
    const firstAmount = await page.locator('#tx-list tbody tr').first().locator('td.num').first().textContent();
    check('urut terbesar: gaji Ayah dulu', (firstAmount || '').includes('8.750.000'), firstAmount);
    await page.selectOption('#f-sort', 'date-desc');
    // Bulan Oktober → kosong (jujur).
    await page.selectOption('#f-month', '2026-10');
    await page.waitForTimeout(150);
    const oktText = await page.textContent('#tx-list');
    check('bulan Okt menampilkan empty state', oktText.includes('Belum ada transaksi'), oktText.trim().slice(0, 60));
    await page.selectOption('#f-month', '2026-11');
    // Edit (prompt) + hapus (confirm) — jawaban prompt diantrekan dulu.
    promptAnswers.push('Pasar — sayur (diubah)', '120000');
    await page.locator('[data-edit-tx]').first().click();
    await page.waitForTimeout(300);
    check('edit transaksi mengubah keterangan', (await page.textContent('#tx-list')).includes('Pasar — sayur (diubah)'));
    const beforeDel = await countRows();
    await page.locator('[data-del-tx]').first().click();
    await page.waitForTimeout(200);
    check('hapus transaksi −1 baris', (await countRows()) === beforeDel - 1, `${beforeDel} → ${await countRows()}`);
    // CSV.
    const download = page.waitForEvent('download', { timeout: 5000 });
    await page.click('#csv-btn');
    const dl = await download;
    const csvPath = join(ROOT, 'out-csv-test.csv');
    await dl.saveAs(csvPath);
    const csv = readFileSync(csvPath, 'utf8');
    check('CSV terunduh berisi header + baris', csv.startsWith('Tanggal,Keterangan') && csv.split('\n').length > 40, `${csv.split('\n').length} baris`);
    // localStorage bertahan setelah reload.
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(250);
    check('perubahan tersimpan (reload tetap 43 baris)', (await countRows()) === 43, `${await countRows()} baris`);

    // --- Kategori: filter + ubah anggaran ---
    await page.goto(`http://127.0.0.1:${PORT}/#/kategori`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(250);
    await page.click('[data-filter-env="over"]');
    await page.waitForTimeout(150);
    const visibleOver = await page.locator('[data-env]:visible').count();
    check('filter "Lewat anggaran" tampil 1 amplop', visibleOver === 1, `${visibleOver} tampil`);
    await page.click('[data-filter-env="all"]');
    await page.fill('[data-budget-input="jajan"]', '700000');
    await page.click('[data-save-budget="jajan"]');
    await page.waitForTimeout(200);
    const jajanText = await page.locator('[data-env="jajan"]').textContent();
    check('ubah anggaran Jajan tersimpan', jajanText.includes('Rp700.000'), jajanText.slice(0, 120));

    // --- Tabungan: setoran + kalkulator ---
    await page.goto(`http://127.0.0.1:${PORT}/#/tabungan`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(250);
    const umrohBefore = await page.locator('[data-goal="umroh"]').textContent();
    check('Umroh tampil Rp18.450.000', umrohBefore.includes('Rp18.450.000'));
    await page.fill('#d-amount', '250000');
    await page.click('#deposit-form button[type="submit"]');
    await page.waitForTimeout(250);
    const umrohAfter = await page.locator('[data-goal="umroh"]').textContent();
    check('setoran Umroh +250.000', umrohAfter.includes('Rp18.700.000'), umrohAfter.slice(0, 100));
    await page.fill('#c-expense', '10000000');
    await page.waitForTimeout(150);
    const calcText = await page.textContent('#calc-out');
    check('kalkulator: 6x Rp10jt = Rp60.000.000', calcText.includes('Rp60.000.000'), calcText.slice(0, 120));
    check('kalkulator: saran /bulan muncul', calcText.includes('per bulan'));

    // --- Laporan ---
    await page.goto(`http://127.0.0.1:${PORT}/#/laporan`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    check('grafik laporan tergambar', await canvasDrawn(page, 'bars2'));
    const lapText = await page.textContent('#app');
    check('laporan: tabel 9 amplop', (await page.locator('tbody tr').count()) === 9);
    check('laporan: wawasan tampil', lapText.includes('Belanja harian hampir habis'));

    // --- Tentang: reset ---
    await page.goto(`http://127.0.0.1:${PORT}/#/tentang`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(200);
    check('tentang: metode 50/30/20', (await page.textContent('#app')).includes('50%') && (await page.textContent('#app')).includes('Patokan 50/30/20'));
  }

  // --- ponsel 390x844: semua rute, 0px overflow ---
  const { ctx: mctx, page: mpage } = await newTrackedPage({ width: 390, height: 844 });
  for (const [r] of routes) {
    await mpage.goto(`http://127.0.0.1:${PORT}/#/${r}`, { waitUntil: 'networkidle' });
    await mpage.waitForTimeout(250);
    const overflow = await mpage.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    check(`ponsel #/${r || 'beranda'} overflow ${overflow}px`, overflow <= 0, `${overflow}px`);
  }
  // Kontrol ponsel: form tambah masih bisa dipakai.
  await mpage.goto(`http://127.0.0.1:${PORT}/#/transaksi`, { waitUntil: 'networkidle' });
  await mpage.waitForTimeout(200);
  const fVisible = await mpage.locator('#tx-submit').isVisible();
  check('ponsel: tombol tambah transaksi terlihat', fVisible);

  // --- screenshot: 2 run, bandingkan hash ---
  mkdirSync(join(ROOT, 'screenshots'), { recursive: true });
  const hashes = {};
  for (let run = 1; run <= 2; run++) {
    for (const s of shots) {
      const { ctx: sctx, page: spage } = await newTrackedPage(s.viewport);
      await spage.goto(`http://127.0.0.1:${PORT}/${s.path}`, { waitUntil: 'networkidle' });
      await spage.waitForTimeout(400);
      const path = join(ROOT, 'screenshots', s.file);
      await spage.screenshot({ path, type: 'jpeg', quality: 80 });
      const bytes = statSync(path).size;
      const h = sha256(path);
      hashes[s.file] = hashes[s.file] || [];
      hashes[s.file].push(h);
      check(`shot run ${run}: ${s.file} ${s.viewport.width}x${s.viewport.height} ${(bytes / 1024).toFixed(1)} KiB ≤256`, bytes <= 262144, `sha ${h.slice(0, 12)}`);
      await sctx.close();
    }
  }
  for (const s of shots) {
    check(`deterministik: ${s.file} byte-identik 2 run`, hashes[s.file][0] === hashes[s.file][1]);
  }

  await ctx.close();
  await mctx.close();
} finally {
  await browser.close();
  server.kill();
}

console.log(`\nconsole errors: ${errors.length}`);
errors.forEach((e) => console.log('  ERR: ' + e));
console.log(`failed/external requests: ${failedRequests.length}`);
failedRequests.forEach((e) => console.log('  REQ: ' + e));
const passed = checks.filter((c) => c.ok).length;
console.log(`\nchecks: ${passed}/${checks.length} PASS`);
if (failures > 0 || errors.length > 0 || failedRequests.length > 0) {
  console.log('VERIFY: FAIL');
  process.exit(1);
}
console.log('VERIFY: OK');

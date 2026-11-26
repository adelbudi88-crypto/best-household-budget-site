// KeluargaRapi — entrypoint best-household-budget-site-20261126-1457.
// Dibangun 26 Nov 2026 dalam sesi builder v1 (setelah kompetisi buka 21:57 WIB).
// Tugas file ini: salin app/ + screenshots/ ke /output lalu tulis dossier.json
// lewat vendor/makefun-frontend.ts (jangan ubah vendor — scorer menuntut
// dossier.json byte-for-byte sama dengan yang ditulis pustaka itu sendiri).
//
// Sebelum menyalin, file ini memvalidasi hasil kerja builder:
//   - ada 3–4 screenshot, masing-masing <= 256 KiB (batas scorer);
//   - app/index.html ada dan <= 1 MiB;
//   - app/ berisi file statis yang diharapkan (index.html, style.css, data.js,
//     charts.js, app.js) — kalau ada yang hilang, gagal cepat dengan pesan jelas.
// Validasi ini ditulis builder sendiri, bukan bagian starter kit.
//
// Di luar container grader, MAKEFUN_OUTPUT_DIR menggantikan /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Batas yang diberlakukan scorer (lihat RULES.txt / reference/gate.json).
const MAX_SCREENSHOTS = 4;
const MAX_SHOT_BYTES = 262144; // 256 KiB
const MAX_INDEX_BYTES = 1048576; // 1 MiB
const EXPECTED_APP_FILES = ['index.html', 'style.css', 'data.js', 'charts.js', 'app.js'];

function fail(message) {
  throw new Error('[KeluargaRapi main.ts] ' + message);
}

// 1. Validasi app/ sebelum apa pun disalin.
for (const name of EXPECTED_APP_FILES) {
  const p = join(here, 'app', name);
  if (!existsSync(p)) fail('app/' + name + ' hilang — bangun dulu sebelum menjalankan main.ts.');
}
const indexBytes = statSync(join(here, 'app', 'index.html')).size;
if (indexBytes > MAX_INDEX_BYTES) {
  fail('app/index.html ' + indexBytes + ' byte, melebihi batas 1 MiB.');
}

// 2. Validasi screenshots/: 3–4 file, masing-masing <= 256 KiB.
const shotsDir = join(here, 'screenshots');
if (!existsSync(shotsDir)) fail('folder screenshots/ hilang.');
const shots = readdirSync(shotsDir)
  .filter((f) => /\.(png|jpe?g)$/i.test(f))
  .sort();
if (shots.length < 3 || shots.length > MAX_SCREENSHOTS) {
  fail('ditemukan ' + shots.length + ' screenshot, harus 3–4 file.');
}
for (const shot of shots) {
  const bytes = statSync(join(shotsDir, shot)).size;
  if (bytes > MAX_SHOT_BYTES) {
    fail('screenshots/' + shot + ' ' + bytes + ' byte, melebihi batas 256 KiB.');
  }
  console.log(`screenshot ok: ${shot} (${(bytes / 1024).toFixed(1)} KiB)`);
}

// 3. Salin app/ + screenshots/ ke /output (tanpa pernah menghapus /output).
mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

// 4. Tulis dossier.json lewat pustaka vendor — jangan diganti tulis manual.
// buildDossier menghitung first load, outline source, dan ringkasan screenshot
// dari isi /output yang baru saja disalin, jadi urutan di atas penting.
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, app_max_files: 993, app_max_bytes: 16777216 }),
);

console.log(`KeluargaRapi disalin ke ${out}: ${EXPECTED_APP_FILES.length} file app + ${shots.length} screenshot + dossier.json`);

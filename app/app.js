// KeluargaRapi — logika situs: routing hash, render halaman, dan semua alat.
// Transaksi, anggaran, dan setoran tabungan yang diubah pengguna tersimpan di
// localStorage peramban sendiri (tidak dikirim ke mana pun). Data awal berasal
// dari data.js; semua total dihitung ulang dari transaksi, jadi angka di
// KPI, amplop, grafik, dan tabel selalu sama.
'use strict';

(function () {
  const D = window.KR_DATA;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const app = $('#app');

  // ---------- format ----------
  const rp = (n) => 'Rp' + Math.round(n).toLocaleString('id-ID');
  const rpShort = (n) => n >= 1000000
    ? 'Rp' + (n / 1000000).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' jt'
    : rp(n);
  const pct1 = (n) => (n * 100).toFixed(1).replace('.', ',') + '%';
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
  const fmtDate = (iso) => {
    const d = new Date(iso + 'T00:00:00');
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  };
  const todayISO = () => '2026-11-26';

  // ---------- state (localStorage) ----------
  const store = {
    read(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (e) { return fallback; }
    },
    write(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* abaikan */ }
    },
  };

  let txs = store.read('kr-tx-v1', null);
  if (!Array.isArray(txs) || !txs.length) {
    txs = D.transactions.map((t) => ({ ...t }));
    store.write('kr-tx-v1', txs);
  }
  let budgetOverride = store.read('kr-budgets-v1', {});
  let goalExtra = store.read('kr-goals-extra-v1', {});

  const envById = (id) => D.envelopes.find((e) => e.id === id);
  const memberById = (id) => D.members.find((m) => m.id === id);
  const budgetOf = (env) => budgetOverride[env.id] ?? env.budget;
  const savedOf = (goal) => goal.saved + (goalExtra[goal.id] || 0);
  const spentOf = (catId) => txs
    .filter((t) => t.cat === catId)
    .reduce((a, t) => a + t.amount, 0);
  const incomeTotal = () => txs
    .filter((t) => t.cat === 'income')
    .reduce((a, t) => a + t.amount, 0);
  const spentTotal = () => txs
    .filter((t) => t.cat !== 'income')
    .reduce((a, t) => a + t.amount, 0);
  const savingsMonthly = () => D.goals.reduce((a, g) => a + g.monthly, 0);
  const remaining = () => incomeTotal() - spentTotal() - savingsMonthly();

  function statusOf(spent, budget) {
    const r = budget > 0 ? spent / budget : 0;
    if (r > 1) return { cls: 'over', label: 'Lewat ' + pct1(r - 1), bar: 'over' };
    if (r >= 0.8) return { cls: 'warn', label: 'Hampir habis', bar: 'warn' };
    if (r === 0) return { cls: 'info', label: 'Belum dipakai', bar: '' };
    return { cls: 'ok', label: 'Aman', bar: '' };
  }

  function progressBar(spent, budget, extra, hideAmounts) {
    const r = budget > 0 ? Math.min(100, (spent / budget) * 100) : 0;
    const st = statusOf(spent, budget);
    // hideAmounts: kartu sudah menampilkan angka besar di atas — jangan duplikasi.
    const amountsRow = hideAmounts ? '' : '<div class="bar-row"><span><b>' + rp(spent) + '</b> dari ' + rp(budget) + '</span>'
      + '<span class="pill ' + st.cls + '">' + st.label + ' · ' + pct1(spent / budget) + '</span></div>';
    return amountsRow
      + (hideAmounts ? '<div class="bar-row"><span class="pill ' + st.cls + '">' + st.label + ' · ' + pct1(spent / budget) + '</span></div>' : '')
      + '<div class="bar ' + st.bar + '"><i style="width:' + r.toFixed(1) + '%"></i></div>'
      + (extra || '');
  }

  // ---------- navigasi ----------
  function setActiveNav(route) {
    document.querySelectorAll('.nav a').forEach((a) => {
      a.classList.toggle('active', (a.dataset.route || '') === route);
    });
  }
  function route() {
    const hash = location.hash.replace(/^#\/?/, '');
    return hash.split('/')[0] || '';
  }

  // ---------- komponen bersama ----------
  function envCard(env, withEdit) {
    const spent = spentOf(env.id);
    const budget = budgetOf(env);
    const left = budget - spent;
    return '<article class="card env" data-env="' + env.id + '">'
      + '<div class="env-top"><span class="env-icon" style="color:' + env.color + '">' + env.icon + '</span>'
      + '<div><div class="env-name">' + esc(env.name) + '</div>'
      + '<div class="env-note">' + esc(env.note) + '</div></div></div>'
      + '<div class="env-amounts"><span class="env-spent">' + rp(spent) + '</span>'
      + '<span class="env-budget">dari ' + rp(budget) + '</span></div>'
      + progressBar(spent, budget,
          '<div class="bar-row"><span>' + (left >= 0 ? 'Sisa ' + rp(left) : 'Lewat ' + rp(-left)) + '</span>'
          + '<span>' + (budget - spent >= 0 ? 'per 26 Nov' : 'segera atur ulang') + '</span></div>', true)
      + (withEdit
          ? '<div class="toolbar" style="margin:10px 0 0"><input type="number" min="0" step="50000" value="' + budget + '" data-budget-input="' + env.id + '" aria-label="Anggaran baru ' + esc(env.name) + '" style="width:150px;padding:7px 10px;border:1px solid #d6d3d1;border-radius:9px">'
            + '<button class="btn ghost small" data-save-budget="' + env.id + '">Simpan anggaran</button></div>'
          : '')
      + '</article>';
  }

  function memberCard(m, i) {
    const colors = ['#15803d', '#b45309', '#0369a1', '#7c3aed'];
    const initials = m.name.split(' ').map((w) => w[0]).slice(0, 2).join('');
    const left = m.allowance - m.spent;
    return '<article class="card member">'
      + '<span class="avatar" style="background:' + colors[i % colors.length] + '">' + esc(initials) + '</span>'
      + '<div class="member-body"><h3>' + esc(m.name) + ' <span class="pill info">' + esc(m.role) + '</span></h3>'
      + '<p class="sub">' + esc(m.note) + '</p>'
      + progressBar(m.spent, m.allowance,
          '<div class="bar-row"><span>Sisa jatah ' + rp(left) + '</span><span>' + rp(m.spent) + ' terpakai</span></div>')
      + '</div></article>';
  }

  function goalCard(g) {
    const saved = savedOf(g);
    const pct = saved / g.target;
    const left = g.target - saved;
    const months = g.monthly > 0 ? Math.ceil(left / g.monthly) : 0;
    const eta = g.monthly > 0
      ? '±' + months + ' bulan lagi · ' + rp(g.monthly) + '/bln'
      : 'diisi dari sisa bebas · ±' + Math.ceil(left / Math.max(1, remaining())) + ' bulan lagi';
    return '<article class="card" data-goal="' + g.id + '">'
      + '<div class="env-top"><span class="env-icon">' + g.icon + '</span>'
      + '<div><div class="env-name">' + esc(g.name) + '</div>'
      + '<div class="env-note">' + esc(g.note) + '</div></div></div>'
      + '<div class="env-amounts"><span class="env-spent">' + rp(saved) + '</span>'
      + '<span class="env-budget">dari ' + rp(g.target) + '</span></div>'
      + progressBar(saved, g.target,
          '<div class="bar-row"><span>Kurang ' + rp(left) + '</span><span>' + eta + '</span></div>', true)
      + '</article>';
  }

  function txRow(t) {
    const env = envById(t.cat);
    const member = memberById(t.member);
    const label = t.cat === 'income' ? 'Pemasukan' : (env ? env.name : t.cat);
    const color = t.cat === 'income' ? '#15803d' : (env ? env.color : '#78716c');
    return '<tr data-tx="' + t.id + '">'
      + '<td>' + fmtDate(t.date) + '</td>'
      + '<td>' + esc(t.desc) + '</td>'
      + '<td><span class="cat-dot" style="background:' + color + '"></span>' + esc(label) + '</td>'
      + '<td class="hide-phone">' + (member ? esc(member.name) : '—') + '</td>'
      + '<td class="num">' + (t.cat === 'income' ? '+' : '−') + rp(t.amount) + '</td>'
      + '<td class="num"><button class="btn ghost small" data-edit-tx="' + t.id + '">Ubah</button> '
      + '<button class="btn danger small" data-del-tx="' + t.id + '">Hapus</button></td>'
      + '</tr>';
  }

  function txTable(list) {
    if (!list.length) {
      return '<div class="empty">Belum ada transaksi yang cocok.<br>'
        + '<span class="hint">Coba ubah filter, atau tambah transaksi baru di atas.</span></div>';
    }
    return '<div class="table-wrap"><table><thead><tr>'
      + '<th>Tanggal</th><th>Keterangan</th><th>Kategori</th>'
      + '<th class="hide-phone">Anggota</th><th class="num">Jumlah</th><th class="num">Aksi</th>'
      + '</tr></thead><tbody>' + list.map(txRow).join('') + '</tbody></table></div>';
  }

  // ---------- halaman: Beranda ----------
  // Pemilih bulan + Skenario Hemat: state halaman Beranda saja (tidak
  // disimpan — kembali ke November 2026 setiap kali situs dimuat ulang).
  let homeMonth = '2026-11';
  const activeScenarios = new Set();

  // 50/30/20: rencana = % pemasukan; realisasi dihitung dari transaksi.
  function ruleGroups(inc) {
    return D.rule503020.map((g) => {
      const actual = g.id === 'savings'
        ? savingsMonthly()
        : g.ids.reduce((a, id) => a + spentOf(id), 0);
      const plan = inc * g.pct / 100;
      return { ...g, plan, actual, actualPct: inc > 0 ? actual / inc * 100 : 0, delta: actual - plan };
    });
  }
  // Budget watch: 5 amplop terdekat batas, terurut % terpakai.
  function watchList() {
    return [...D.envelopes]
      .map((e) => ({ e, s: spentOf(e.id), b: budgetOf(e), r: budgetOf(e) > 0 ? spentOf(e.id) / budgetOf(e) : 0 }))
      .sort((x, y) => y.r - x.r || y.s - x.s)
      .slice(0, 5);
  }
  // Skenario Hemat: hemat/bulan + sisa/tabungan baru + ETA DP & Darurat.
  function scenarioResult() {
    const hemat = D.scenarios
      .filter((s) => activeScenarios.has(s.id))
      .reduce((a, s) => a + s.saving, 0);
    const dp = D.goals.find((g) => g.id === 'rumah');
    const dr = D.goals.find((g) => g.id === 'darurat');
    const dpLeft = dp.target - savedOf(dp);
    const drLeft = dr.target - savedOf(dr);
    const dpMonthly = dp.monthly + hemat;
    const drMonthly = Math.max(1, remaining() + hemat);
    return {
      hemat,
      sisaBaru: remaining() + hemat,
      tabunganBaru: savingsMonthly() + hemat,
      etaDP: Math.ceil(dpLeft / dpMonthly),
      etaDP0: Math.ceil(dpLeft / dp.monthly),
      etaDarurat: Math.ceil(drLeft / drMonthly),
      etaDarurat0: Math.ceil(drLeft / Math.max(1, remaining())),
    };
  }
  function dualBars(g, inc) {
    const scale = inc * 0.6; // 60% pemasukan = lebar penuh, supaya 55% tidak terpotong
    const w = (v) => Math.min(100, (v / scale) * 100).toFixed(1);
    // Merah hanya untuk Kebutuhan yang lewat patokan; Tabungan di atas
    // patokan itu kabar baik (hijau), Keinginan di bawah patokan itu hemat.
    const cls = g.id === 'savings' ? (g.delta > 0 ? '' : 'under') : (g.delta > 0 ? 'over' : 'under');
    const deltaTxt = g.delta > 0
      ? 'Realisasi <b>' + rp(g.delta) + ' di atas rencana</b>'
      : 'Realisasi <b>' + rp(-g.delta) + ' di bawah rencana</b>';
    return '<div class="rule-row"><div class="rule-head"><span><b>' + esc(g.title) + ' · ' + g.pct + '%</b> <span class="hint">' + esc(g.note) + '</span></span>'
      + '<span>' + g.actualPct.toFixed(1).replace('.', ',') + '% dari pemasukan</span></div>'
      + '<div class="dual"><span class="dual-label">Rencana</span><div class="bar plan"><i style="width:' + w(g.plan) + '%"></i></div></div>'
      + '<div class="dual"><span class="dual-label">Realisasi</span><div class="bar real ' + cls + '"><i style="width:' + w(g.actual) + '%"></i></div></div>'
      + '<div class="rule-delta">Rencana ' + rp(g.plan) + ' · realisasi ' + rp(g.actual) + ' — ' + deltaTxt + '.</div></div>';
  }

  function bindMonthPicker() {
    document.querySelectorAll('[data-month-btn]').forEach((btn) => {
      btn.addEventListener('click', () => { homeMonth = btn.dataset.monthBtn; render(); });
    });
  }
  function bindScenarios() {
    document.querySelectorAll('[data-scenario]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.scenario;
        if (activeScenarios.has(id)) activeScenarios.delete(id); else activeScenarios.add(id);
        render();
      });
    });
  }

  function pageHome() {
    const inc = incomeTotal();
    const spent = spentTotal();
    const save = savingsMonthly();
    const left = remaining();
    const recent = [...txs].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 6);
    const groups = ruleGroups(inc);
    const watch = watchList();
    const scen = scenarioResult();
    // Bulan selain November: tampilkan total bulan itu + catatan jujur
    // soal data (hanya November yang transaksinya lengkap).
    if (homeMonth !== '2026-11') {
      const m = D.monthly.find((x) => x.key === homeMonth);
      const mInc = m ? m.income : 14380000;
      const mSpent = m ? m.spent : 0;
      const mLeft = mInc - mSpent - save;
      app.innerHTML =
        '<div class="page-head"><h1>Uang keluarga bulan ini, jelas larinya 💰</h1>'
        + '<p>Keluarga Santoso (4 orang, Banjarnegara). Pilih bulan untuk melihat ringkasannya.</p>'
        + '<div class="month-picker" role="group" aria-label="Pilih bulan">'
        + '<button class="btn ghost small' + (homeMonth === '2026-10' ? ' active' : '') + '" data-month-btn="2026-10">← Oktober 2026</button>'
        + '<button class="btn ghost small' + (homeMonth === '2026-11' ? ' active' : '') + '" data-month-btn="2026-11">November 2026</button>'
        + '<button class="btn ghost small' + (homeMonth === '2026-12' ? ' active' : '') + '" data-month-btn="2026-12">Desember 2026 →</button>'
        + '</div><div class="month-note">' + esc(D.monthNotes[homeMonth] || '') + '</div></div>'
        + '<div class="grid g-4">'
        + '<div class="card"><div class="kpi-label">Pemasukan</div><div class="kpi-value">' + rp(mInc) + '</div><div class="kpi-note">Gaji Ayah + Ibu + laba jualan online</div></div>'
        + '<div class="card"><div class="kpi-label">Sudah dipakai</div><div class="kpi-value">' + rp(mSpent) + '</div><div class="kpi-note">' + (homeMonth === '2026-12' ? 'Belum ada pengeluaran — bulan belum berjalan' : 'Total bulanan, s.d. akhir bulan') + '</div></div>'
        + '<div class="card"><div class="kpi-label">Tabungan bulan ini</div><div class="kpi-value kpi-good">' + rp(save) + '</div><div class="kpi-note">Umroh + DP Rumah + Dana Sekolah + Darurat</div></div>'
        + '<div class="card"><div class="kpi-label">Sisa bebas</div><div class="kpi-value">' + rp(mLeft) + '</div><div class="kpi-note">Belum dialokasikan — cadangan akhir bulan</div></div>'
        + '</div>'
        + '<div class="two-col" style="margin-top:14px">'
        + '<section class="card"><h2>Pengeluaran 6 bulan terakhir</h2><p class="sub">Batang oranye = November, masih berjalan s.d. 26 Nov. Garis hijau = pemasukan Rp14,38 jt.</p>'
        + '<canvas class="chart" id="bars" width="640" height="300" role="img" aria-label="Grafik batang pengeluaran Juni sampai November 2026"></canvas></section>'
        + '<section class="card"><h2>Kenapa November yang lengkap?</h2><p class="sub">Situs ini mencatat transaksi harian hanya sejak 1 November 2026. Oktober tersimpan sebagai total bulanan saja, Desember dibuka 1 Desember.</p>'
        + '<p>Di November, semua angka di halaman ini dihitung dari 43 transaksi bernama — klik <b>November 2026</b> di atas untuk melihat panel 50/30/20, Budget watch, dan Skenario Hemat.</p></section>'
        + '</div>';
      window.KRCharts.bars($('#bars'), D.monthly);
      bindMonthPicker();
      return;
    }

    app.innerHTML =
      '<div class="page-head"><h1>Uang keluarga bulan ini, jelas larinya 💰</h1>'
      + '<p>November 2026, Keluarga Santoso (4 orang, Banjarnegara). Gaji masuk 1 Nov, cicilan motor lunas 11 bulan lagi, Dana Sekolah Dimas 74,3% — tinggal Rp3.080.000 lagi. Pemasukan '
      + rp(inc) + ' · sudah dipakai ' + rp(spent) + ' · tabungan berjalan '
      + rp(save) + ' · sisa bebas ' + rp(left) + '.</p>'
      + '<div class="month-picker" role="group" aria-label="Pilih bulan">'
      + '<button class="btn ghost small" data-month-btn="2026-10">← Oktober 2026</button>'
      + '<button class="btn ghost small active" data-month-btn="2026-11">November 2026</button>'
      + '<button class="btn ghost small" data-month-btn="2026-12">Desember 2026 →</button>'
      + '</div></div>'
      + '<div class="grid g-4">'
      + '<div class="card"><div class="kpi-label">Pemasukan</div><div class="kpi-value">' + rp(inc) + '</div><div class="kpi-note">Gaji Ayah + Ibu + laba jualan online</div></div>'
      + '<div class="card"><div class="kpi-label">Sudah dipakai</div><div class="kpi-value">' + rp(spent) + '</div><div class="kpi-note kpi-warn">' + pct1(spent / inc) + ' dari pemasukan · s.d. 26 Nov</div></div>'
      + '<div class="card"><div class="kpi-label">Tabungan bulan ini</div><div class="kpi-value kpi-good">' + rp(save) + '</div><div class="kpi-note">Umroh + DP Rumah + Dana Sekolah + Darurat</div></div>'
      + '<div class="card"><div class="kpi-label">Sisa bebas</div><div class="kpi-value">' + rp(left) + '</div><div class="kpi-note">Belum dialokasikan — cadangan akhir bulan</div></div>'
      + '</div>'
      + '<section class="card" style="margin-top:14px"><h2>Anggaran 50/30/20 bulan ini</h2><p class="sub">Patokan: Kebutuhan 50% · Keinginan 30% · Tabungan 20% dari pemasukan Rp14.380.000. Baris abu-abu = rencana, baris berwarna = realisasi dari 43 transaksi November.</p>'
      + groups.map((g) => dualBars(g, inc)).join('')
      + '<p class="hint">Realisasi dijumlah 89,7% — sisanya <b>sisa bebas Rp1.485.810 (10,3%)</b> yang belum dialokasikan. Kebutuhan lewat patokan Rp718.900, tapi tabungan 29,2% menutupnya — keluarga ini menabung di atas patokan, bukan di bawah.</p></section>'
      + '<div class="grid g-2" style="margin-top:14px">'
      + '<section class="card"><h2>Budget watch — paling dekat ke batas</h2><p class="sub">Lima amplop dengan pemakaian tertinggi terhadap anggaran, s.d. 26 Nov.</p>'
      + watch.map((x, i) => {
          const st = statusOf(x.s, x.b);
          const leftX = x.b - x.s;
          return '<div class="watch-row"><span class="watch-rank' + (x.r >= 0.9 ? ' hot' : '') + '">' + (i + 1) + '</span>'
            + '<div class="watch-body"><div class="bar-row" style="margin:0"><span><b>' + x.e.icon + ' ' + esc(x.e.name) + '</b></span><span class="pill ' + st.cls + '">' + st.label + ' · ' + pct1(x.r) + '</span></div>'
            + '<div class="bar ' + st.bar + '"><i style="width:' + Math.min(100, x.r * 100).toFixed(1) + '%"></i></div></div>'
            + '<div class="watch-amt"><b>' + rp(x.s) + '</b><br><span class="hint">dari ' + rp(x.b) + ' · ' + (leftX >= 0 ? 'sisa ' + rp(leftX) : 'lewat ' + rp(-leftX)) + '</span></div></div>';
        }).join('')
      + '<p style="margin-top:10px"><a href="#/kategori">Lihat semua 9 amplop →</a></p></section>'
      + '<section class="card"><h2>Skenario Hemat — coba, langsung terhitung</h2><p class="sub">Klik satu atau beberapa skenario. Hematnya dialihkan ke tabungan — sisa dan ETA target berubah langsung.</p>'
      + D.scenarios.map((s) => '<div class="scenario' + (activeScenarios.has(s.id) ? ' on' : '') + '"><div class="scenario-top"><span><b>' + s.icon + ' ' + esc(s.title) + '</b></span><span class="scenario-save">hemat ' + rp(s.saving) + '/bln</span></div>'
          + '<p>' + esc(s.body) + '</p>'
          + '<button class="btn ' + (activeScenarios.has(s.id) ? '' : 'ghost') + ' small" data-scenario="' + s.id + '">' + (activeScenarios.has(s.id) ? '✓ Dipakai' : 'Pakai skenario ini') + '</button></div>').join('')
      + '<div class="scenario-result"><div class="bar-row" style="margin:0"><span>Hemat total</span><span class="pill ' + (scen.hemat > 0 ? 'ok' : 'info') + '">' + (scen.hemat > 0 ? 'Aktif' : 'Belum ada skenario') + '</span></div>'
      + '<div class="big" id="scen-hemat">' + rp(scen.hemat) + ' / bulan</div>'
      + '<p style="margin:6px 0">Sisa bebas jadi <b>' + rp(scen.sisaBaru) + '</b> · tabungan/bulan jadi <b>' + rp(scen.tabunganBaru) + '</b>.</p>'
      + '<p style="margin:0">DP Rumah: <b>' + scen.etaDP + ' bulan lagi</b> (tanpa skenario ' + scen.etaDP0 + ' bulan) · Dana Darurat: <b>' + scen.etaDarurat + ' bulan lagi</b> (tanpa skenario ' + scen.etaDarurat0 + ' bulan).</p></div>'
      + '</section></div>'
      + '<div class="two-col" style="margin-top:14px">'
      + '<section class="card"><h2>Ke mana uang pergi?</h2><p class="sub">Pembagian belanja 1–26 November 2026, per amplop.</p>'
      + '<canvas class="chart" id="donut" width="300" height="300" role="img" aria-label="Grafik donat pembagian belanja per kategori"></canvas>'
      + '<div class="legend" id="donut-legend"></div></section>'
      + '<section class="card"><h2>Pengeluaran 6 bulan terakhir</h2><p class="sub">Batang oranye = November, masih berjalan s.d. 26 Nov. Garis hijau = pemasukan Rp14,38 jt.</p>'
      + '<canvas class="chart" id="bars" width="640" height="300" role="img" aria-label="Grafik batang pengeluaran Juni sampai November 2026"></canvas>'
      + '<p class="hint">Rata-rata 5 bulan terakhir: <b>' + rp(9438860) + '/bulan</b>. November turun 7,7% dari rata-rata — belum ada belanja pakaian bulan ini.</p></section>'
      + '</div>'
      + '<section class="card" style="margin-top:14px"><h2>Target tabungan</h2><p class="sub">Empat target bernama, semua berjalan tiap tanggal 1 — Umroh 41,0% · DP Rumah 45,6% · Dana Sekolah 74,3% · Dana Darurat 22,3%.</p>'
      + '<canvas class="chart" id="goalbars" width="640" height="202" role="img" aria-label="Progres empat target tabungan"></canvas>'
      + '<p><a href="#/tabungan">Kelola tabungan &amp; kalkulator dana darurat →</a></p></section>'
      + '<section class="card" style="margin-top:14px"><h2>Transaksi terbaru</h2><p class="sub">Enam transaksi terakhir keluarga — lengkapnya di halaman Transaksi.</p>'
      + txTable(recent)
      + '<p><a href="#/transaksi">Lihat semua ' + txs.length + ' transaksi →</a></p></section>'
      + '<div class="strip" style="margin-top:14px">'
      + '<span class="item">📅 <b>Hari ini 26 Nov 2026</b> — <span>4 hari lagi gajian</span></span>'
      + '<span class="item">🛒 <b>Belanja harian tersisa Rp152.500</b> — <span>masak dari stok dulu</span></span>'
      + '<span class="item">🎯 <b>Dana Sekolah Dimas 74,3%</b> — <span>±5 bulan lagi lunas</span></span>'
      + '<span class="item">💡 <b>Listrik lewat anggaran</b> — <span>Rp28.400 di atas batas</span></span>'
      + '</div>'
      + '<section style="margin-top:14px"><h2 class="serif" style="color:var(--green-900);margin:0 0 10px">Tiga cara keluarga ini berhemat</h2>'
      + '<div class="tips">' + D.tips.map((t) => '<div class="card"><div class="tip-icon">' + t.icon + '</div><h3>' + esc(t.title) + '</h3><p class="sub" style="margin:0">' + esc(t.body) + '</p></div>').join('') + '</div></section>';

    // Gambar grafik + legenda.
    const slices = D.envelopes
      .map((e) => ({ label: e.name, value: spentOf(e.id), color: e.color }))
      .filter((s) => s.value > 0)
      .sort((a, b) => b.value - a.value);
    window.KRCharts.donut($('#donut'), slices);
    $('#donut-legend').innerHTML = slices.map((s) =>
      '<span><i style="background:' + s.color + '"></i>' + esc(s.label) + ' ' + pct1(s.value / spent) + '</span>').join('');
    window.KRCharts.bars($('#bars'), D.monthly);
    window.KRCharts.goalBars($('#goalbars'), D.goals.map((g) => ({ ...g, saved: savedOf(g) })));
    bindMonthPicker();
    bindScenarios();
  }

  // ---------- halaman: Kategori ----------
  function pageKategori() {
    const totalBudget = D.envelopes.reduce((a, e) => a + budgetOf(e), 0);
    const totalSpent = D.envelopes.reduce((a, e) => a + spentOf(e.id), 0);
    app.innerHTML =
      '<div class="page-head"><h1>Amplop anggaran 🧺</h1>'
      + '<p>Setiap rupiah punya amplopnya sebelum bulan berjalan. Total anggaran '
      + rp(totalBudget) + ' · terpakai ' + rp(totalSpent) + ' (' + pct1(totalSpent / totalBudget)
      + ') · sisa ' + rp(totalBudget - totalSpent) + '. Ubah angka anggaran langsung di kartunya — tersimpan di peramban Anda.</p></div>'
      + '<div class="toolbar" role="group" aria-label="Filter amplop">'
      + '<button class="btn ghost small" data-filter-env="all">Semua amplop</button>'
      + '<button class="btn ghost small" data-filter-env="ok">Aman</button>'
      + '<button class="btn ghost small" data-filter-env="warn">Hampir habis</button>'
      + '<button class="btn ghost small" data-filter-env="over">Lewat anggaran</button>'
      + '<span class="hint" id="env-count"></span></div>'
      + '<div class="env-grid" id="env-grid">'
      + D.envelopes.map((e) => envCard(e, true)).join('')
      + '</div>'
      + '<section style="margin-top:18px"><h2 class="serif" style="color:var(--green-900);margin:0 0 10px">Jatah per anggota keluarga</h2>'
      + '<div class="grid g-2">' + D.members.map(memberCard).join('') + '</div></section>';

    const grid = $('#env-grid');
    const applyFilter = (mode) => {
      let shown = 0;
      grid.querySelectorAll('[data-env]').forEach((card) => {
        const env = envById(card.dataset.env);
        const st = statusOf(spentOf(env.id), budgetOf(env));
        const show = mode === 'all'
          || (mode === 'ok' && st.cls === 'ok')
          || (mode === 'warn' && st.cls === 'warn')
          || (mode === 'over' && spentOf(env.id) > budgetOf(env));
        card.style.display = show ? '' : 'none';
        if (show) shown += 1;
      });
      $('#env-count').textContent = shown + ' dari ' + D.envelopes.length + ' amplop ditampilkan.';
    };
    document.querySelectorAll('[data-filter-env]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-filter-env]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        applyFilter(btn.dataset.filterEnv);
      });
    });
    applyFilter('all');
  }

  // ---------- halaman: Transaksi ----------
  let txFilter = { q: '', cat: 'all', month: '2026-11', sort: 'date-desc' };

  function filteredTxs() {
    let list = txs.filter((t) => {
      if (txFilter.month !== 'all' && !t.date.startsWith(txFilter.month)) return false;
      if (txFilter.cat !== 'all' && t.cat !== txFilter.cat) return false;
      if (txFilter.q && !(t.desc + ' ' + t.date).toLowerCase().includes(txFilter.q.toLowerCase())) return false;
      return true;
    });
    const by = {
      'date-desc': (a, b) => (a.date < b.date ? 1 : -1),
      'date-asc': (a, b) => (a.date > b.date ? 1 : -1),
      'amount-desc': (a, b) => b.amount - a.amount,
      'amount-asc': (a, b) => a.amount - b.amount,
    }[txFilter.sort];
    return list.sort(by);
  }

  function pageTransaksi() {
    const catOptions = '<option value="all">Semua kategori</option>'
      + '<option value="income">Pemasukan</option>'
      + D.envelopes.map((e) => '<option value="' + e.id + '">' + esc(e.name) + '</option>').join('');
    app.innerHTML =
      '<div class="page-head"><h1>Lacak belanja 📒</h1>'
      + '<p>Semua pemasukan dan pengeluaran Keluarga Santoso. Tambah, ubah, atau hapus — '
      + 'perubahan tersimpan di peramban Anda dan langsung mengubah total amplop, grafik, dan laporan.</p></div>'
      + '<section class="card" style="margin-bottom:14px"><h2>Tambah transaksi</h2>'
      + '<form id="tx-form"><div class="form-grid">'
      + '<div class="field"><label for="f-date">Tanggal</label><input id="f-date" type="date" value="' + todayISO() + '" min="2026-11-01" max="2026-11-30" required></div>'
      + '<div class="field"><label for="f-desc">Keterangan</label><input id="f-desc" type="text" placeholder="cth. Pasar — sayur & buah" maxlength="80" required></div>'
      + '<div class="field"><label for="f-cat">Kategori</label><select id="f-cat">' + D.envelopes.map((e) => '<option value="' + e.id + '">' + esc(e.name) + '</option>').join('') + '<option value="income">Pemasukan</option></select></div>'
      + '<div class="field"><label for="f-amount">Jumlah (Rp)</label><input id="f-amount" type="number" min="1000" step="100" placeholder="150000" required></div>'
      + '<div class="field"><label for="f-member">Anggota</label><select id="f-member">' + D.members.map((m) => '<option value="' + m.id + '">' + esc(m.name) + '</option>').join('') + '</select></div>'
      + '<div class="field" style="align-self:end"><button class="btn" type="submit" id="tx-submit">+ Tambah transaksi</button></div>'
      + '</div><p class="hint" id="tx-form-msg">Contoh cepat: tanggal 26 Nov, “Pasar — sayur”, Belanja Harian, Rp120.000, Ibu Sari.</p></form></section>'
      + '<section class="card"><h2>Daftar transaksi</h2>'
      + '<div class="toolbar">'
      + '<input type="search" id="f-q" placeholder="Cari keterangan… (cth. pasar, PLN)" aria-label="Cari transaksi" value="' + esc(txFilter.q) + '">'
      + '<select id="f-cat-filter" aria-label="Filter kategori">' + catOptions + '</select>'
      + '<select id="f-month" aria-label="Filter bulan"><option value="2026-11">November 2026</option><option value="2026-10">Oktober 2026</option><option value="all">Semua bulan</option></select>'
      + '<select id="f-sort" aria-label="Urutkan"><option value="date-desc">Terbaru dulu</option><option value="date-asc">Terlama dulu</option><option value="amount-desc">Jumlah terbesar</option><option value="amount-asc">Jumlah terkecil</option></select>'
      + '<button class="btn ghost" id="csv-btn">⬇ Unduh CSV</button>'
      + '</div>'
      + '<div id="tx-list"></div>'
      + '<p class="hint" id="tx-summary"></p>'
      + '</section>';

    const renderList = () => {
      const list = filteredTxs();
      $('#tx-list').innerHTML = txTable(list);
      const out = list.filter((t) => t.cat !== 'income').reduce((a, t) => a + t.amount, 0);
      const inc = list.filter((t) => t.cat === 'income').reduce((a, t) => a + t.amount, 0);
      $('#tx-summary').textContent = list.length + ' transaksi ditampilkan · pemasukan '
        + rp(inc) + ' · pengeluaran ' + rp(out) + '.';
    };

    $('#f-q').value = txFilter.q;
    $('#f-cat-filter').value = txFilter.cat;
    $('#f-month').value = txFilter.month;
    $('#f-sort').value = txFilter.sort;
    $('#f-q').addEventListener('input', (e) => { txFilter.q = e.target.value; renderList(); });
    $('#f-cat-filter').addEventListener('change', (e) => { txFilter.cat = e.target.value; renderList(); });
    $('#f-month').addEventListener('change', (e) => { txFilter.month = e.target.value; renderList(); });
    $('#f-sort').addEventListener('change', (e) => { txFilter.sort = e.target.value; renderList(); });
    $('#csv-btn').addEventListener('click', downloadCSV);
    $('#tx-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const amount = Number($('#f-amount').value);
      if (!amount || amount < 1000) { $('#tx-form-msg').textContent = 'Jumlah minimal Rp1.000.'; return; }
      const nt = {
        id: 'u' + Date.now(),
        date: $('#f-date').value || todayISO(),
        desc: $('#f-desc').value.trim(),
        cat: $('#f-cat').value,
        member: $('#f-member').value,
        amount,
      };
      txs.push(nt);
      store.write('kr-tx-v1', txs);
      $('#tx-form-msg').textContent = '✓ Ditambahkan: ' + nt.desc + ' — ' + rp(nt.amount) + '. Total amplop ikut berubah.';
      $('#f-desc').value = '';
      $('#f-amount').value = '';
      renderList();
    });
    renderList();
  }

  function downloadCSV() {
    const list = filteredTxs();
    const head = 'Tanggal,Keterangan,Kategori,Anggota,Jumlah (Rp)\n';
    const rows = list.map((t) => [
      t.date,
      '"' + t.desc.replace(/"/g, '""') + '"',
      t.cat === 'income' ? 'Pemasukan' : (envById(t.cat)?.name || t.cat),
      memberById(t.member)?.name || '',
      t.cat === 'income' ? t.amount : -t.amount,
    ].join(',')).join('\n');
    const blob = new Blob([head + rows], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'transaksi-keluarga-santoso-nov-2026.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // ---------- halaman: Tabungan ----------
  function pageTabungan() {
    const totalSaved = D.goals.reduce((a, g) => a + savedOf(g), 0);
    const totalTarget = D.goals.reduce((a, g) => a + g.target, 0);
    app.innerHTML =
      '<div class="page-head"><h1>Tabungan &amp; masa depan 🎯</h1>'
      + '<p>Empat target bernama, disisihkan tanggal 1 sebelum belanja. Terkumpul '
      + rp(totalSaved) + ' dari target ' + rp(totalTarget) + ' (' + pct1(totalSaved / totalTarget)
      + '). Tambah setoran di bawah — tersimpan di peramban Anda.</p></div>'
      + '<div class="grid g-2">' + D.goals.map(goalCard).join('') + '</div>'
      + '<section class="card" style="margin-top:14px"><h2>Tambah setoran</h2>'
      + '<form id="deposit-form"><div class="form-grid">'
      + '<div class="field"><label for="d-goal">Target</label><select id="d-goal">'
      + D.goals.map((g) => '<option value="' + g.id + '">' + esc(g.name) + '</option>').join('') + '</select></div>'
      + '<div class="field"><label for="d-amount">Jumlah setoran (Rp)</label><input id="d-amount" type="number" min="10000" step="10000" placeholder="250000" required></div>'
      + '<div class="field"><label for="d-date">Tanggal</label><input id="d-date" type="date" value="' + todayISO() + '" required></div>'
      + '<div class="field" style="align-self:end"><button class="btn" type="submit">+ Simpan setoran</button></div>'
      + '</div><p class="hint" id="deposit-msg">Setoran menambah progres target dan mengurangi sisa bebas bulan ini.</p></form></section>'
      + '<section class="card" style="margin-top:14px"><h2>Kalkulator dana darurat 🛟</h2>'
      + '<p class="sub">Aturan keluarga ini: dana darurat = <b>6 × pengeluaran bulanan</b>. '
      + 'Pengeluaran rata-rata 5 bulan terakhir Rp9.438.860, jadi targetnya Rp56.633.160. '
      + 'Masukkan pengeluaran bulanan Anda sendiri untuk menghitung target Anda.</p>'
      + '<form id="calc-form"><div class="form-grid" style="grid-template-columns:repeat(3,1fr)">'
      + '<div class="field"><label for="c-expense">Pengeluaran/bulan (Rp)</label><input id="c-expense" type="number" min="100000" step="10000" value="9438860" required></div>'
      + '<div class="field"><label for="c-have">Dana darurat yang sudah ada (Rp)</label><input id="c-have" type="number" min="0" step="10000" value="12600000" required></div>'
      + '<div class="field"><label for="c-months">Target terkumpul dalam (bulan)</label><input id="c-months" type="number" min="1" max="60" value="12" required></div>'
      + '</div></form>'
      + '<div class="calc-out" id="calc-out" style="margin-top:12px"></div>'
      + '<p class="hint">Dana darurat keluarga ini disimpan di rekening terpisah (bukan dompet harian) supaya tidak terpakai untuk belanja.</p></section>';

    const renderCalc = () => {
      const exp = Number($('#c-expense').value) || 0;
      const have = Number($('#c-have').value) || 0;
      const months = Math.max(1, Number($('#c-months').value) || 12);
      const target = exp * 6;
      const gap = Math.max(0, target - have);
      const perMonth = Math.ceil(gap / months / 1000) * 1000;
      const pct = target > 0 ? Math.min(100, (have / target) * 100) : 0;
      $('#calc-out').innerHTML =
        '<div class="bar-row"><span>Target dana darurat (6 × ' + rp(exp) + ')</span><span class="pill ' + (pct >= 100 ? 'ok' : pct >= 50 ? 'warn' : 'info') + '">' + pct.toFixed(1).replace('.', ',') + '% tercapai</span></div>'
        + '<div class="big">' + rp(target) + '</div>'
        + '<div class="bar" style="margin:10px 0"><i style="width:' + pct.toFixed(1) + '%;background:' + (pct >= 70 ? '#15803d' : '#b45309') + '"></i></div>'
        + '<p style="margin:6px 0">Sudah ada <b>' + rp(have) + '</b> · masih kurang <b>' + rp(gap) + '</b>. '
        + 'Supaya lunas dalam ' + months + ' bulan, sisihkan <b>' + rp(perMonth) + ' per bulan</b>.'
        + (gap === 0 ? ' Dana darurat Anda sudah aman. 🎉' : '') + '</p>';
    };
    ['c-expense', 'c-have', 'c-months'].forEach((id) => {
      $('#' + id).addEventListener('input', renderCalc);
    });
    renderCalc();

    $('#deposit-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const gid = $('#d-goal').value;
      const amt = Number($('#d-amount').value);
      if (!amt || amt < 10000) { $('#deposit-msg').textContent = 'Setoran minimal Rp10.000.'; return; }
      goalExtra[gid] = (goalExtra[gid] || 0) + amt;
      store.write('kr-goals-extra-v1', goalExtra);
      const g = D.goals.find((x) => x.id === gid);
      $('#deposit-msg').textContent = '✓ Setoran ' + rp(amt) + ' ke ' + g.name + ' tersimpan. Terkumpul sekarang ' + rp(savedOf(g)) + ' (' + pct1(savedOf(g) / g.target) + ').';
      render();
    });
  }

  // ---------- halaman: Laporan ----------
  function pageLaporan() {
    const inc = incomeTotal();
    const spent = spentTotal();
    const save = savingsMonthly();
    const rows = [...D.envelopes]
      .map((e) => ({ e, s: spentOf(e.id), b: budgetOf(e) }))
      .sort((a, b) => b.s - a.s);
    const avg5 = D.monthly.slice(0, 5).reduce((a, m) => a + m.spent, 0) / 5;
    app.innerHTML =
      '<div class="page-head"><h1>Laporan November 2026 📊</h1>'
      + '<p>Ringkasan akhir bulan Keluarga Santoso — semua angka dihitung dari '
      + txs.length + ' transaksi yang tercatat. Pemasukan ' + rp(inc)
      + ' · pengeluaran ' + rp(spent) + ' · tabungan ' + rp(save)
      + ' · sisa bebas ' + rp(remaining()) + '.</p></div>'
      + '<div class="grid g-3">'
      + '<div class="card"><div class="kpi-label">Tingkat tabungan</div><div class="kpi-value">' + pct1(save / inc) + '</div><div class="kpi-note">Tabungan ' + rp(save) + ' dari pemasukan ' + rp(inc) + ' — di atas patokan 20%</div></div>'
      + '<div class="card"><div class="kpi-label">Pengeluaran vs rata-rata</div><div class="kpi-value">' + rp(spent) + '</div><div class="kpi-note">Rata-rata 5 bulan terakhir ' + rp(avg5) + ' — turun ' + pct1((avg5 - spent) / avg5) + '</div></div>'
      + '<div class="card"><div class="kpi-label">Amplop lewat anggaran</div><div class="kpi-value kpi-bad">1 dari 9</div><div class="kpi-note">Listrik &amp; Air lewat Rp28.400 (104,1%) — token kedua 21 Nov</div></div>'
      + '</div>'
      + '<section class="card" style="margin-top:14px"><h2>Pengeluaran 6 bulan terakhir</h2><p class="sub">November (oranye) masih berjalan s.d. 26 Nov.</p>'
      + '<canvas class="chart" id="bars2" width="640" height="300" role="img" aria-label="Grafik batang pengeluaran Juni sampai November 2026"></canvas></section>'
      + '<section class="card" style="margin-top:14px"><h2>Perbandingan amplop — terpakai vs anggaran</h2>'
      + '<div class="table-wrap"><table><thead><tr><th>Amplop</th><th class="num">Anggaran</th><th class="num">Terpakai</th><th class="num">Sisa</th><th class="num">Pakai</th><th>Status</th></tr></thead><tbody>'
      + rows.map((x) => {
          const st = statusOf(x.s, x.b);
          return '<tr><td>' + x.e.icon + ' ' + esc(x.e.name) + '</td>'
            + '<td class="num">' + rp(x.b) + '</td><td class="num">' + rp(x.s) + '</td>'
            + '<td class="num">' + rp(x.b - x.s) + '</td>'
            + '<td class="num">' + pct1(x.s / x.b) + '</td>'
            + '<td><span class="pill ' + st.cls + '">' + st.label + '</span></td></tr>';
        }).join('')
      + '</tbody></table></div></section>'
      + '<section style="margin-top:14px"><h2 class="serif" style="color:var(--green-900);margin:0 0 10px">Apa yang kami pelajari bulan ini</h2>'
      + '<div class="grid g-2">' + D.insights.map((ins) => '<div class="card"><div class="tip-icon">' + ins.icon + '</div><h3>' + esc(ins.title) + '</h3><p class="sub" style="margin:0">' + esc(ins.body) + '</p></div>').join('') + '</div></section>';
    window.KRCharts.bars($('#bars2'), D.monthly);
  }

  // ---------- halaman: Tentang ----------
  function pageTentang() {
    app.innerHTML =
      '<div class="page-head"><h1>Tentang KeluargaRapi 👨‍👩‍👧‍👦</h1>'
      + '<p>Situs ini dibuat untuk satu keluarga Indonesia — Ayah Budi, Ibu Sari, Dimas (kelas 5 SD), dan Putri (kelas 2 SMP) di Banjarnegara — supaya setiap rupiah punya tempat dan cerita.</p></div>'
      + '<div class="grid g-2">'
      + '<section class="card"><h2>Metode amplop keluarga</h2><p class="sub">Setiap tanggal 1, pemasukan langsung dibagi ke amplop dan target tabungan — sebelum belanja apa pun.</p>'
      + D.method.map((m) => '<p><span class="pill ok" style="font-size:14px">' + m.pct + '</span> <b>' + esc(m.title) + '</b><br><span class="hint">' + esc(m.body) + '</span></p>').join('')
      + '</section>'
      + '<section class="card"><h2>Keluarga Santoso</h2><p class="sub">Empat orang, satu dompet.</p>'
      + D.members.map((m) => '<p><b>' + esc(m.name) + '</b> — ' + esc(m.role) + '<br><span class="hint">' + esc(m.note) + ' · jatah ' + rp(m.allowance) + '/bulan.</span></p>').join('')
      + '<p class="hint">Kota: Banjarnegara, Jawa Tengah · Periode data: 1–26 November 2026.</p></section>'
      + '</div>'
      + '<section class="card" style="margin-top:14px"><h2>Privasi &amp; cara kerja</h2>'
      + '<p>Semua perhitungan terjadi di peramban Anda. Situs ini <b>tidak mengirim data apa pun</b> ke server mana pun — tidak ada pelacak, tidak ada iklan, tidak ada akun. '
      + 'Transaksi, anggaran, dan setoran yang Anda ubah tersimpan di <b>localStorage</b> peramban Anda sendiri.</p>'
      + '<p>Angka contoh di situs ini adalah data keluarga Santoso untuk November 2026. '
      + 'Grafik digambar dengan Canvas tanpa library, dan seluruh situs bekerja tanpa koneksi internet.</p>'
      + '<div class="toolbar"><button class="btn ghost" id="reset-btn">Kembalikan data contoh</button>'
      + '<span class="hint" id="reset-msg">Menghapus semua perubahan Anda dan mengembalikan 43 transaksi contoh.</span></div></section>';
    $('#reset-btn').addEventListener('click', () => {
      localStorage.removeItem('kr-tx-v1');
      localStorage.removeItem('kr-budgets-v1');
      localStorage.removeItem('kr-goals-extra-v1');
      txs = D.transactions.map((t) => ({ ...t }));
      budgetOverride = {};
      goalExtra = {};
      store.write('kr-tx-v1', txs);
      $('#reset-msg').textContent = '✓ Data contoh dipulihkan. Muat ulang halaman untuk melihat angka awal.';
    });
  }

  // ---------- router ----------
  function render() {
    const r = route();
    setActiveNav(r);
    window.scrollTo(0, 0);
    if (r === 'kategori') pageKategori();
    else if (r === 'transaksi') pageTransaksi();
    else if (r === 'tabungan') pageTabungan();
    else if (r === 'laporan') pageLaporan();
    else if (r === 'tentang') pageTentang();
    else pageHome();
  }

  // ---------- aksi global (delegasi: ubah/hapus transaksi, simpan anggaran) ----------
  document.addEventListener('click', (e) => {
    const del = e.target.closest('[data-del-tx]');
    if (del) {
      const t = txs.find((x) => x.id === del.dataset.delTx);
      if (t && confirm('Hapus transaksi "' + t.desc + '" (' + rp(t.amount) + ')?')) {
        txs = txs.filter((x) => x.id !== t.id);
        store.write('kr-tx-v1', txs);
        render();
      }
      return;
    }
    const edit = e.target.closest('[data-edit-tx]');
    if (edit) {
      const t = txs.find((x) => x.id === edit.dataset.editTx);
      if (!t) return;
      const desc = prompt('Keterangan transaksi:', t.desc);
      if (desc === null) return;
      const amount = Number(prompt('Jumlah (Rp):', String(t.amount)));
      if (!amount || amount < 1000) { alert('Jumlah tidak valid — minimal Rp1.000.'); return; }
      t.desc = desc.trim() || t.desc;
      t.amount = amount;
      store.write('kr-tx-v1', txs);
      render();
      return;
    }
    const save = e.target.closest('[data-save-budget]');
    if (save) {
      const input = document.querySelector('[data-budget-input="' + save.dataset.saveBudget + '"]');
      const val = Number(input?.value);
      if (!val || val < 0) { alert('Anggaran tidak valid.'); return; }
      budgetOverride[save.dataset.saveBudget] = val;
      store.write('kr-budgets-v1', budgetOverride);
      render();
    }
  });

  window.addEventListener('hashchange', render);
  render();
})();

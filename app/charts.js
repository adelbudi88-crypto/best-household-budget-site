// KeluargaRapi — grafik Canvas tanpa library dan tanpa network.
// Donat pembagian belanja per kategori + batang pengeluaran 6 bulan.
// Semua digambar ulang dari data (data.js) setiap kali halaman dirender,
// dengan skala HiDPI supaya tajam di layar ponsel maupun desktop.
'use strict';

window.KRCharts = (function () {
  // Siapkan kanvas dengan skala perangkat; kembalikan konteks 2D.
  function ctx2d(canvas, cssW, cssH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    // v3: JANGAN set style.height inline — tinggi tampilan diatur CSS
    // (width:100%; height:auto) supaya kanvas berskala proporsional dan
    // aturan .donut-mini (tinggi 140px) bisa berlaku.
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);
    return ctx;
  }

  function rp(n) {
    return 'Rp' + Math.round(n).toLocaleString('id-ID');
  }

  // Donat: irisan per kategori + total di tengah + legenda di bawah.
  // v3: ukuran kompak 280x240 supaya muat berdampingan dengan panel
  // 50/30/20 di layar pertama (sebelumnya 300x300).
  function donut(canvas, slices) {
    const W = 280, H = 240;
    const ctx = ctx2d(canvas, W, H);
    const total = slices.reduce((a, s) => a + s.value, 0);
    const cx = W / 2, cy = H / 2 - 6, r = 88, inner = 54;
    let angle = -Math.PI / 2;
    for (const s of slices) {
      if (s.value <= 0) continue;
      const sweep = (s.value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, angle, angle + sweep);
      ctx.closePath();
      ctx.fillStyle = s.color;
      ctx.fill();
      angle += sweep;
    }
    // Lubang tengah.
    ctx.beginPath();
    ctx.arc(cx, cy, inner, 0, Math.PI * 2);
    ctx.fillStyle = '#fffdf7';
    ctx.fill();
    // Garis pemisah antar irisan (digambar SEBELUM teks tengah supaya
    // garis radialnya tidak melintasi tulisan).
    ctx.strokeStyle = '#fffdf7';
    ctx.lineWidth = 2;
    angle = -Math.PI / 2;
    for (const s of slices) {
      if (s.value <= 0) continue;
      const sweep = (s.value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, angle, angle + sweep);
      ctx.closePath();
      ctx.stroke();
      angle += sweep;
    }
    // Total di tengah — teks pendek supaya muat di lubang donat (Ø 132px).
    ctx.fillStyle = '#14532d';
    ctx.font = '700 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Total belanja', cx, cy - 8);
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText('Rp' + (total / 1000000).toFixed(2).replace('.', ',') + ' jt', cx, cy + 12);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#78716c';
    ctx.fillText('1–26 Nov 2026', cx, cy + 30);
    return total;
  }

  // Batang: pengeluaran per bulan + garis pemasukan (garis putus-putus).
  // v3: tinggi 170 (sebelumnya 300, lalu 220) supaya muat di layar pertama.
  function bars(canvas, months) {
    const W = 640, H = 170;
    const ctx = ctx2d(canvas, W, H);
    const padL = 58, padR = 14, padT = 18, padB = 24;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const maxV = 16000000;
    const bw = Math.min(64, (plotW / months.length) * 0.58);
    const step = plotW / months.length;
    // Garis grid + label rupiah.
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#78716c';
    ctx.textAlign = 'right';
    for (let v = 0; v <= maxV; v += 4000000) {
      const y = padT + plotH - (v / maxV) * plotH;
      ctx.strokeStyle = '#e7e5e4';
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
      ctx.fillText(v === 0 ? '0' : 'Rp' + (v / 1000000) + ' jt', padL - 8, y + 4);
    }
    // Garis pemasukan Rp14,38 jt.
    const incY = padT + plotH - (14380000 / maxV) * plotH;
    ctx.strokeStyle = '#16a34a';
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(padL, incY); ctx.lineTo(W - padR, incY); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#15803d';
    ctx.textAlign = 'left';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillText('Pemasukan Rp14,38 jt', padL + 6, incY - 6);
    // Batang.
    months.forEach((m, i) => {
      const x = padL + step * i + (step - bw) / 2;
      const h = (m.spent / maxV) * plotH;
      const y = padT + plotH - h;
      ctx.fillStyle = m.partial ? '#f59e0b' : '#15803d';
      ctx.beginPath();
      ctx.roundRect(x, y, bw, h, [5, 5, 0, 0]);
      ctx.fill();
      ctx.fillStyle = '#1c1917';
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText((m.spent / 1000000).toFixed(2).replace('.', ',') + ' jt', x + bw / 2, y - 6);
      ctx.fillStyle = '#78716c';
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText(m.label + (m.partial ? ' *' : ''), x + bw / 2, H - 10);
    });
    return true;
  }

  // Batang horizontal mini untuk progres target tabungan (dipakai di Beranda).
  // Dipanggil setelah render; tinggi kanvas menyesuaikan jumlah target.
  function goalBars(canvas, goals) {
    const W = 640, H = 26 + goals.length * 44;
    const ctx = ctx2d(canvas, W, H);
    const labelW = 150, barX = labelW + 8, barW = W - barX - 64;
    goals.forEach((g, i) => {
      const y = 14 + i * 44;
      const pct = Math.min(100, (g.saved / g.target) * 100);
      ctx.fillStyle = '#1c1917';
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(g.name, 0, y + 12);
      ctx.fillStyle = '#e7e5e4';
      ctx.beginPath(); ctx.roundRect(barX, y, barW, 14, 7); ctx.fill();
      ctx.fillStyle = pct >= 70 ? '#15803d' : pct >= 40 ? '#b45309' : '#0369a1';
      ctx.beginPath(); ctx.roundRect(barX, y, Math.max(10, barW * pct / 100), 14, 7); ctx.fill();
      ctx.fillStyle = '#14532d';
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.fillText(pct.toFixed(1).replace('.', ',') + '%', barX + barW + 8, y + 12);
      ctx.fillStyle = '#78716c';
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText(rp(g.saved) + ' / ' + rp(g.target), 0, y + 32);
    });
    return true;
  }

  return { donut, bars, goalBars, rp };
})();

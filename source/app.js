(() => {
'use strict';
const IMGS = __IMGS__;
const META = __META__;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const S = 2048;

const TEMPLATES = {
  hd: { label: 'Hitam Depan',    realWidthCm: 52, shirtChestWidthPx: META.hd.body, centerX: META.hd.cx, centerY: META.hd.cy },
  hb: { label: 'Hitam Belakang', realWidthCm: 52, shirtChestWidthPx: META.hb.body, centerX: META.hb.cx, centerY: META.hb.cy },
  pd: { label: 'Putih Depan',    realWidthCm: 52, shirtChestWidthPx: META.pd.body, centerX: META.pd.cx, centerY: META.pd.cy },
  pb: { label: 'Putih Belakang', realWidthCm: 52, shirtChestWidthPx: META.pb.body, centerX: META.pb.cx, centerY: META.pb.cy }
};
const bkey = (view, color) => (color === 'black' ? 'h' : 'p') + (view === 'back' ? 'b' : 'd');   // lengan memakai foto depan

const st = {
  view: 'front', color: 'black', zoom: 100, dpi: 300,
  slots: {
    front:  { img: null, name: '', wCm: 21, rot: 0, op: 100, flip: false, dx: 0, dy: 0 },
    back:   { img: null, name: '', wCm: 21, rot: 0, op: 100, flip: false, dx: 0, dy: 0 },
    sleeve: { img: null, name: '', wCm: 8,  rot: 0, op: 100, flip: false, dx: 0, dy: 0 }
  }
};
const slotName = () => (st.view === 'sleeve' ? 'sleeve' : st.view);
const slot = () => st.slots[slotName()];
const sideOf = () => (st.view === 'back' ? 'back' : 'front');
const pxPerCm = key => { const t = TEMPLATES[key]; return (t.shirtChestWidthPx || META[key].body) / t.realWidthCm; };

/* ---------- aset ---------- */
const imgs = {};
const loadAll = () => Promise.all(Object.entries(IMGS).map(([k, src]) => new Promise((res, rej) => {
  const i = new Image(); i.onload = () => { imgs[k] = i; res(); }; i.onerror = rej; i.src = src;
})));

/* ---------- kanvas ---------- */
const mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
const scrA = mk(), scrT = mk();
const cA = scrA.getContext('2d'), cT = scrT.getContext('2d');
[cA, cT].forEach(c => { c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; });

function placementsFor(side, key) {
  const m = META[key], ppc = pxPerCm(key), t = TEMPLATES[key], list = [];
  const main = st.slots[side];
  if (main.img) list.push({ s: main, x: t.centerX + main.dx, y: t.centerY + main.dy, rot: main.rot, flip: main.flip, w: main.wCm * ppc });
  const sl = st.slots.sleeve;
  if (sl.img) {
    const [x0, y0, x1, y1] = m.bb, bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    const lx = x0 + bw * 0.127 + sl.dx, ly = y0 + bh * 0.33 + sl.dy;
    const w = sl.wCm * ppc;
    list.push({ s: sl, x: lx, y: ly, rot: sl.rot, flip: sl.flip, w });
    list.push({ s: sl, x: 2 * t.centerX - lx, y: ly, rot: -sl.rot, flip: !sl.flip, w });
  }
  return list;
}
function drawArt(ctx, p) {
  const img = p.s.img, w = p.w, h = w * img.naturalHeight / img.naturalWidth;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot * Math.PI / 180);
  if (p.flip) ctx.scale(-1, 1);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
}
/* satu fungsi untuk preview dan export; hasil digambar di ruang kerja 2048 x 2048 */
function draw(ctx, side, color) {
  const key = bkey(side, color), mock = imgs[key];
  ctx.clearRect(0, 0, S, S);
  cT.globalCompositeOperation = 'source-over'; cT.globalAlpha = 1; cT.clearRect(0, 0, S, S);
  cT.drawImage(mock, 0, 0);
  const blend = imgs[side === 'back' ? 'bb' : 'bd'];
  for (const p of placementsFor(side, key)) {
    cA.globalCompositeOperation = 'source-over'; cA.globalAlpha = 1; cA.clearRect(0, 0, S, S);
    drawArt(cA, p);
    if (color === 'black') {
      cA.globalCompositeOperation = 'multiply'; cA.drawImage(blend, 0, 0);
      cA.globalCompositeOperation = 'destination-in'; drawArt(cA, p);
      cT.globalAlpha = p.s.op / 100;
      cT.globalCompositeOperation = 'screen'; cT.drawImage(scrA, 0, 0);
    } else {
      // 1. Gambar tekstur kaos putih di atas artwork dengan mode multiply
      cA.globalCompositeOperation = 'multiply'; cA.drawImage(mock, 0, 0);
      // 2. Potong (clip) tekstur tersebut agar hanya berada di dalam area artwork
      cA.globalCompositeOperation = 'destination-in'; drawArt(cA, p);
      // 3. Tempel ke kaos putih dengan multiply agar menyatu sempurna dengan kain
      cT.globalAlpha = p.s.op / 100;
      cT.globalCompositeOperation = 'multiply'; cT.drawImage(scrA, 0, 0);
    }
  }
  cT.globalAlpha = 1;
  cT.globalCompositeOperation = 'destination-atop'; cT.drawImage(mock, 0, 0);   // artwork tidak keluar dari bentuk kaos
  cT.globalCompositeOperation = 'source-over';
  ctx.drawImage(scrT, 0, 0);
}

const cv = $('#cv'), cx = cv.getContext('2d');
cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
let raf = 0;
const render = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; if (!imgs.hd) return; draw(cx, sideOf(), st.color); }); };

/* ---------- ukuran cetak ---------- */
const fmt = (n, d = 1) => n.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function refreshInfo() {
  const s = slot(), key = bkey(sideOf(), st.color);
  const out = $('#info');
  if (!s.img) {
    out.innerHTML = '<div><dt>Desain</dt><dd>Belum ada artwork</dd></div>';
    $('#dpiWarn').hidden = true; $('#exportInfo').textContent = 'Upload PNG untuk mulai.';
    return;
  }
  const wpx = Math.round(s.wCm / 2.54 * st.dpi), hpx = Math.round(wpx * s.img.naturalHeight / s.img.naturalWidth);
  const srcDpi = Math.round(s.img.naturalWidth / (s.wCm / 2.54));
  out.innerHTML =
    `<div><dt>Desain</dt><dd>${wpx.toLocaleString('id-ID')} × ${hpx.toLocaleString('id-ID')} px</dd></div>` +
    `<div><dt>Megapiksel</dt><dd>${fmt(wpx * hpx / 1e6, 1)} MP</dd></div>` +
    `<div><dt>Resolusi sumber</dt><dd>${srcDpi.toLocaleString('id-ID')} DPI</dd></div>`;
  const warn = $('#dpiWarn');
  warn.hidden = srcDpi >= 150;
  warn.textContent = srcDpi < 150 ? `Resolusi sumber ${srcDpi} DPI, di bawah 150 DPI. Cetak bisa terlihat pecah.` : '';
  $('#exportInfo').textContent = `Desain siap diunduh · ${fmt(s.wCm, 1)} cm · ${st.dpi} DPI`;
}
function refreshPos() {
  const s = slot(), key = bkey(sideOf(), st.color), ppc = pxPerCm(key);
  $('#posX').textContent = fmt(s.dx / ppc, 2); $('#posY').textContent = fmt(s.dy / ppc, 2);
}
function syncControls() {
  const s = slot();
  $$('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === st.view)));
  $$('[data-color]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.color === st.color)));
  $('#rot').value = s.rot; $('#rotV').textContent = s.rot + '°';
  $('#op').value = s.op; $('#opV').textContent = s.op + '%';
  $('#flip').setAttribute('aria-pressed', String(s.flip));
  $('#artW').value = s.wCm;
  $('#fname').textContent = s.img ? s.name : 'Belum ada file';
  $('#shirtW').value = TEMPLATES.hd.realWidthCm;
  $('#dpi').value = st.dpi;
  $$('[data-dpi]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.dpi === st.dpi)));
  $$('[data-w]').forEach(b => b.setAttribute('aria-pressed', String(Math.abs(+b.dataset.w - s.wCm) < 0.05)));
  $('#baseLabel').textContent = 'Base: ' + TEMPLATES[bkey(sideOf(), st.color)].label;
  $('#zoomV').textContent = 'Zoom ' + st.zoom + '%';
  $('#zin').disabled = st.zoom >= 300; $('#zout').disabled = st.zoom <= 100;
  const dis = !s.img;
  ['rot', 'op', 'flip', 'artW', 'cen'].forEach(id => { $('#' + id).disabled = dis; });
  $$('[data-step]').forEach(b => { b.disabled = dis; });
  $$('[data-w]').forEach(b => { b.disabled = dis; });
  refreshInfo(); refreshPos();
}
const viewer = $('#viewer');
function applyZoom(keepCenter = true) {
  const base = Math.max(120, Math.min(viewer.clientWidth, viewer.clientHeight));
  const fx = keepCenter ? (viewer.scrollLeft + viewer.clientWidth / 2) / (cv.offsetWidth || 1) : .5;
  const fy = keepCenter ? (viewer.scrollTop + viewer.clientHeight / 2) / (cv.offsetHeight || 1) : .5;
  cv.style.width = cv.style.height = base * st.zoom / 100 + 'px';
  viewer.scrollLeft = fx * cv.offsetWidth - viewer.clientWidth / 2;
  viewer.scrollTop = fy * cv.offsetHeight - viewer.clientHeight / 2;
}
const setZoom = z => { st.zoom = clamp(z, 100, 300); applyZoom(); syncControls(); };
$('#zin').onclick = () => setZoom(st.zoom + 25);
$('#zout').onclick = () => setZoom(st.zoom - 25);
$('#zreset').onclick = () => { st.zoom = 100; applyZoom(false); syncControls(); };
addEventListener('resize', () => applyZoom());

/* ---------- kontrol ---------- */
$$('[data-view]').forEach(b => b.onclick = () => { st.view = b.dataset.view; syncControls(); render(); });
$$('[data-color]').forEach(b => b.onclick = () => { st.color = b.dataset.color; syncControls(); render(); });
$('#rot').oninput = e => { slot().rot = +e.target.value; $('#rotV').textContent = slot().rot + '°'; render(); };
$('#op').oninput = e => { slot().op = +e.target.value; $('#opV').textContent = slot().op + '%'; render(); };
$('#flip').onclick = () => { slot().flip = !slot().flip; syncControls(); render(); };
$('#artW').onchange = e => { slot().wCm = clamp(+e.target.value || 1, 1, 100); syncControls(); render(); };
$$('[data-w]').forEach(b => b.onclick = () => { slot().wCm = +b.dataset.w; syncControls(); render(); });
$('#shirtW').onchange = e => { const v = clamp(+e.target.value || 52, 30, 100); Object.values(TEMPLATES).forEach(t => t.realWidthCm = v); syncControls(); render(); };
$$('[data-dpi]').forEach(b => b.onclick = () => { st.dpi = +b.dataset.dpi; syncControls(); });
$('#dpi').onchange = e => { st.dpi = clamp(Math.round(+e.target.value) || 300, 72, 1200); syncControls(); };

$('#pick').onclick = () => $('#file').click();
$('#file').onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  const url = URL.createObjectURL(f), im = new Image();
  im.onload = () => {
    const s = slot(); s.img = im; s.name = f.name;
    s.wCm = clamp(Math.round((im.naturalWidth / st.dpi) * 2.54 * 10) / 10, 1, 100);   // ukuran asli artwork pada DPI aktif
    s.dx = s.dy = 0; syncControls(); render();
  };
  im.src = url; e.target.value = '';
};

/* panah: 0,25 cm per klik, tahan untuk jalan terus */
const stepPx = () => Math.max(1, pxPerCm(bkey(sideOf(), st.color)) * 0.25);
const move = dir => { const s = slot(), p = stepPx(); if (dir === 'l') s.dx -= p; if (dir === 'r') s.dx += p; if (dir === 'u') s.dy -= p; if (dir === 'd') s.dy += p; refreshPos(); render(); };
let t1 = 0, t2 = 0;
const stop = () => { clearTimeout(t1); clearInterval(t2); };
$$('[data-step]').forEach(b => {
  b.addEventListener('pointerdown', e => { if (b.disabled) return; e.preventDefault(); stop(); move(b.dataset.step); t1 = setTimeout(() => { t2 = setInterval(() => move(b.dataset.step), 35); }, 350); });
  ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(ev => b.addEventListener(ev, stop));
  b.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); move(b.dataset.step); } });
});
$('#cen').onclick = () => { const s = slot(); s.dx = s.dy = 0; refreshPos(); render(); };

/* ---------- export: 1080 x 1920 transparan ---------- */
function exportPng(side) {
  draw(cx, sideOf(), st.color);                     // pulihkan preview sesudahnya
  const w = mk(), wx = w.getContext('2d'); wx.imageSmoothingQuality = 'high';
  draw(wx, side, st.color);
  const key = bkey(side, st.color), [x0, y0, x1, y1] = META[key].bb, pad = 40;
  const sx = x0 - pad, sy = y0 - pad, sw = x1 - x0 + 1 + pad * 2, sh = y1 - y0 + 1 + pad * 2;
  const sc = Math.min(1080 / sw, 1920 / sh), dw = sw * sc, dh = sh * sc;
  const out = document.createElement('canvas'); out.width = 1080; out.height = 1920;
  const ox = out.getContext('2d'); ox.imageSmoothingEnabled = true; ox.imageSmoothingQuality = 'high';
  ox.drawImage(w, sx, sy, sw, sh, (1080 - dw) / 2, (1920 - dh) / 2, dw, dh);
  out.toBlob(b => {
    const a = document.createElement('a'), u = URL.createObjectURL(b);
    a.href = u; a.download = `frhan-mockup-${side === 'back' ? 'belakang' : 'depan'}-${st.color === 'black' ? 'hitam' : 'putih'}.png`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
  }, 'image/png');
}
$('#expF').onclick = () => exportPng('front');
$('#expB').onclick = () => exportPng('back');

loadAll().then(() => { applyZoom(false); syncControls(); render(); document.documentElement.dataset.mockReady = '1'; })
  .catch(() => { $('#exportInfo').textContent = 'Gambar mockup gagal dimuat. Muat ulang halaman.'; });
})();

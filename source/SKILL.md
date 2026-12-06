---
name: frhan-mockup
description: Workflow fitur untuk bikin dan merevisi webapp mockup kaos 2D "Frhan Mockup" dari file PSD/PNG mockup asli. Pakai saat user minta bikin webapp mockup kaos, ganti mockup, kalibrasi ukuran cm ke piksel, atur blend Screen/Multiply, atau export PNG transparan depan/belakang. Satu file HTML (canvas), tanpa 3D, tanpa drag, tanpa slider Scale. Tidak mengatur desain visual.
---

# SKILL.md — Frhan Mockup (workflow fitur)

Nama aplikasi: **Frhan Mockup**. Hasil akhir: 1 file `index.html` mandiri (gambar tertanam base64), berbasis `<canvas>`.
Dokumen ini hanya mengatur fitur dan alur kerja, bukan tampilan visual. Jangan menebak; ikuti urutan ini.

## 1. FILE YANG DIMINTA DULU
Jangan membangun sebelum file lengkap:
- Mockup hitam depan dan belakang (PSD lebih disukai; layer: mockup, artwork contoh, blend).
- Mockup putih depan dan belakang (PNG transparan).
- Cek mapping: depan = kerah ber-rib, belakang = kerah polos. Kalau tertukar, minta kirim ulang.
- Tanyakan nama aplikasi kalau ejaannya ganda.

## 2. EKSTRAK ASET DARI PSD
Pakai `psd-tools` (`pip install psd-tools --break-system-packages`).
- Lihat struktur layer dulu (nama, bbox, blend mode, clipping).
- Layer mockup → PNG RGBA.
- Layer `Blend` ber-clipping: **pakai `layer.topil()`, bukan `composite()`** (composite pada layer clipped menghasilkan gambar kosong).
- Blend bisa lebih kecil dari kanvas: tempel ke kanvas penuh di posisi bbox aslinya agar sejajar dengan mockup.
- Layer artwork contoh di PSD jangan dipakai.
- Simpan sebagai WebP lossless, embed sebagai data URI.
- Enam aset: `hd` hitam depan, `hb` hitam belakang, `pd` putih depan, `pb` putih belakang, `bd` blend depan, `bb` blend belakang. Blend hanya untuk hitam.
- Total file HTML harus di bawah 16 MB.

## 3. KALIBRASI SKALA NYATA (PER TEMPLATE)
Jangan resize ulang mockup. Skala disamakan lewat kalibrasi.

```js
const TEMPLATES={
  hd:{label:'Hitam Depan',    realWidthCm:52, shirtChestWidthPx:1034, centerX:1019, centerY:787},
  hb:{label:'Hitam Belakang', realWidthCm:52, shirtChestWidthPx:1043, centerX:1024, centerY:787},
  pd:{label:'Putih Depan',    realWidthCm:52, shirtChestWidthPx:1034, centerX:1019, centerY:787},
  pb:{label:'Putih Belakang', realWidthCm:52, shirtChestWidthPx:1043, centerX:1024, centerY:787}
};
```
- `realWidthCm`: lebar badan kaos asli ketiak ke ketiak (default **52**).
- `shirtChestWidthPx`: lebar badan di gambar mockup, diukur dari alpha pada baris torso (sleeve sudah terpisah, sekitar 45% tinggi kaos).
- `centerX`: tengah badan. `centerY`: titik tengah dada/punggung, default 38% dari atas kaos.
- Mockup baru → ukur ulang keempat angka ini dan isi `META` (`w,h,bb,cx,body`) dari hasil ukur yang sama.
- **Rumus lebar artwork di kanvas:** `targetWidthCm * (shirtChestWidthPx / realWidthCm)`. Tinggi mengikuti rasio asli artwork.
- Kalau `shirtChestWidthPx` kosong, fallback ke `META[key].body`.

## 4. FITUR
- Tab tampilan: Depan / Belakang / Lengan (satu state `view`; lengan memakai foto depan).
- Pilih fabric: Hitam / Putih.
- Preview canvas dengan label kecil "Base: Hitam Depan" dst untuk verifikasi mapping.
- Zoom preview 100–300% (step 25%) + reset, label "Zoom 150%". Hanya mengubah tampilan, bukan ukuran cetak. Container bisa di-scroll saat zoom.
- Kontrol posisi: tombol panah dan Center, readout Posisi X/Y.
- Upload PNG lewat tombol, satu artwork per tab.
- Rotate (−180…180), Opacity (5…100), Flip horizontal.
- Ukuran cetak (Bagian 7).
- Export Depan dan Export Belakang.

Dilarang: slider Scale, drag artwork, hapus background otomatis, tombol print / Ctrl+P / Save as PDF, localStorage.

## 5. STATE & RENDER
`bkey(view,color)` → `h|p` + `d|b` (lengan = depan). Belakang + hitam harus memakai `hb`, bukan `hd`.

Satu fungsi `draw(ctx, view, color)` dipakai untuk preview **dan** export (hasil sama). Urutan per slot (depan/belakang dan lengan):
1. Gambar mockup.
2. Buat canvas artwork (semua penempatan: translate → rotate → flip → scale).
3. **Hitam:** pada canvas artwork, gambar Blend dengan `multiply`, lalu `destination-in` artwork (Blend ter-clip ke artwork, hanya aktif kalau artwork ada). Tempel ke mockup dengan `screen`, opacity sesuai slider.
4. **Putih:** artwork langsung `multiply`, tanpa Screen, tanpa Blend.
5. Terakhir `destination-in` dengan alpha mockup agar artwork tidak keluar dari bentuk kaos.
- Tanpa blur, tanpa filter brightness/contrast. `image-rendering: auto`, `imageSmoothingQuality: 'high'`.

## 6. KONTROL POSISI
- Drag mati total. Hanya tombol panah dan Center.
- Posisi disimpan sebagai offset `dx, dy` dari default template. Center = reset offset ke 0 (titik `centerX/centerY`, bukan tengah kaos mentah).
- Satu klik = geser 0,25 cm (`pxPerCm * 0.25`, minimal 1 px). Tahan = jalan terus (jeda 350 ms, lalu interval 35 ms).

## 7. UKURAN CETAK (RASTERIN)
- Input **Lebar kaos (cm)** (30–100) mengubah `realWidthCm` di semua template sekaligus.
- Lebar artwork (cm) 1–100 adalah satu-satunya cara mengatur ukuran. Tinggi otomatis.
- Preset: Logo 10, A4 21, A3 29.7, A3+ 32.9.
- DPI: 150 / 300 / 600 + input manual 72–1200, default 300.
- **Default lebar saat upload = ukuran asli artwork:** `round((pxLebar / DPI) * 2.54, 1 desimal)`, dibatasi 1–100 cm. Berlaku untuk Depan, Belakang, dan Lengan.
- Tampilkan: dimensi desain (px), MP, resolusi sumber (DPI), peringatan kalau sumber < 150 DPI.

## 8. LENGAN
- Upload sekali, otomatis dicerminkan ke kedua lengan (x dicerminkan terhadap `centerX`, rotasi dibalik, flip dibalik).
- Posisi default lengan kiri = 12,7% lebar dan 33% tinggi bbox kaos.
- Artwork lengan ikut tampil di export depan **dan** belakang.

## 9. EXPORT
- Export Depan = kaos depan + lengan. Export Belakang = kaos belakang + lengan.
- PNG transparan 1080×1920, kaos di-`contain` di tengah. Nama file `frhan-mockup-[view]-[warna].png`.
- Memakai fabric yang sedang dipilih.
- Teks info: "Desain siap diunduh · [Lebar] cm · [DPI] DPI".

## 10. BUILD, TEST, PUBLISH
1. Tulis `template.html` dengan placeholder `__IMGS__` (objek data URI) dan `__META__` (objek ukuran per key). Hasil build = `index.html`.
2. Cek sintaks JS (`node --check`).
3. Uji di browser (Playwright): upload artwork dummy, cek hitam dan putih, cek tekstur kain tembus di Multiply, pastikan tidak ada error console.
4. Terbitkan sebagai artifact HTML tunggal. Perubahan kecil lewat edit, bukan rebuild total.
5. Paket zip untuk GitHub: `index.html` di root, `assets/`, `source/template.html`, `source/SKILL.md`, `README.md`.
6. Deploy GitHub Pages: repo Public → upload `index.html` → Settings → Pages → Deploy from a branch → `main` / root.

## 11. CEKLIST SEBELUM SERAH
- [ ] Depan = kerah rib, belakang = kerah polos, label "Base" benar.
- [ ] Angka `TEMPLATES` dan `META` diukur dari mockup yang dipakai sekarang.
- [ ] Hitam: Screen + Blend Multiply ter-clip. Putih: Multiply saja.
- [ ] Lebar default mengikuti ukuran asli artwork pada DPI aktif.
- [ ] Tidak ada drag, slider Scale, atau tombol print.
- [ ] Export 1080×1920 transparan, depan dan belakang terpisah.

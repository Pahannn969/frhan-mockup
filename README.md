# Frhan Mockup

Generator mockup kaos 2D: tempatkan PNG di kaos hitam atau putih dengan ukuran cetak dalam cm, lalu export PNG transparan 1080 × 1920 untuk depan dan belakang. Satu halaman HTML berbasis `<canvas>`, tanpa 3D, tanpa drag, tanpa slider Scale.

## Isi paket
- `index.html` : aplikasi (aset mockup tertanam base64)
- `favicon.svg`, `share.jpg` : ikon dan gambar share
- `assets/` : kit gaya dan skrip halaman (CSS, modul JS, moment). Wajib ikut di-deploy di samping `index.html`
- `source/` : `template.html`, `app.js`, `app.css`, `build.py`, `SKILL.md`, dan `data/` (aset mockup + `meta.json`)

## Jalankan
Halaman memakai modul JS, jadi buka lewat HTTP, bukan `file://`:

    python3 -m http.server 8000   # lalu buka http://localhost:8000

## Deploy GitHub Pages
1. Buat repo Public, unggah isi folder ini (`index.html`, `favicon.svg`, `share.jpg`, `assets/`, `source/`).
2. Settings, Pages, Deploy from a branch, `main` / root.

## Bangun ulang
    cd source && python3 build.py   # menulis ../index.html

## Kalibrasi (dari mockup yang dipakai)
| Template | Lebar dada (px) | Pusat X | Pusat Y |
|---|---|---|---|
| Hitam Depan / Putih Depan | 1035 | 1018 | 787 |
| Hitam Belakang / Putih Belakang | 1044 | 1022 | 788 |

Lebar kaos asli bawaan 52 cm. Lebar artwork di kanvas = cm × (lebar dada px / lebar kaos cm).

## Catatan teknis
- Hitam: Blend (Multiply) ter-clip ke artwork, ditempel dengan Screen. Putih: Multiply saja.
- Pemotongan akhir memakai `destination-atop` agar bayangan halus tepi kaos tetap utuh.
- Aset mockup memakai WebP lossy (kualitas 82–92, alpha lossless) agar transfer halaman di bawah batas gate; sumber aslinya PSD/PNG.
- Font Onest dan JetBrains Mono dimuat dari Google Fonts; tanpa internet halaman memakai font sistem.
- Artwork tidak diunggah ke server dan tidak ada penyimpanan lokal.

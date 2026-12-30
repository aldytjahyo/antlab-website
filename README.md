# Website AntLab — antlab.my.id

Website katalog aplikasi Android AntLab. Desain REV4 (hero terang
"Semut kecil, kerja serius.", katalog 2 kolom, Aplikasi Unggulan,
Update Terbaru, trust bar, footer gelap bergelombang, animasi modern).
Saat ini yang tampil **DuitKu saja**; AntZip dan Telisik ada di data
dengan `tampil: false`.

## Cara kerja

Seluruh isi website **tidak terkunci di kode**. Isi tersimpan sebagai
data JSON di folder `content/` dan diedit Pak Aldy sendiri lewat panel
**Decap CMS** di `antlab.my.id/admin` (login GitHub):

```
Edit di /admin → Publish → tersimpan ke repo GitHub antlab-website
→ Cloudflare Pages build ulang (node build.mjs) → website terbit 1-2 menit
```

File APK tidak disimpan di sini, melainkan di **GitHub Releases**
(repo aplikasi masing-masing, mis. `github.com/aldytjahyo/DuitKu`).
Tombol Download menunjuk ke link APK yang diisi di panel admin.
Manifest cek update aplikasi (`/updates/<slug>.json`) ter-generate
otomatis dari data aplikasi yang sama.

## Struktur

```
content/
  settings.json      Pengaturan situs (hero, katalog, footer, marquee…)
  apps/*.json        Satu file per aplikasi (duitku, antzip, telisik)
  updates.json       Update Terbaru
  pages.json         Halaman Tentang, Cara Install, Kebijakan Privasi
src/
  style.css          Gaya website (template terkunci, isi bebas diedit)
  main.js            Animasi: scroll reveal, filter, parallax
public/
  admin/             Decap CMS (index.html + config.yml)
  assets/            Gambar (duitku/, uploads/ dari panel admin)
  favicon.ico
functions/api/
  auth.js            Login GitHub untuk Decap (Cloudflare Pages Function)
  callback.js        Callback OAuth, menukar code jadi token di server
build.mjs            Build script Node stdlib, tanpa dependency npm
dist/                Hasil build (yang diterbitkan Cloudflare Pages)
```

## Build lokal

```bash
npm run build        # atau: node build.mjs
npx serve dist       # pratinjau lokal (opsional)
```

Hasil di `dist/`: `index.html`, `aplikasi/<slug>/`, `riwayat-update/`,
`tentang/`, `cara-install/`, `kebijakan-privasi/`,
`updates/<slug>.json`, `sitemap.xml`, `robots.txt`, plus salinan
`public/` (termasuk `/admin/`).

## Mengaktifkan tombol Download

Di panel admin → Aplikasi → DuitKu, isi **Versi**, **Version code**,
**Ukuran file**, **Link download APK** (dari GitHub Releases), dan
**SHA-256**, lalu Publish. Selama link APK kosong, tombol tampil
"Segera Dirilis" nonaktif.

## Setup pertama kali

Lihat **PANDUAN-SETUP-PAK-ALDY.md** — langkah demi langkah membuat
repo GitHub, OAuth App, dan menyambungkan Cloudflare Pages.

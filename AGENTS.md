# AGENTS.md — Panduan & Aturan Pengembangan untuk AI Agent

Dokumen ini menjadi pedoman wajib bagi setiap AI Agent yang membaca, memodifikasi, atau mengembangkan proyek **SPK Penerima Beasiswa Prestasi dengan Metode SAW**.

---

## 1. Ringkasan Proyek & Stack Teknis

- **Tujuan**: Aplikasi web statis Sistem Pendukung Keputusan (SPK) untuk seleksi dan pemeringkatan calon penerima beasiswa menggunakan metode **Simple Additive Weighting (SAW)**.
- **Teknologi**: HTML5, CSS3, dan Vanilla JavaScript (**ES Modules**).
- **Zero-Build & Zero-Dependency**: Proyek berjalan langsung di browser tanpa bundler (`vite`/`webpack`), tanpa `package.json`, dan tanpa library eksternal.
- **Target Deployment**: **GitHub Pages** melalui **GitHub Actions** (statis dari root repositori).

---

## 2. Arsitektur Saat Ini & Tanggung Jawab Modul

```text
.
├── index.html              # Landing page (informasi proyek, tujuan, fungsi, dan animasi)
├── app.html                # Aplikasi utama SPK seleksi beasiswa, memuat css/style.css dan js/main.js
├── panduan.html            # Halaman panduan, rumus SAW, format CSV, dan FAQ
├── css/
│   ├── style.css           # Styling global, navbar, tema terang/gelap (Slate–Indigo–Teal), dan tabel aplikasi
│   └── pages.css           # Styling & animasi landing page serta halaman panduan
├── data/
│   └── data.csv            # Dataset contoh bawaan (300 baris)
├── js/
│   ├── core/
│   │   ├── config.js       # Konstanta global aplikasi (batas pratinjau, toleransi bobot)
│   │   ├── csv.js          # Parser CSV generik (`,` / `;`, strip BOM UTF-8), builder CSV hasil, helper download
│   │   └── saw.js          # Mesin inti SAW generik (validasi bobot, benefit & cost, ranking, tie-breaker)
│   ├── adapters/
│   │   ├── mapper.js       # Adaptor mode custom (deteksi kolom numerik, column mapping, filter dinamis)
│   │   └── presets.js      # Adaptor preset dataset (ACADEMIC_PRESET) dan auto-deteksi header preset
│   ├── ui/
│   │   ├── landing.js      # Animasi scroll reveal dan counter angka untuk halaman statis
│   │   ├── theme.js        # Toggle tema terang/gelap (localStorage + prefers-color-scheme) & menu mobile
│   │   └── ui.js           # Fungsi rendering DOM murni (mode UI, mapping kolom, filter, bobot, tabel hasil)
│   └── main.js             # State aplikasi, binding event DOM, inisialisasi, dan auto-load data/data.csv
├── tests/
│   └── regression.mjs      # Uji regresi fungsi murni tanpa dependensi eksternal
├── AGENTS.md               # Aturan & panduan arsitektur untuk AI Agent (file ini)
├── CHANGELOG.md            # Catatan riwayat seluruh perubahan proyek
├── README.md               # Dokumentasi lengkap pengguna & pengembang
└── LICENSE                 # Lisensi MIT
```

---

## 3. Arah Arsitektur: Pendekatan Hybrid (WAJIB DIPATUHI)

Ke depan, pengembangan proyek ini **menggunakan pendekatan hybrid** yang memisahkan **lapisan adaptor data** dari **mesin inti SAW**:

1. **Mesin Inti SAW Harus Generik (Data-Agnostic)**
   - Logika perhitungan di `js/core/saw.js` tidak boleh terikat (*hardcoded*) pada nama kolom CSV tertentu atau jumlah kriteria tetap.
   - Mesin SAW harus dirancang menerima definisi kriteria secara dinamis, misalnya `{ id, label, type: "benefit" | "cost", weight }`.
   - Wajib mendukung tipe **Benefit** ($x_{ij} / \max$) dan **Cost** ($\min / x_{ij}$), lengkap dengan pengaman pembagian nol (`0`).
   - Pengurutan dan *tie-breaker* sebaiknya dapat dikonfigurasi tanpa mengasumsikan indeks kolom statis.

2. **Lapisan Adaptor Input Fleksibel (Preset + Custom Column Mapping)**
   - **Backward Compatibility (Preset)**: Pertahankan dukungan otomatis (*preset*) untuk format dataset akademik bawaan (`Admission grade`, `Target`, `Scholarship holder`, `Curricular units 1st/2nd sem (...)`) agar pengguna lama tetap bisa memakainya secara instan.
   - **Mode Custom (Column Mapping)**: Sediakan jalur pemetaan kolom di sisi UI/adaptor agar file CSV dengan struktur kolom berbeda dapat dipetakan ke kriteria SAW tanpa mengubah kode inti.

3. **Roadmap Bertahap yang Direkomendasikan**
   - **Fase 1 (Selesai)**: Pisahkan ekstraksi dataset bawaan ke `js/presets.js` (`ACADEMIC_PRESET`) dan ubah `js/saw.js` menjadi mesin generik (`calculateSAW` dengan dukungan `benefit` & `cost`, pengaman pembagian nol, serta *tie-breaker* terkonfigurasi).
   - **Fase 2 (Selesai)**: Tambahkan modul `js/mapper.js` serta UI *column mapping* (Mode Custom) dan filter dinamis (`=`, `≠`, `≥`, `≤`) setelah CSV dibaca, lengkap dengan deteksi otomatis preset vs custom.
   - **Fase 3 (Selesai)**: Mode Custom mengeluarkan baris dengan nilai kriteria kosong/non-angka atau Cost negatif, melaporkan masalah data, menganggap Cost `0` sebagai nilai terbaik, dan menyediakan pemilihan kolom identitas/tie-breaker serta urutan.
   - **Fase 4 (Selesai)**: Konfigurasi analisis disimpan di `localStorage`, diekspor/diimpor sebagai JSON setelah validasi kolom, dan hasil CSV memuat identitas serta nilai setiap kriteria.
   - **Fase 5 (Selesai)**: Parser CSV mendukung kutip/escape, delimiter dan baris baru di field; deteksi preset memverifikasi seluruh kolom yang dipakai; uji regresi mandiri tersedia di `tests/regression.mjs`.
   - **Fase 6 (Selesai)**: Filter berbasis kolom memakai saran istilah beasiswa Indonesia.
   - **Fase 7 (Selesai)**: Dataset publik kelayakan beasiswa menjadi `data.csv`; pengguna memilih kolom kriteria manual, bobot awal dibagi rata dan bisa diedit. Kolom kategori dipetakan ke skor angka per kategori sebelum SAW.
   - **Fase 8 (Selesai)**: UI disederhanakan menjadi alur data → kriteria/bobot → kuota → hasil; kontrol mode, filter, dan konfigurasi JSON dihapus dari alur utama.

---

## 4. Aturan Pengembangan & Batasan Teknis

1. **Gunakan Relative Path di Semua File**
   - Seluruh referensi aset, ES module import, dan `fetch()` (`css/style.css`, `./core/config.js`, `data/data.csv`) **wajib relatif** (jangan awali dengan `/`). GitHub Pages menayangkan situs di subpath repositori (`/<nama-repo>/`).
2. **Jaga Pemisahan Modul (*Separation of Concerns*)**
   - Fungsi logika di `js/core/saw.js`, `js/core/config.js`, dan parsing/builder di `js/core/csv.js` harus tetap murni tanpa ketergantungan DOM agar mudah diuji dengan Node.js.
   - `js/ui/ui.js` hanya bertugas merender DOM, bukan menghitung SAW.
   - `js/main.js` hanya menghubungkan state, adaptor/mesin SAW, dan UI.
3. **Pertahankan Kesederhanaan Deployment**
   - Jangan menambah langkah *build*, bundler, atau dependensi Node runtime kecuali diminta secara eksplisit oleh pengguna.
4. **Penanganan Error & Auto-load**
   - Kegagalan `fetch("data/data.csv")` saat file tidak tersedia harus tetap ditangani secara aman tanpa mematahkan unggah file manual.
5. **Bahasa**
   - Teks antarmuka (UI), pesan validasi, dan dokumentasi proyek menggunakan **Bahasa Indonesia** yang jelas dan konsisten.

---

## 5. Aturan Pencatatan Perubahan (WAJIB)

> [!IMPORTANT]
> **Setiap perubahan pada repositori ini WAJIB dicatat.**

Setiap AI Agent yang melakukan perubahan (penambahan fitur, refaktor, perbaikan bug, perubahan konfigurasi, maupun pembaruan dokumentasi) **harus** melakukan hal berikut sebelum menyelesaikan tugas:

1. **Catat di [CHANGELOG.md](CHANGELOG.md)**:
   - Tambahkan entri pada bagian perubahan terbaru dengan format tanggal (`YYYY-MM-DD`), kategori (`Ditambahkan`, `Diubah`, `Diperbaiki`, `Dihapus`), ringkasan singkat apa yang diubah, **alasan/tujuannya**, serta **daftar file yang terdampak**.
2. **Sinkronkan Dokumentasi Terkait**:
   - Perbarui [README.md](README.md) jika perubahan memengaruhi cara pakai, struktur folder, format CSV input/output, kriteria, atau rumus SAW.
   - Perbarui `AGENTS.md` jika ada modul baru, perubahan arsitektur, atau aturan teknis baru.

---

## 6. Verifikasi Sebelum Selesai

Sebelum melaporkan bahwa perubahan selesai:
- Periksa sintaks seluruh modul JavaScript yang disentuh (`node --check js/*.js js/*/*.js`).
- Jalankan pengujian regresi (`node tests/regression.mjs`) untuk memverifikasi fungsi murni (`csv.js`, `saw.js`, `presets.js`, `mapper.js`).
- Jangan pernah mengklaim pengujian browser/UI berhasil jika belum benar-benar dijalankan.

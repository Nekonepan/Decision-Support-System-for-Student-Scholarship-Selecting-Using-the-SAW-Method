# Changelog

Seluruh perubahan penting pada proyek **SPK Penerima Beasiswa Prestasi dengan Metode SAW** dicatat di dokumen ini.

Format mengacu pada standar [Keep a Changelog](https://keepachangelog.com/id-ID/1.1.0/) dengan penanggalan `YYYY-MM-DD`.

---

## [2026-12-28]

### Ditambahkan
- **Fase 1 Hybrid Architecture**: Menambahkan modul adaptor preset [js/presets.js](js/presets.js) (`ACADEMIC_PRESET`) untuk memisahkan ekstraksi dataset akademik bawaan dari mesin inti SAW.
- Mendukung kriteria bertipe **cost** ($\min / x_{ij}$), pengaman pembagian nol (`0`), dan opsi *tie-breaker* dinamis (`tieBreakerId`, `tieBreakerOrder`) pada mesin SAW generik [js/saw.js](js/saw.js) (`calculateSAW`).
- Membuat [AGENTS.md](AGENTS.md) berisi panduan arsitektur, aturan teknis ES Modules & relative path untuk GitHub Pages, roadmap pendekatan **hybrid**, dan kewajiban pencatatan perubahan untuk AI Agent. (`690142b`)
- Membuat [CHANGELOG.md](CHANGELOG.md) sebagai log resmi riwayat perubahan proyek. (`690142b`)
- Menambahkan dokumentasi lengkap proyek pada [README.md](README.md) (fitur, rumus SAW, format CSV input/output, struktur proyek, cara menjalankan lokal, dan deployment GitHub Pages). (`2e6f9ca`)

### Diubah
- Merefaktor [js/saw.js](js/saw.js) menjadi mesin SAW generik yang *data-agnostic*, serta menyesuaikan [js/config.js](js/config.js), [js/csv.js](js/csv.js), [js/ui.js](js/ui.js), dan [js/main.js](js/main.js) agar menggunakan definisi kriteria dan preset secara dinamis tanpa mengubah perilaku preset bawaan.
- Memperbarui [AGENTS.md](AGENTS.md) dan [README.md](README.md) untuk mencerminkan modul `js/presets.js`, dukungan kriteria `benefit` & `cost`, serta status Fase 1 yang telah selesai.
- Memecah kode monolitik [index.html](index.html) menjadi arsitektur modular tanpa build step (`css/style.css`, `js/config.js`, `js/csv.js`, `js/saw.js`, `js/ui.js`, `js/main.js`) dengan mempertahankan perilaku aplikasi sebelumnya. (`22481fe`)

### Riwayat Awal
- Upload awal aplikasi single-file [index.html](index.html) dengan metode SAW untuk 4 kriteria benefit. (`cca921e`)
- Inisialisasi repositori dengan [LICENSE](LICENSE) (MIT) dan [README.md](README.md). (`afaad9b`)

# Changelog

Seluruh perubahan penting pada proyek **SPK Penerima Beasiswa Prestasi dengan Metode SAW** dicatat di dokumen ini.

Format mengacu pada standar [Keep a Changelog](https://keepachangelog.com/id-ID/1.1.0/) dengan penanggalan `YYYY-MM-DD`.

---

## [2026-12-28]

### Diubah
- Merapikan struktur folder proyek tanpa mengubah logika inti maupun kompatibilitas mundur: memindahkan `data.csv` ke `data/data.csv`, mengelompokkan modul JavaScript berdasarkan perannya (`js/core/` untuk `config.js`, `csv.js`, `saw.js`; `js/adapters/` untuk `mapper.js`, `presets.js`; `js/ui/` untuk `ui.js`, `theme.js`, `landing.js`; serta mempertahankan `js/main.js` sebagai entry point), memperbarui seluruh path relatif (`import`, `<script src>`, `fetch("data/data.csv")`, dan uji regresi), serta membersihkan kelas CSS lama yang sudah tidak dipakai (`.mode-switch`, `.filter-row`). Tujuan: membuat repositori lebih bersih, terstruktur, dan mudah dipelihara. File terdampak: `data/data.csv`, `js/core/*`, `js/adapters/*`, `js/ui/*`, `js/main.js`, `index.html`, `panduan.html`, `css/style.css`, `tests/regression.mjs`, `README.md`, `AGENTS.md`.

### Dihapus
- Menghapus `Dataset_Kelayakan_Beasiswa.csv` yang identik byte-per-byte dengan `data/data.csv` dan tidak dirujuk aplikasi maupun dokumentasi. Tujuan: menghindari duplikasi dataset dan menegaskan satu sumber data bawaan. File terdampak: `Dataset_Kelayakan_Beasiswa.csv`, `CHANGELOG.md`.

### Diubah
- Memperkaya variasi warna di tema terang maupun gelap agar tidak terasa polos namun tetap modern, simpel, dan profesional: menambahkan token aksen harmonis (`--sky`, `--violet`, `--amber`, `--rose`, `--gold`, `--silver`, `--bronze`), latar ambient multi-tone lembut, garis aksen gradasi pada navbar, aksen warna atas pada kartu langkah aplikasi & metrik landing page, chip ikon berwarna pada kartu fungsi, badge medali peringkat 1–3 (emas/perak/perunggu), bar skor bergradasi, serta tint warna pada kartu rumus, contoh CSV, dan FAQ terbuka. Tujuan: memperkuat hierarki visual dan identitas antarmuka tanpa mengganggu keterbacaan atau mengubah logika sistem. File terdampak: `css/style.css`, `css/pages.css`, `index.html`.

### Ditambahkan
- Menambahkan arsitektur multi-halaman: **Landing Page** (`index.html`) berisi informasi proyek, tujuan, fungsi utama, pratinjau peringkat animatif, metrik ringkas dengan *animated counter*, alur kerja 4 langkah, dan animasi *scroll reveal* (menghormati `prefers-reduced-motion`); halaman **Panduan & Metodologi SAW** (`panduan.html`); serta memindahkan aplikasi kalkulator seleksi ke `app.html`.
- Menambahkan sistem **tema terang & gelap** dengan tombol toggle di navbar yang tersimpan di `localStorage` (`spk-saw-theme`), mengikuti preferensi sistem sebagai default, serta skrip inline ringan di `<head>` untuk mencegah kedipan tema awal.
- Memperbarui palet warna menjadi tone modern, profesional, simpel, dan elegan (**Slate + Deep Indigo + Emerald Teal**) di seluruh halaman. Tujuan: memberikan kesan visual yang tidak datar, alur navigasi antar-halaman yang jelas, dan kenyamanan baca di mode terang maupun gelap tanpa mengubah logika inti SAW. File terdampak: `index.html`, `app.html`, `panduan.html`, `css/style.css`, `css/pages.css`, `js/theme.js`, `js/landing.js`, `js/main.js`, `README.md`, `AGENTS.md`.

### Diubah
- Memperbarui tampilan antarmuka (UI/UX) menjadi tata letak 4 langkah berbasis kartu yang rapi, modern, responsif, dan informatif tanpa mengubah cara kerja inti sistem: menambahkan indikator tahapan (*stepper*), area unggah CSV beserta ringkasan statistik (baris, kandidat, kriteria), badge tipe **Benefit/Cost**, editor chip skor kategori, progres bar validasi bobot, penyorotan peringkat 3 besar, bar skor preferensi inline, status pil **Diterima/Cadangan**, sticky header tabel hasil, *empty state* yang jelas, footer ringkas rumus SAW, serta menyinkronkan teks `#bobot-desc` agar sesuai dukungan Benefit dan Cost. Tujuan: meningkatkan keterbacaan dan kemudahan penggunaan dengan tetap menjaga arsitektur zero-build/zero-dependency dan dukungan tema terang/gelap. File terdampak: `index.html`, `css/style.css`, `js/ui.js`, `js/main.js`, `README.md`.

### Dihapus
- Menghapus tombol Mode Preset/Custom, filter seleksi, dan kontrol impor/ekspor konfigurasi JSON beserta logika UI terkait. Tujuan: menyisakan alur utama unggah data, pilih kriteria/bobot, kuota, dan hasil. File terdampak: `index.html`, `js/main.js`, `README.md`, `AGENTS.md`.

### Diubah
- Menyediakan skor awal editable untuk kategori `Status_Kepemilikan_Rumah`: Milik Sendiri `1`, Mengontrak `2`, Menumpang `3` sebagai Benefit. Tujuan: memudahkan pemakaian kolom kategorikal pada dataset bawaan tanpa mengunci keputusan pengguna. File terdampak: `js/mapper.js`, `js/ui.js`, `tests/regression.mjs`, `README.md`.

### Diubah
- Mengganti dataset bawaan dengan CSV publik `Dataset_Kelayakan_Beasiswa.csv` (300 baris) dan menyederhanakan Mode Custom: kriteria tidak dipilih otomatis; pengguna memilih kolom, bobot dibagi rata saat menambah/menghapus kriteria, lalu dapat diedit manual. Kolom identitas `No` dikenali otomatis. Kolom kategori mendapat input skor angka per kategori agar dapat diproses SAW. Tujuan: menyesuaikan aplikasi dengan data yang diberikan dan memberi kontrol kriteria/bobot pada pengguna. File terdampak: `data.csv`, `index.html`, `js/main.js`, `js/mapper.js`, `js/ui.js`, `tests/regression.mjs`, `README.md`, `AGENTS.md`.

### Diubah
- Memindahkan persistensi ke kunci `localStorage` baru khusus profil kriteria Indonesia dan menaikkan skema ke versi 3. Tujuan: mencegah konfigurasi versi lama memulihkan GDP/kolom lama pada Mode Custom. File terdampak: `js/main.js`, `README.md`.
- Menaikkan versi skema konfigurasi tersimpan ke versi 2 agar kriteria internasional lama di `localStorage` tidak menimpa kriteria awal Indonesia. Tujuan: memastikan perubahan default benar-benar diterapkan pada browser yang sudah pernah dipakai. File terdampak: `js/main.js`.
- Menyesuaikan kriteria awal Mode Custom agar memakai padanan kriteria beasiswa Indonesia yang dikenali dari kolom numerik (IPK, nilai akademik, SKS lulus, nilai masuk, penghasilan, tanggungan, prestasi), bukan memilih kolom numerik pertama seperti GDP. Tujuan: mencegah kriteria asing yang tidak relevan muncul otomatis. File terdampak: `js/mapper.js`, `js/ui.js`, `tests/regression.mjs`, `README.md`.
- **Filter Indonesia**: Menghapus filter bawaan `Enrolled` dan `Scholarship holder`; menggantinya dengan saran filter berbasis kolom Indonesia (prodi, semester, status, IPK, penghasilan, tanggungan, bantuan) yang hanya ditawarkan jika kolom cocok ada. Preset akademik tetap menghitung nilai, tetapi tidak menerapkan filter internasional otomatis. Tujuan: menyesuaikan seleksi dengan konteks pengguna Indonesia tanpa memaksakan syarat universal. File terdampak: `index.html`, `js/main.js`, `js/ui.js`, `js/mapper.js`, `js/presets.js`, `README.md`, `AGENTS.md`, `tests/regression.mjs`.

### Diperbaiki
- **Fase 5**: Parser CSV kini menangani field berpetik, kutip ganda, delimiter dan baris baru di dalam field serta melaporkan kutip tak berpasangan. Deteksi preset memvalidasi seluruh kolom yang dibutuhkan adaptor. Tujuan: mencegah data salah terbaca dan preset gagal karena kolom hilang. File terdampak: `js/csv.js`, `js/presets.js`, `tests/regression.mjs`, `README.md`, `AGENTS.md`.

### Ditambahkan
- **Fase 4**: Menyimpan konfigurasi ke `localStorage`, menambah ekspor/impor JSON dengan pemeriksaan kompatibilitas kolom, dan memperluas ekspor CSV agar menyertakan identitas serta nilai semua kriteria. Tujuan: memulihkan pengaturan dan membuat hasil dapat ditinjau lengkap. File terdampak: `index.html`, `js/main.js`, `js/csv.js`, `README.md`, `AGENTS.md`.

### Ditambahkan
- **Fase 3**: Validasi kriteria Mode Custom mengeluarkan baris dengan nilai kosong/non-angka atau Cost negatif dan menampilkan ringkasan masalah; Cost `0` diperlakukan sebagai biaya paling baik. Ditambahkan pemilihan kolom tie-breaker dan urutan naik/turun. Tujuan: mencegah nilai kotor mengubah skor diam-diam dan memberi kendali pengurutan. File terdampak: `index.html`, `js/mapper.js`, `js/main.js`, `js/ui.js`, `js/saw.js`, `README.md`, `AGENTS.md`.

### Ditambahkan
- **Fase 2 Hybrid Architecture**: Menambahkan modul [js/mapper.js](js/mapper.js) untuk pemetaan kolom kustom (*column mapping*), deteksi kolom numerik otomatis (`detectNumericColumns`), penyeimbang bobot awal (`buildBalancedWeights`), dan filter dinamis (`=`, `≠`, `≥`, `≤`).
- Menambahkan UI pemilihan mode (**Mode Preset** vs **Mode Custom**), panel pemetaan kolom & kriteria dinamis (`Benefit`/`Cost`), pemilihan kolom identitas opsional, serta panel filter dinamis pada [index.html](index.html), [css/style.css](css/style.css), [js/ui.js](js/ui.js), dan [js/main.js](js/main.js).
- Menambahkan helper `matchesPreset` pada [js/presets.js](js/presets.js) untuk mendeteksi kecocokan header CSV dengan preset bawaan secara otomatis.
- **Fase 1 Hybrid Architecture**: Menambahkan modul adaptor preset [js/presets.js](js/presets.js) (`ACADEMIC_PRESET`) untuk memisahkan ekstraksi dataset akademik bawaan dari mesin inti SAW. (`c0e090d`)
- Mendukung kriteria bertipe **cost** ($\min / x_{ij}$), pengaman pembagian nol (`0`), dan opsi *tie-breaker* dinamis (`tieBreakerId`, `tieBreakerOrder`) pada mesin SAW generik [js/saw.js](js/saw.js) (`calculateSAW`). (`c0e090d`)
- Membuat [AGENTS.md](AGENTS.md) berisi panduan arsitektur, aturan teknis ES Modules & relative path untuk GitHub Pages, roadmap pendekatan **hybrid**, dan kewajiban pencatatan perubahan untuk AI Agent. (`690142b`)
- Membuat [CHANGELOG.md](CHANGELOG.md) sebagai log resmi riwayat perubahan proyek. (`690142b`)
- Menambahkan dokumentasi lengkap proyek pada [README.md](README.md) (fitur, rumus SAW, format CSV input/output, struktur proyek, cara menjalankan lokal, dan deployment GitHub Pages). (`2e6f9ca`)

### Diubah
- Memperbarui [js/csv.js](js/csv.js) agar menerima CSV dengan kolom bebas saat tidak ada `requiredColumns`, menyaring baris kosong, serta meng-escape field CSV hasil saat berisi tanda baca khusus.
- Memperbarui [AGENTS.md](AGENTS.md) dan [README.md](README.md) untuk mendokumentasikan modul [js/mapper.js](js/mapper.js), alur Mode Preset & Mode Custom, serta status penyelesaian Fase 2.
- Merefaktor [js/saw.js](js/saw.js) menjadi mesin SAW generik yang *data-agnostic*, serta menyesuaikan [js/config.js](js/config.js), [js/csv.js](js/csv.js), [js/ui.js](js/ui.js), dan [js/main.js](js/main.js) agar menggunakan definisi kriteria dan preset secara dinamis tanpa mengubah perilaku preset bawaan. (`c0e090d`)
- Memecah kode monolitik [index.html](index.html) menjadi arsitektur modular tanpa build step (`css/style.css`, `js/config.js`, `js/csv.js`, `js/saw.js`, `js/ui.js`, `js/main.js`) dengan mempertahankan perilaku aplikasi sebelumnya. (`22481fe`)

### Riwayat Awal
- Upload awal aplikasi single-file [index.html](index.html) dengan metode SAW untuk 4 kriteria benefit. (`cca921e`)
- Inisialisasi repositori dengan [LICENSE](LICENSE) (MIT) dan [README.md](README.md). (`afaad9b`)

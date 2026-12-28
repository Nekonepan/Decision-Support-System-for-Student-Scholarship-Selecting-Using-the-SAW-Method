# SPK Penerima Beasiswa Prestasi dengan Metode SAW

Aplikasi web statis **Sistem Pendukung Keputusan (SPK)** untuk menyeleksi dan memeringkatkan calon penerima beasiswa prestasi menggunakan metode **Simple Additive Weighting (SAW)**.

Aplikasi ini dibangun menggunakan HTML, CSS, dan JavaScript murni (**ES Modules**) tanpa dependensi eksternal maupun proses *build*, sehingga ringan dan siap dijalankan langsung melalui server statis atau **GitHub Pages**.

---

## Fitur Utama

- **Impor CSV**: Mendukung koma/titik koma, BOM UTF-8, field berpetik, delimiter di dalam field, dan baris baru dalam field. Dataset publik proyek dimuat otomatis.
- **Auto-load Dataset**: Jika file `data/data.csv` tersedia di proyek, aplikasi otomatis memuatnya saat halaman dibuka.
- **Pemilihan Kriteria Manual**: Pengguna memilih kolom yang akan dinilai. Untuk kategori teks, pengguna memberi skor angka per kategori.
- **Bobot SAW**: Bobot dibagi rata setiap kriteria ditambah/dihapus, dan dapat diedit manual. Total akhir harus 100%.
- **Skor awal status rumah**: Skor contoh Benefit `Milik Sendiri = 1`, `Mengontrak = 2`, `Menumpang = 3`; pengguna dapat mengedit nilai tersebut.
- **Penentuan Kuota & Pratinjau Hasil**: Menentukan jumlah kuota penerima (`default: 50`) dan menampilkan tabel peringkat hingga `kuota + 10` baris (status **Diterima** dan **Cadangan**).
- **Ekspor Hasil ke CSV**: Mengunduh seluruh daftar peringkat ke file `hasil_beasiswa.csv`.
- **Ekspor Hasil Lengkap**: CSV memuat peringkat, identitas, seluruh nilai kriteria, skor, dan status.
- **Multi-Halaman & Landing Page**: Beranda (`index.html`) menampilkan informasi proyek, tujuan, fungsi utama, dan animasi halus; halaman **Panduan** (`panduan.html`) menjelaskan rumus SAW & format CSV; aplikasi seleksi tersedia di `app.html`.
- **Tema Terang & Gelap (Toggle)**: Tombol pergantian tema di bilah navigasi dengan palet modern Slate–Indigo–Teal yang tersimpan otomatis di `localStorage` dan mengikuti preferensi sistem pengguna (`prefers-color-scheme`).

---

## Metode SAW & Kriteria Penilaian

Mesin inti SAW pada [js/core/saw.js](js/core/saw.js) mendukung kriteria bertipe **benefit** maupun **cost** secara generik. Pada preset bawaan (`ACADEMIC_PRESET` di [js/adapters/presets.js](js/adapters/presets.js)), seluruh kriteria bertipe **benefit** (semakin tinggi nilainya, semakin baik).

### 1. Kriteria & Bobot Awal

| No | Kriteria | Bobot Awal | Sumber Kolom CSV / Rumus |
| :-: | --- | :-: | --- |
| 1 | **Rata-rata nilai** | 40% | `(Curricular units 1st sem (grade) + Curricular units 2nd sem (grade)) / 2` |
| 2 | **Rasio kelulusan MK** | 30% | `(approved 1st sem + approved 2nd sem) / (enrolled 1st sem + enrolled 2nd sem)` (`0` jika total `enrolled = 0`) |
| 3 | **Jumlah MK lulus** | 20% | `Curricular units 1st sem (approved) + Curricular units 2nd sem (approved)` |
| 4 | **Nilai masuk** | 10% | `Admission grade` |

> **Catatan:** Apabila terdapat dua kandidat dengan skor akhir SAW yang sama, pengurutan (*tie-breaker*) memprioritaskan kandidat dengan **Nilai masuk** (`Admission grade`) yang lebih tinggi.

### 2. Rumus Perhitungan

1. **Normalisasi matriks keputusan**:

   - Untuk kriteria bertipe **benefit**:

     $$r_{ij} = \frac{x_{ij}}{\max_i(x_{ij})}$$

     *(Jika nilai maksimum suatu kriteria adalah `0`, hasil normalisasi bernilai `0` untuk menghindari pembagian dengan nol.)*

   - Untuk kriteria bertipe **cost** (tersedia di mesin SAW generik):

     $$r_{ij} = \frac{\min_i(x_{ij})}{x_{ij}}$$

     *(Menggunakan nilai positif terkecil sebagai acuan $\min$; jika nilai kandidat $\le 0$, normalisasi diamankan agar tidak terjadi pembagian dengan nol.)*

2. **Perhitungan skor preferensi akhir**:

   $$V_i = \sum_{j=1}^{4} w_j \cdot r_{ij}$$

   dengan $w_j = \frac{\text{bobot}_j}{100}$ dan $\sum_{j=1}^{4} \text{bobot}_j = 100$.

---

## Format Data CSV

### Input (`data/data.csv` atau file unggahan pengguna)

Parser mendeteksi delimiter `;` atau `,`. Dataset bawaan memiliki 300 baris dan kolom `No`, `Pendapatan_Orang_Tua`, `Jumlah_Tanggungan`, `Nilai_Rapor`, `Status_Kepemilikan_Rumah`, dan `Daya_Listrik`. Kolom angka dapat dipilih langsung; kolom status rumah perlu dipetakan ke skor angka per kategori sebelum dihitung.

### Output (`hasil_beasiswa.csv`)

File unduhan berisi seluruh kandidat yang lolos filter beserta peringkat, identitas, nilai kriteria, skor, dan status sesuai kuota:

```csv
peringkat,no_data,Rata-rata nilai,Rasio kelulusan MK,Jumlah MK lulus,Nilai masuk,skor,status
1,12,12.4,0.91,18,145,0.9450,Diterima
2,45,11.8,0.87,16,130,0.9125,Diterima
...
51,88,10.2,0.71,13,110,0.6810,Cadangan
```

Uji regresi fungsi murni dapat dijalankan dengan `node tests/regression.mjs`.

---

## Struktur Proyek

```text
.
├── css/
│   ├── style.css       # Gaya global, navbar, tombol tema, tabel aplikasi, dan palet terang/gelap
│   └── pages.css       # Gaya & animasi untuk landing page dan halaman panduan
├── data/
│   └── data.csv        # Dataset contoh bawaan (300 baris)
├── js/
│   ├── core/
│   │   ├── config.js   # Konstanta global aplikasi (batas pratinjau, toleransi bobot)
│   │   ├── csv.js      # Parser CSV generik serta generator & pengunduh CSV hasil
│   │   └── saw.js      # Mesin SAW generik (validasi bobot, normalisasi benefit & cost, ranking)
│   ├── adapters/
│   │   ├── mapper.js   # Adaptor mode custom (deteksi kolom numerik, pemetaan kolom, filter dinamis)
│   │   └── presets.js  # Adaptor preset dataset bawaan (ACADEMIC_PRESET) & deteksi kecocokan header
│   ├── ui/
│   │   ├── landing.js  # Animasi scroll reveal dan penghitung angka untuk landing page & panduan
│   │   ├── theme.js    # Pengaturan tema terang/gelap (localStorage + preferensi sistem) & menu mobile
│   │   └── ui.js       # Fungsi rendering elemen DOM dan tabel HTML dinamis
│   └── main.js         # State aplikasi, event listener, inisialisasi, dan auto-load data/data.csv
├── tests/
│   └── regression.mjs  # Uji regresi fungsi murni tanpa dependensi eksternal
├── index.html          # Landing page (informasi proyek, tujuan, fungsi, dan animasi)
├── app.html            # Halaman utama aplikasi SPK seleksi beasiswa SAW
├── panduan.html        # Halaman panduan, rumus SAW, format CSV, dan FAQ
├── LICENSE             # Lisensi MIT
└── README.md           # Dokumentasi proyek
```

---

## Menjalankan Secara Lokal

Karena aplikasi menggunakan **ES Modules** (`<script type="module">`) dan `fetch("data/data.csv")`, jalankan aplikasi melalui server HTTP lokal (bukan membuka `index.html` langsung dengan protokol `file://`).

Contoh menggunakan Python:

```bash
python3 -m http.server 8000
```

Kemudian buka browser dan akses:

```text
http://localhost:8000
```

Alternatif lain: gunakan ekstensi **Live Server** di VS Code atau server statis lainnya.

---

## Cara Menggunakan

1. Buka `index.html` melalui browser untuk melihat landing page, lalu klik **Mulai Seleksi Beasiswa** (atau buka langsung `app.html`).
2. Pilih file dataset `.csv` melalui tombol input file (atau letakkan `data/data.csv` di proyek agar termuat otomatis).
3. Pilih kolom yang ingin dinilai lalu klik **Tambah sebagai kriteria SAW**. Pilih Benefit atau Cost sesuai aturan beasiswa. Jika kolom berupa kategori teks, isi nilai angka untuk tiap kategori.
5. Tentukan jumlah **Kuota** dan sesuaikan persentase **Bobot kriteria (%)** (total bobot harus tepat `100` dan tanpa nilai negatif).
6. Lihat daftar peringkat pada tabel **Hasil peringkat** (baris berwarna hijau lembut dengan pil **Diterima** menandakan kandidat yang masuk kuota).
7. Klik **Unduh hasil lengkap (CSV)** untuk menyimpan peringkat dan seluruh nilai kriteria ke `hasil_beasiswa.csv`.

---

## Deployment (GitHub Pages / GitHub Actions)

Proyek ini sepenuhnya statis dan menggunakan path relatif untuk seluruh aset (`css/style.css`, `js/main.js`, import antar-modul, dan `data/data.csv`). Untuk mendeploy via GitHub Actions ke GitHub Pages:

- Pastikan seluruh isi root repositori (`index.html`, `app.html`, `panduan.html`, folder `data/`, folder `css/`, dan folder `js/`) ikut diunggah sebagai artefak Pages.
- Tidak diperlukan perintah instalasi paket ataupun proses *build*.

---

## Lisensi

Proyek ini dilisensikan di bawah [MIT License](LICENSE) — Copyright (c) 2026 Lutfan Alaudin Naja.

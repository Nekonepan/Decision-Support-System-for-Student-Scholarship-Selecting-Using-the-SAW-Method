# SPK Penerima Beasiswa Prestasi dengan Metode SAW

Aplikasi web statis **Sistem Pendukung Keputusan (SPK)** untuk menyeleksi dan memeringkatkan calon penerima beasiswa prestasi menggunakan metode **Simple Additive Weighting (SAW)**.

Aplikasi ini dibangun menggunakan HTML, CSS, dan JavaScript murni (**ES Modules**) tanpa dependensi eksternal maupun proses *build*, sehingga ringan dan siap dijalankan langsung melalui server statis atau **GitHub Pages**.

---

## Fitur Utama

- **Impor Data CSV**: Mendukung unggah file `.csv` dengan pemisah koma (`,`) maupun titik koma (`;`), termasuk penghapusan BOM UTF-8 secara otomatis.
- **Auto-load Dataset**: Jika file `data.csv` tersedia di root proyek, aplikasi otomatis memuatnya saat halaman dibuka.
- **Filter Kandidat Fleksibel**:
  - Menyaring mahasiswa berstatus `Enrolled` (aktif).
  - Menyaring mahasiswa yang belum pernah menerima beasiswa (`Scholarship holder = 0`).
- **Pengaturan Bobot Interaktif**: Bobot empat kriteria dapat diubah langsung di UI dengan validasi otomatis (total harus `100%` dan tidak boleh bernilai negatif).
- **Penentuan Kuota & Pratinjau Hasil**: Menentukan jumlah kuota penerima (`default: 50`) dan menampilkan tabel peringkat hingga `kuota + 10` baris (status **Diterima** dan **Cadangan**).
- **Ekspor Hasil ke CSV**: Mengunduh seluruh daftar peringkat ke file `hasil_beasiswa.csv`.
- **Tema Terang & Gelap Otomatis**: Mengikuti preferensi tema sistem pengguna (`prefers-color-scheme`).

---

## Metode SAW & Kriteria Penilaian

Mesin inti SAW pada [js/saw.js](js/saw.js) mendukung kriteria bertipe **benefit** maupun **cost** secara generik. Pada preset bawaan (`ACADEMIC_PRESET` di [js/presets.js](js/presets.js)), seluruh kriteria bertipe **benefit** (semakin tinggi nilainya, semakin baik).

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

### Input (`data.csv` atau file unggahan pengguna)

Parser mendeteksi delimiter `;` atau `,` dari baris header. Kolom yang digunakan oleh aplikasi:

- **Kolom wajib** (divalidasi saat file dibaca):
  - `Admission grade`
  - `Target`
- **Kolom filter & perhitungan kriteria**:
  - `Target` — bernilai `"Enrolled"` untuk mahasiswa aktif
  - `Scholarship holder` — bernilai `0` jika belum menerima beasiswa
  - `Curricular units 1st sem (enrolled)` & `Curricular units 2nd sem (enrolled)`
  - `Curricular units 1st sem (approved)` & `Curricular units 2nd sem (approved)`
  - `Curricular units 1st sem (grade)` & `Curricular units 2nd sem (grade)`

### Output (`hasil_beasiswa.csv`)

File unduhan berisi seluruh kandidat yang lolos filter beserta peringkat dan status kelulusan sesuai kuota:

```csv
peringkat,no_data,skor,status
1,12,0.9450,Diterima
2,45,0.9125,Diterima
...
51,88,0.6810,Tidak
```

---

## Struktur Proyek

```text
.
├── css/
│   └── style.css       # Gaya tampilan, tabel, dan tema terang/gelap
├── js/
│   ├── config.js       # Konstanta global aplikasi (batas pratinjau, toleransi bobot)
│   ├── csv.js          # Parser CSV generik serta generator & pengunduh CSV hasil
│   ├── presets.js      # Adaptor preset dataset bawaan (ACADEMIC_PRESET) ke model kandidat SAW
│   ├── saw.js          # Mesin SAW generik (validasi bobot, normalisasi benefit & cost, ranking)
│   ├── ui.js           # Fungsi rendering elemen DOM dan tabel HTML dinamis
│   └── main.js         # State aplikasi, event listener, inisialisasi, dan auto-load data.csv
├── index.html          # Halaman utama aplikasi
├── LICENSE             # Lisensi MIT
└── README.md           # Dokumentasi proyek
```

---

## Menjalankan Secara Lokal

Karena aplikasi menggunakan **ES Modules** (`<script type="module">`) dan `fetch("data.csv")`, jalankan aplikasi melalui server HTTP lokal (bukan membuka `index.html` langsung dengan protokol `file://`).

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

1. Buka aplikasi melalui browser.
2. Pilih file dataset `.csv` melalui tombol input file (atau letakkan `data.csv` di root proyek agar termuat otomatis).
3. Atur filter kandidat (`Hanya mahasiswa berstatus Enrolled`, `Hanya yang belum menerima beasiswa`) dan jumlah **Kuota**.
4. Sesuaikan persentase **Bobot kriteria (%)** jika diperlukan (pastikan total bobot tepat `100` dan tidak bernilai negatif).
5. Lihat daftar peringkat pada tabel **Hasil peringkat** (baris berwarna biru menandakan kandidat berstatus **Diterima** sesuai kuota).
6. Klik **Unduh hasil (CSV)** untuk menyimpan seluruh hasil pemeringkatan ke `hasil_beasiswa.csv`.

---

## Deployment (GitHub Pages / GitHub Actions)

Proyek ini sepenuhnya statis dan menggunakan path relatif untuk seluruh aset (`css/style.css`, `js/main.js`, import antar-modul, dan `data.csv`). Untuk mendeploy via GitHub Actions ke GitHub Pages:

- Pastikan seluruh isi root repositori (`index.html`, folder `css/`, dan folder `js/`) ikut diunggah sebagai artefak Pages.
- Tidak diperlukan perintah instalasi paket ataupun proses *build*.

---

## Lisensi

Proyek ini dilisensikan di bawah [MIT License](LICENSE) — Copyright (c) 2026 Lutfan Alaudin Naja.

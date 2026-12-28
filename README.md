# SPK Penerima Beasiswa Prestasi dengan Metode SAW

Aplikasi web statis **Sistem Pendukung Keputusan (SPK)** untuk menyeleksi dan memeringkatkan calon penerima beasiswa prestasi menggunakan metode **Simple Additive Weighting (SAW)**.

Aplikasi ini dibangun menggunakan HTML, CSS, dan JavaScript murni (**ES Modules**) tanpa dependensi eksternal maupun proses *build*, sehingga ringan dan siap dijalankan langsung melalui server statis atau **GitHub Pages**.

---

## Fitur Utama

- **Impor Data CSV Fleksibel (Mode Preset & Mode Custom)**:
  - Mendukung unggah file `.csv` dengan pemisah koma (`,`) maupun titik koma (`;`), termasuk BOM UTF-8, field berpetik, delimiter di dalam field, dan baris baru dalam field.
  - **Mode Preset (Akademik)**: Aktif otomatis jika file CSV sesuai dengan format dataset akademik bawaan.
  - **Mode Custom (Column Mapping)**: Aktif otomatis untuk dataset dengan struktur kolom berbeda; pengguna dapat memilih kolom identitas, memetakan kolom CSV menjadi kriteria dinamis (`Benefit` atau `Cost`), serta menambah/menghapus kriteria langsung di UI.
- **Auto-load Dataset**: Jika file `data.csv` tersedia di root proyek, aplikasi otomatis memuatnya saat halaman dibuka.
- **Filter Seleksi Beasiswa Indonesia**: Mengganti checkbox `Enrolled`/`Scholarship holder` dengan filter berbasis kolom CSV. Aplikasi memberi saran untuk Program Studi, Semester, Status Mahasiswa, IPK, Penghasilan Orang Tua, Jumlah Tanggungan, dan KIP/KKS/bantuan bila nama kolom yang sesuai ditemukan. Pengguna mengisi sendiri nilai dan operator (`=`, `≠`, `≥`, `≤`); tidak ada syarat yang diterapkan otomatis.
- **Pemilihan Kriteria Manual**: Pengguna memilih kolom satu per satu sebagai kriteria SAW. Bobot awal otomatis dibagi rata (2 kriteria = 50% masing-masing; 4 = 25%), lalu tetap dapat diubah manual. Untuk kolom kategori teks, pengguna memberi skor angka pada setiap kategori.
- **Skor awal status rumah**: Untuk kategori dataset bawaan, skor contoh Benefit adalah `Milik Sendiri = 1`, `Mengontrak = 2`, `Menumpang = 3`. Pengguna dapat mengubah setiap skor sesuai kebijakan seleksi.
- **Pengaturan Bobot Interaktif**: Bobot empat kriteria dapat diubah langsung di UI dengan validasi otomatis (total harus `100%` dan tidak boleh bernilai negatif).
- **Validasi Data Custom**: Baris dengan kriteria kosong, non-angka, atau nilai Cost negatif dikeluarkan dari peringkat dan ringkasan masalah ditampilkan.
- **Tie-breaker Custom**: Pengguna dapat memilih kolom tie-breaker dan urutan naik/turun.
- **Penentuan Kuota & Pratinjau Hasil**: Menentukan jumlah kuota penerima (`default: 50`) dan menampilkan tabel peringkat hingga `kuota + 10` baris (status **Diterima** dan **Cadangan**).
- **Ekspor Hasil ke CSV**: Mengunduh seluruh daftar peringkat ke file `hasil_beasiswa.csv`.
- **Konfigurasi**: Pengaturan disimpan otomatis di `localStorage`, dapat diunduh sebagai JSON, dan dapat dimuat kembali setelah CSV yang sesuai dibuka.
- Konfigurasi lama yang tersimpan sebelum profil kriteria Indonesia tidak dipulihkan otomatis; aplikasi memakai ruang penyimpanan baru untuk profil ini.
- **Ekspor Hasil Lengkap**: CSV memuat peringkat, identitas, seluruh nilai kriteria, skor, dan status.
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

Parser mendeteksi delimiter `;` atau `,` dari baris header. Aplikasi mendukung dua skema input:

1. **Mode Preset (`ACADEMIC_PRESET`)** — adaptor perhitungan akademik aktif otomatis bila header memiliki `Admission grade` serta kolom semester untuk `enrolled`, `approved`, dan `grade`. Filter seleksi tidak lagi bergantung pada `Target` atau `Scholarship holder`.
   - `Curricular units 1st sem (enrolled)` & `Curricular units 2nd sem (enrolled)`
   - `Curricular units 1st sem (approved)` & `Curricular units 2nd sem (approved)`
   - `Curricular units 1st sem (grade)` & `Curricular units 2nd sem (grade)`
2. **Mode Custom (*Column Mapping*)** — aktif otomatis untuk file CSV di luar preset akademik. Pengguna memilih kolom numerik sebagai kriteria secara manual, menentukan tipe (`Benefit`/`Cost`), bobot, kolom identitas, serta filter dinamis.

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
│   └── style.css       # Gaya tampilan, tabel, dan tema terang/gelap
├── js/
│   ├── config.js       # Konstanta global aplikasi (batas pratinjau, toleransi bobot)
│   ├── csv.js          # Parser CSV generik serta generator & pengunduh CSV hasil
│   ├── mapper.js       # Adaptor mode custom (deteksi kolom numerik, pemetaan kolom, filter dinamis)
│   ├── presets.js      # Adaptor preset dataset bawaan (ACADEMIC_PRESET) & deteksi kecocokan header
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
3. Aplikasi otomatis memilih **Mode Preset** (jika cocok dengan dataset akademik bawaan) atau **Mode Custom** (jika struktur kolom berbeda).
4. Pada **Mode Custom**, pilih kolom lalu klik **Tambah sebagai kriteria SAW**. Bobot awal dibagi rata dan bisa diedit; pilih Benefit atau Cost sesuai aturan beasiswa. Jika kolom berupa kategori teks, isi nilai angka untuk setiap kategori berdasarkan aturan program.
5. Tentukan jumlah **Kuota** dan sesuaikan persentase **Bobot kriteria (%)** (total bobot harus tepat `100` dan tanpa nilai negatif).
6. Lihat daftar peringkat pada tabel **Hasil peringkat** (baris berwarna biru menandakan kandidat berstatus **Diterima** sesuai kuota).
7. Klik **Unduh hasil lengkap (CSV)** untuk menyimpan peringkat dan seluruh nilai kriteria ke `hasil_beasiswa.csv`.
8. Pengaturan disimpan otomatis pada browser. Gunakan **Unduh konfigurasi (JSON)** untuk cadangan atau pindah perangkat; muat CSV yang sesuai sebelum mengimpor konfigurasi.

---

## Deployment (GitHub Pages / GitHub Actions)

Proyek ini sepenuhnya statis dan menggunakan path relatif untuk seluruh aset (`css/style.css`, `js/main.js`, import antar-modul, dan `data.csv`). Untuk mendeploy via GitHub Actions ke GitHub Pages:

- Pastikan seluruh isi root repositori (`index.html`, folder `css/`, dan folder `js/`) ikut diunggah sebagai artefak Pages.
- Tidak diperlukan perintah instalasi paket ataupun proses *build*.

---

## Lisensi

Proyek ini dilisensikan di bawah [MIT License](LICENSE) — Copyright (c) 2026 Lutfan Alaudin Naja.

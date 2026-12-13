# Detailed Backlog — QuickOrder Sprint 1

## Ringkasan kapasitas

- **Cakupan yang diminta:** seluruh 14 acceptance criteria dalam `REQUIREMENTS.md`.
- **Batas sprint yang direncanakan:** 1,5 hari kerja. Mengikuti rencana sebelumnya, kapasitas perencanaan adalah **12 jam efektif**.
- **Estimasi backlog:** **43 jam-orang**, belum termasuk waktu tunggu akses/layanan eksternal. Rentang ketidakpastian awal sekitar **34–52 jam-orang** karena fitur belum diimplementasikan dan scaffold berbeda dari target dokumen.
- **Kesimpulan:** backlog lengkap ini dapat dicatat dalam satu sprint sesuai permintaan, tetapi **tidak realistis untuk dijanjikan selesai dalam 12 jam**. Kekurangan kapasitas estimasi dasar adalah **31 jam-orang**. Jangan menurunkan persyaratan keamanan atau integritas transaksi demi mengejar kapasitas.

Estimasi adalah jam kerja engineering untuk seorang kontributor, bukan durasi kalender. Asumsi perhitungan: implementasi UI fungsional tanpa polish khusus; akses proyek Supabase/Cloudinary dan env disediakan; provisioning akun/layanan serta waktu tunggu approval tidak dihitung. Keputusan target sprint adalah mempertahankan Next.js 16 dan `app/` di root; migrasi ke Next.js 15/`src/` tidak termasuk.

## Progress

- [x] **QO-01 — Fondasi aplikasi dan integrasi Supabase:** selesai. ESLint dan production build lulus; endpoint health Supabase Auth membalas HTTP 200.
- [x] **QO-02 — Skema, RPC, RLS, dan integritas stok:** selesai. Pengguna mengonfirmasi eksekusi migrasi, publication Realtime, uji transaksi/restock dengan rollback, dan pendaftaran admin berhasil. Pemeriksaan public API juga menunjukkan 8 produk aktif, pembacaan anon `orders`/`order_items` kosong, lookup guest invalid mengembalikan null/array kosong, dan RPC dashboard menolak anon (401).
- [x] **QO-03 — Katalog produk dan keranjang guest:** selesai. Verifikasi browser membuktikan 8 produk aktif, filter kategori dan pencarian, dua produk di keranjang dengan subtotal konsisten, batas kuantitas sesuai stok, persistensi setelah refresh, pengosongan persisten, halaman `/checkout` placeholder, dan tidak ada horizontal overflow pada viewport mobile. Typecheck dan lint lulus.
- [x] **QO-04 — Checkout dan pembuatan pesanan atomik:** selesai. Form checkout dan detail minimal `/order/[code]` terimplementasi; typecheck dan lint lulus. Uji RPC live membuat order dua produk dengan total server Rp324.000, menyimpan kode, mengosongkan keranjang, dan mengurangi stok masing-masing satu (34→33 dan 29→28). Order uji `QO-YZCX2A` masih berstatus pending karena sesi admin/CLI tidak tersedia untuk membatalkannya; pengguna menyetujui agar dibiarkan pending.
- [x] **QO-05 — Pesanan Saya dan pelacakan kode:** selesai. Daftar tersimpan memuat status terbaru dari RPC, mendukung penghapusan kode dan pelacakan manual (kode valid disimpan sebelum lookup), detail polling 15 detik, dan instruksi transfer dari env. Typecheck/lint lulus; uji browser mengonfirmasi order live muncul setelah refresh, penghapusan dan penyimpanan ulang, validasi format, serta perubahan status mock terdeteksi dalam 16,3 detik.
- [x] **QO-06 — Login dan proteksi admin:** selesai. Implementasi dan typecheck/lint lulus, redirect guest `/admin` → `/login` dan akses dari sesi admin terverifikasi. Pengguna mengonfirmasi uji login form, penolakan non-admin, dan logout end-to-end berhasil.
- [x] **QO-07 — Ringkasan dan grafik dashboard:** selesai. Memakai tiga RPC admin yang sudah ada untuk lima metrik, tren pendapatan harian, lima produk terlaris, komposisi status, dan filter hari ini/7/30 hari. Typecheck, lint, dan UI detector lulus; browser admin memuat data, state kosong pendapatan terbayar tampil sesuai data, filter bekerja, dan simulasi RPC 503 menampilkan error lalu pulih lewat tombol coba lagi.
- [ ] **QO-08 — Tabel transaksi dan pembaruan Realtime:** implementasi selesai di route `/admin/orders`; `/admin` difokuskan pada ringkasan dan grafik. Detail koneksi tidak ditampilkan ke pengguna; error dicatat untuk debugging dan toast order baru tetap tampil. Typecheck, lint, UI detector, dan uji browser untuk pemuatan data, pencarian kode/nama, serta filter status/tanggal lulus. Uji INSERT live dengan target <3 detik belum dilakukan karena memerlukan pembuatan order yang mengubah stok; menunggu uji manual pengguna.
- [ ] **QO-09 — Detail dan aksi status pesanan admin:** implementasi tersedia sebagai sheet kanan pada `/admin/orders`, dengan detail pelanggan/item dan select status pesanan/pembayaran. Typecheck, lint, UI detector, serta uji browser untuk membuka/menutup sheet dan memilih status lulus. Guard database untuk status cancelled final ditambahkan pada [panduan SQL manual](docs/supabase-manual.md), tetapi perlu dijalankan pengguna. Uji simpan status dan dampak restock belum dilakukan agar tidak mengubah order/stok live tanpa izin.
- [ ] **QO-10 — CRUD dan status aktif produk:** implementasi tersedia di `/admin/products`, `/admin/products/new`, dan `/admin/products/[id]`; mencakup pencarian, filter kategori/status, pagination, validasi form, toggle aktif, invalidasi query, konfirmasi hapus, serta penanganan FK `23503` dengan opsi nonaktifkan. Typecheck, lint, UI detector, pemuatan daftar/edit, validasi nama, dan responsivitas mobile lulus. Belum mengubah data live untuk menguji create/update/toggle/delete.
- [ ] **QO-11 — Upload dan penghapusan gambar Cloudinary:** implementasi signed-upload dan delete routes dengan pemeriksaan admin, batas ukuran/format di klien, preview, URL/public ID, transformasi gambar, serta cleanup best-effort untuk upload yang diganti/dihapus, formulir yang ditinggalkan, dan gambar lama setelah penyimpanan berhasil. Tanpa sesi admin, endpoint sign mengembalikan 401; pengujian browser memverifikasi penolakan format gambar. Pengguna memilih mengizinkan cleanup untuk aset lama di `my-app-folder` selain folder baru `quickorder/products`. Upload/penghapusan Cloudinary live belum diuji agar tidak membuat atau menghapus aset tanpa izin.
- [x] **QO-12 — State UX dan responsivitas:** memastikan state loading/error/retry/kosong pada halaman data; menambahkan retry pada kegagalan memuat produk edit, menyamakan fallback gambar produk admin, badge status di detail pesanan, dan target sentuh navigasi yang lebih nyaman. Format Rupiah/tanggal Jakarta, badge, toast dan fallback yang sudah tersedia dipertahankan. Typecheck, lint, UI detector, serta browser smoke test pada lebar 360 px dan desktop untuk storefront, pesanan, dan admin lulus tanpa horizontal overflow.
- [ ] **QO-13 — Uji integrasi, keamanan, dan acceptance:** audit read-only Supabase live, smoke test route publik/admin, validasi proteksi Cloudinary dan secret bundle, lint, production build, dependency audit, serta pemeriksaan migration/RLS selesai. Acceptance mutasi live yang mengubah stok/order, sesi admin browser, upload/delete Cloudinary live, dan Realtime lintas tab masih memiliki gap karena tidak tersedia environment terisolasi/sesi admin yang dapat dipakai tanpa memengaruhi data toko; gap tersebut dicatat pada bagian QO-13 di bawah.
- [ ] **QO-14 — Konfigurasi dan verifikasi deployment Vercel:** belum dikerjakan; deployment target dan env Vercel masih perlu diverifikasi.

### Bukti dan gap QO-13

**Lulus:**

- Supabase anon dapat membaca produk aktif, tetapi tidak dapat membaca produk nonaktif, `orders`, atau `order_items` melalui REST; query tabel order mengembalikan array kosong.
- Lookup kode order guest yang tidak valid mengembalikan `null`; lookup batch kode tidak dikenal mengembalikan array kosong; input batch lebih dari 50 kode ditolak HTTP 400.
- RPC dashboard menolak anon dengan HTTP 401.
- Route `/admin` mengarahkan guest ke `/login` dengan HTTP 307.
- Route `/api/cloudinary/sign` dan `/api/cloudinary/delete` menolak guest dengan HTTP 401.
- Route `/api/cloudinary/sign-payment-proof` hanya mengembalikan kebijakan JPG/PNG dan maksimum 5 MB; parameter `allowed_formats=jpg,png` kini ikut ditandatangani dan dikirim saat upload.
- Tidak ada `CLOUDINARY_API_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, atau `service_role` pada source client-capable maupun `.next/static`; `.env.local` tidak terlacak Git dan source map client tidak ditemukan.
- Migration memuat RLS untuk tabel exposed, grant/revoke RPC, FK produk yang mencegah penghapusan produk yang dirujuk order, dan trigger restock saat pembatalan.
- `npm run lint` lulus tanpa error, `npm run build` lulus, dan `npm audit --omit=dev` menemukan 0 vulnerability produksi.
- Route publik `/`, `/checkout`, dan `/my-orders` merespons HTTP 200.

**Gap yang belum dapat dibuktikan secara live:**

- Checkout dua produk, authoritative price, stok cukup/tidak cukup, dan rollback atomik membutuhkan mutasi database; sebelumnya pernah diuji pada QO-04, tetapi belum diulang sebagai suite QO-13 pada environment terisolasi.
- Status/payment update, COD pending → processing → paid, transfer verification, restock aktual, toggle produk, FK delete, dan invalidasi cache belum diuji dengan perubahan data live pada sesi ini.
- Login admin/non-admin dan drawer admin tidak dapat diuji penuh melalui browser automation karena koneksi CDP browser shared timeout; redirect guest sudah diuji via HTTP.
- Upload/delete aset Cloudinary live tidak dijalankan agar tidak membuat atau menghapus aset produksi.
- Realtime lintas tab dengan INSERT baru dan target kurang dari 3 detik belum dibuktikan pada sesi ini.
- Validasi payload guest terhadap order historis tidak dapat dijalankan karena kode acceptance order `QO-YZCX2A` sudah tidak tersedia; struktur RPC/migration tetap hanya memilih field yang diizinkan.

QO-14 telah disiapkan secara repository-level melalui checklist deployment dan dokumentasi environment di README. Verifikasi deployment Vercel belum dapat dilakukan: Vercel CLI tidak tersedia, tidak ada project/deployment URL atau token Vercel pada environment ini, dan deployment live memerlukan akses serta keputusan pemilik project. Preview/Production harus diverifikasi oleh pemilik setelah project dihubungkan ke Vercel.

### QO-14 — Status implementasi dan blocker deployment

**Selesai di repository:**

- `.env.example` mendokumentasikan seluruh variabel publik Supabase, pembayaran, dan Cloudinary, serta membedakan `CLOUDINARY_API_SECRET` sebagai secret server-only.
- Tidak ada `vercel.json` yang diperlukan; Next.js dapat dideploy memakai konfigurasi standar Vercel.
- `next.config.ts` sudah mengizinkan asset Cloudinary melalui `remotePatterns`.
- Production build berhasil dengan `npm run build`.
- Secret scan terhadap `.next/static` tidak menemukan `CLOUDINARY_API_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, atau `service_role`; `.env.local` tidak terlacak Git.
- Checklist environment, migration, admin membership, Realtime, route smoke test, dan urutan Preview → Production ditambahkan ke README.

**Belum terverifikasi / blocker:**

- Belum ada akses Vercel CLI, token, project ID, atau deployment URL.
- Belum dapat memastikan env Preview/Production sudah diisi pada dashboard Vercel.
- Belum dapat memverifikasi domain deployment, login admin, signed upload, Realtime lintas tab, dan mutasi order pada environment Preview/Production.

Perintah minimum setelah akses Vercel tersedia:

```bash
vercel link
vercel env pull .env.vercel-preview
vercel deploy
vercel deploy --prod
```

Jangan menjalankan perintah tersebut dengan secret yang ditempel di shell history; gunakan Vercel Environment Variables atau secret manager.

## Backlog sprint

| ID    | Prioritas | Story                                        |   Estimasi | Dependensi          | AC        |
| ----- | --------- | -------------------------------------------- | ---------: | ------------------- | --------- |
| QO-01 | P0        | Fondasi aplikasi dan integrasi Supabase      |    2,5 jam | —                   | —         |
| QO-02 | P0        | Skema, RPC, RLS, dan integritas stok         |      5 jam | QO-01               | 2, 5, 10  |
| QO-03 | P0        | Katalog produk dan keranjang guest           |    3,5 jam | QO-01, QO-02        | 1, 11, 14 |
| QO-04 | P0        | Checkout dan pembuatan pesanan atomik        |    3,5 jam | QO-02, QO-03        | 1, 2      |
| QO-05 | P0        | Pesanan Saya dan pelacakan kode              |    2,5 jam | QO-01, QO-02, QO-04 | 3, 4, 9   |
| QO-06 | P0        | Login dan proteksi admin                     |    2,5 jam | QO-01, QO-02        | 6         |
| QO-07 | P1        | Ringkasan dan grafik dashboard               |      4 jam | QO-02, QO-06        | 7         |
| QO-08 | P1        | Tabel transaksi dan pembaruan Realtime       |    3,5 jam | QO-02, QO-06, QO-07 | 7, 8      |
| QO-09 | P1        | Detail dan aksi status pesanan admin         |    1,5 jam | QO-02, QO-06, QO-08 | 9, 10     |
| QO-10 | P1        | CRUD dan status aktif produk                 |    3,5 jam | QO-02, QO-06        | 11, 13    |
| QO-11 | P1        | Upload dan penghapusan gambar Cloudinary     |      3 jam | QO-06, QO-10        | 12, 13    |
| QO-12 | P1        | State UX dan responsivitas                   |    1,5 jam | QO-03–QO-11         | 14        |
| QO-13 | P0        | Uji integrasi, keamanan, dan acceptance      |      5 jam | QO-04–QO-12         | 1–14      |
| QO-14 | P1        | Konfigurasi dan verifikasi deployment Vercel |    1,5 jam | QO-13               | 14        |
|       |           | **Total**                                    | **43 jam** |                     |           |

### QO-01 — Fondasi aplikasi dan integrasi Supabase

**User story:** Sebagai tim pengembang, saya ingin fondasi data dan aplikasi siap agar seluruh fitur memakai pola client, tipe, validasi, serta cache yang konsisten.

**Task teknis**

- Pertahankan scaffold Next.js 16 dengan `app/` root sesuai keputusan; sesuaikan implementasi requirement ke struktur tersebut tanpa migrasi versi.
- Siapkan Supabase browser/server client dengan `@supabase/ssr`, env example tanpa nilai rahasia, tipe domain, validator dan format dasar.
- Siapkan QueryClient/provider, query keys, dan toast. Provider root menjadi tempat pemasangan context; implementasi CartContext/MyOrdersContext tetap berada di QO-03/QO-05.

**Kriteria selesai**

- Aplikasi dapat membuat koneksi Supabase pada sisi yang benar; secret tidak masuk bundle client.
- Query/provider tersedia untuk Client Components; struktur aktif dipakai konsisten.

### QO-02 — Skema, RPC, RLS, dan integritas stok

**User story:** Sebagai pemilik toko, saya ingin data transaksi dan stok dijaga di database agar pesanan tetap akurat meski ada permintaan bersamaan.

**Task teknis**

- Terapkan tabel, constraint, foreign key dan index untuk produk, pesanan, item, dan admin.
- Terapkan RLS dan grants least-privilege untuk guest, authenticated user, dan admin.
- Implementasikan RPC pembuatan order atomik: validasi input, baca harga dari database, lock/check stok, hitung total, simpan item dan kurangi stok.
- Implementasikan kode unik serta RPC lookup satu pesanan dan daftar kode; keluarkan hanya field yang diizinkan untuk guest.
- Tambahkan trigger restock saat pesanan dibatalkan, RPC agregasi dashboard, konfigurasi Realtime dan seed produk.
- Verifikasi akses anon ke tabel order dan eksekusi RPC admin.

**Kriteria selesai**

- Harga dari klien tidak dipercaya; order gagal secara atomik jika item/kuantitas/stok tidak valid.
- Guest tidak dapat membaca tabel order secara langsung atau menerima data pribadi yang dilarang.
- Pembatalan tidak menggandakan restock; fungsi dashboard hanya dapat dipanggil admin.

### QO-03 — Katalog produk dan keranjang guest

**User story:** Sebagai customer, saya ingin mencari produk dan mengatur keranjang tanpa membuat akun.

**Task teknis**

- Buat query/hook katalog untuk produk aktif, pencarian dan filter kategori.
- Buat kartu produk dengan harga, stok, gambar/fallback, dan aksi tambah.
- Buat CartContext dengan hydrate/persist `localStorage`, penggabungan produk, ubah kuantitas, hapus dan total.
- Buat halaman keranjang dengan batas kuantitas berdasarkan stok yang diketahui dan navigasi ke checkout.

**Kriteria selesai**

- Hanya produk aktif yang terlihat; kuantitas dan total keranjang terbarui konsisten.
- Keranjang bertahan setelah refresh dan tampilan dapat digunakan pada viewport mobile.

### QO-04 — Checkout dan pembuatan pesanan atomik

**User story:** Sebagai customer, saya ingin mengirim pesanan guest dengan data kontak dan metode pembayaran yang valid.

**Task teknis**

- Buat form checkout dengan validasi nama, nomor telepon, alamat/catatan opsional, serta COD/transfer.
- Kirim item ke RPC tanpa mempercayai harga dari client.
- Tampilkan state proses/error, cegah submit ganda dan tampilkan error stok dari server.
- Saat berhasil, simpan kode pesanan, kosongkan keranjang dan arahkan ke detail pesanan.

**Kriteria selesai**

- Satu transaksi menerima minimal dua produk berbeda; total server sama dengan hasil harga database.
- Kuantitas yang melebihi stok ditolak dengan pesan yang jelas; tidak ada stok negatif.

### QO-05 — Pesanan Saya dan pelacakan kode

**User story:** Sebagai customer guest, saya ingin menemukan kembali pesanan dan memantau statusnya setelah meninggalkan halaman.

**Task teknis**

- Buat MyOrdersContext yang hydrate/persist kode pesanan dengan batas jumlah dan tanpa duplikat.
- Buat daftar Pesanan Saya dari RPC kode tersimpan, aksi hapus, dan input pelacakan kode manual.
- Buat halaman detail berdasarkan kode dengan daftar item, total, status, status pembayaran dan instruksi transfer dari env.
- Tambahkan polling maksimal 15 detik dan tampilan untuk kode yang tidak ditemukan.

**Kriteria selesai**

- Kode pesanan tetap tersedia setelah refresh; kode valid menampilkan detail dan kode invalid menampilkan pesan tidak ditemukan.
- Perubahan status admin tampak pada pembaruan guest berikutnya paling lambat 15 detik.

### QO-06 — Login dan proteksi admin

**User story:** Sebagai admin, saya ingin login dengan akun terdaftar dan memastikan pengguna lain tidak dapat membuka dashboard.

**Task teknis**

- Buat login Supabase Auth email/password dan redirect sesuai sesi.
- Implementasikan middleware untuk refresh sesi dan melindungi rute admin.
- Periksa keanggotaan `admin_users` di server layout; tolak user yang bukan admin.
- Sediakan logout dan state error login yang layak.

**Kriteria selesai**

- Guest diarahkan ke login; authenticated non-admin tetap ditolak.
- Pemeriksaan otorisasi berlangsung di server, bukan hanya menyembunyikan UI.

### QO-07 — Ringkasan dan grafik dashboard

**User story:** Sebagai admin, saya ingin melihat metrik dan tren penjualan dalam rentang waktu yang dipilih.

**Task teknis**

- Buat hook query untuk RPC ringkasan, penjualan per hari, dan produk terlaris.
- Buat kartu total pendapatan, order, rata-rata order, pending, dan item terjual.
- Buat grafik tren, produk terlaris, dan komposisi status.
- Tambahkan filter hari ini/7 hari/30 hari dengan default 7 hari serta loading/error/empty states.

**Kriteria selesai**

- Nilai dan grafik mengikuti rentang waktu serta definisi pendapatan pada requirement.
- Data hanya tersedia bagi admin dan error menyediakan cara mencoba lagi.

### QO-08 — Tabel transaksi dan pembaruan Realtime

**User story:** Sebagai admin, saya ingin melihat transaksi yang dapat dicari dan berubah otomatis saat ada aktivitas baru.

**Task teknis**

- Buat query daftar order beserta item, filter tanggal/status/kode/nama dan pagination.
- Buat tabel responsif dengan detail customer, item, nilai dan status pembayaran/pesanan.
- Subscribe perubahan tabel `orders`, invalidasi query admin, dan catat error koneksi tanpa menampilkan detail teknis Realtime ke pengguna.
- Beri toast untuk INSERT tanpa highlight baris atau keterangan durasi highlight; bersihkan subscription saat unmount.
- Uji event dari sesi/tab terpisah dan ukur waktu pembaruan.

**Kriteria selesai**

- Tabel berubah tanpa refresh saat order baru muncul, dengan target kurang dari 3 detik.
- Error koneksi dicatat untuk debugging; event tidak membuat subscription ganda.

### QO-09 — Detail dan aksi status pesanan admin

**User story:** Sebagai admin, saya ingin memeriksa detail pesanan dan memperbarui status pesanan maupun pembayaran.

**Task teknis**

- Buka detail order dalam sheet dari sisi kanan di halaman `/admin/orders`; gunakan tombol Detail pada setiap baris.
- Tampilkan customer, alamat/catatan, item, total, dan metode pembayaran.
- Sediakan select status pesanan dan pembayaran dengan tombol Simpan; tampilkan state pending/sukses/error.
- Batasi nilai status pada pilihan yang valid; tampilkan state pending/sukses/error.
- Invalidasi cache admin dan pastikan pelanggan mendapat status terbaru melalui polling.
- Status pesanan cancelled final dan tidak dapat dibuka kembali; payment status dapat dikoreksi dua arah.
- Uji perpindahan ke cancelled dengan trigger restock dan pastikan stok kembali tepat satu kali.

**Kriteria selesai**

- Perubahan status dan payment status tersimpan dan terlihat pada dashboard/detail guest.
- Pembatalan mengembalikan stok tepat satu kali.

### QO-10 — CRUD dan status aktif produk

**User story:** Sebagai admin, saya ingin menambah, mengubah, menonaktifkan, dan menghapus produk sesuai riwayat transaksinya.

**Task teknis**

- Buat tabel produk dengan pencarian, filter kategori/status dan pagination.
- Buat form create/edit dengan validasi nama, harga, stok, deskripsi dan status.
- Implementasikan toggle aktif serta invalidasi query storefront/admin setelah mutation.
- Konfirmasi hapus; tangani foreign-key `23503` dengan pesan dan aksi nonaktifkan.
- Hapus permanen produk yang belum pernah dipesan dan pertahankan snapshot riwayat produk yang sudah dipesan.

**Kriteria selesai**

- Produk nonaktif tidak tampil di storefront.
- Produk yang sudah dirujuk order tidak dihapus permanen; UI memberi opsi menonaktifkan.

### QO-11 — Upload dan penghapusan gambar Cloudinary

**User story:** Sebagai admin, saya ingin mengunggah dan mengganti gambar produk tanpa membocorkan secret.

**Task teknis**

- Validasi JPG/PNG/WebP dan batas ukuran 2 MB; tampilkan preview, loading dan error.
- Buat endpoint sign yang memeriksa admin dan menghasilkan signature untuk folder yang ditentukan.
- Upload dari browser menggunakan signature; simpan URL dan public ID bersama form produk.
- Buat endpoint delete yang memeriksa admin dan membatasi `public_id` ke folder produk.
- Setelah update/delete database sukses, hapus gambar lama; kegagalan hapus dicatat tanpa membatalkan operasi database.
- Tambahkan transformasi URL Cloudinary dan konfigurasi remote image bila menggunakan `next/image`.

**Kriteria selesai**

- Hanya admin dapat meminta signature atau penghapusan; Cloudinary secret hanya digunakan server-side.
- Gambar tampil di katalog; gambar produk yang belum pernah dipesan dihapus dari Cloudinary saat produk dihapus.

### QO-12 — State UX dan responsivitas

**User story:** Sebagai pengguna, saya ingin aplikasi berbahasa Indonesia yang tetap jelas saat loading, error, kosong, dan di layar kecil.

**Task teknis**

- Pastikan semua halaman data memiliki loading, error/retry dan empty states.
- Terapkan format Rupiah dan tanggal `Asia/Jakarta`, badge status, fallback gambar dan toast.
- Periksa navbar dan alur utama pada lebar minimal 360 px serta desktop.
- Perbaiki masalah aksesibilitas dasar pada label, fokus dan aksi kontrol.
- buat uinya agar tidka terlalu plain, berikan sentuhan animasi, transisi, accent dan komponen accessoris atau action lainnya.
- dan perbaiki semua komponen yang kelihatannya tidak sesuai denagn pedoman ui/ux yang proper pada umumnya

**Kriteria selesai**

- Storefront, halaman pesanan dan admin dapat digunakan pada mobile dan desktop; teks UI berbahasa Indonesia.

### QO-13 — Uji integrasi, keamanan, dan acceptance

**User story:** Sebagai pemilik produk, saya ingin memverifikasi alur utama dan batas keamanan sebelum aplikasi dirilis.

**Task teknis**

- Uji checkout dua produk, harga authoritative, stok cukup/tidak cukup, dan rollback atomik.
- Uji localStorage, kode valid/tidak valid, polling status, dan batas data RPC guest.
- Uji akses guest/non-admin/admin, RLS tabel, endpoint Cloudinary dan perlindungan secret.
- Uji status/payment update, restock, toggle produk, FK delete behavior, dan invalidasi cache.
- Jalankan lint/build; lakukan smoke test mobile/desktop dan pengujian Realtime lintas tab.
- Perbaiki blocker yang ditemukan dan catat hasil uji/gap yang masih tersisa.

**Kriteria selesai**

- Semua acceptance criteria 1–14 memiliki bukti uji yang sesuai; tidak cukup hanya memeriksa tampilan.

### QO-14 — Konfigurasi dan verifikasi deployment Vercel

**User story:** Sebagai pemilik, saya ingin aplikasi tersedia pada preview/production dengan environment yang dikonfigurasi dengan aman.

**Task teknis**

- Konfigurasikan env Supabase, Cloudinary dan pembayaran di Vercel tanpa memasukkan nilai rahasia ke repository.
- Deploy build dan verifikasi health, storefront, login/admin, gambar dan koneksi Realtime.
- Catat konfigurasi yang belum tersedia atau blocker izin/layanan.

**Kriteria selesai**

- Deployment dapat dibuka dan alur utama berfungsi dengan env target; tidak ada secret dalam source/build client.

## Dependensi dan hal yang perlu diputuskan sebelum mulai

- Keputusan target sprint: pertahankan Next.js 16 + root `app/`, meskipun berbeda dari requirement yang menyebut Next.js 15 + `src/`. Migrasi ke target requirement bukan bagian backlog ini.
- Siapkan akses ke Supabase project/SQL Editor, akun admin test, Cloudinary, dan Vercel; waktu tunggu akses tidak termasuk 43 jam.
- Konfirmasi definisi akun admin dan database target untuk menjalankan migration/seed.
- Requirement menyebut total 1,5 hari, tetapi tidak menetapkan jumlah jam efektif; hitungan kapasitas 12 jam mengikuti rencana sebelumnya. Ubah kapasitas jika kalender tim berbeda.

## Rekomendasi komitmen

Pertahankan semua QO-01–QO-14 sebagai backlog dalam sprint yang diminta, tetapi tandai sprint **overcommitted** sampai kapasitas atau scope dinegosiasikan. Dengan kapasitas 12 jam, jangan menyatakan semua 14 acceptance criteria akan selesai. Pemilik produk perlu memilih salah satu perubahan: menambah kapasitas/waktu, mengurangi acceptance criteria sprint ini, atau menerima target MVP tanpa klaim seluruh requirement selesai.

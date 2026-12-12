# Sprint Plan — QuickOrder

## Tujuan sprint

Target yang diminta adalah mencakup seluruh 14 acceptance criteria dalam satu sprint berdurasi **1,5 hari kerja**. Rincian user story, task teknis, estimasi, dependensi, dan kriteria selesai ada di [SPRINT_BACKLOG.md](./SPRINT_BACKLOG.md).

**Kapasitas dan estimasi tidak sejalan:** rencana awal memakai kapasitas 12 jam efektif, sementara estimasi backlog lengkap adalah 43 jam-orang (rentang awal 34–52 jam). Sprint ini karenanya berstatus **overcommitted**; semua kebutuhan tercakup dalam backlog, tetapi tidak realistis menjanjikan semuanya selesai dalam 1,5 hari.

## Kondisi awal dan keputusan

- Repository masih berupa starter Next.js; halaman katalog dan fitur bisnis belum dibuat.
- Scaffold menggunakan Next.js **16.5.1** dan folder `app/` di root, sedangkan requirement menyebut Next.js **15** dan `src/`. Keputusan untuk sprint ini: pertahankan scaffold yang ada; migrasi tidak termasuk backlog.
- Dependensi utama Supabase, TanStack Query, shadcn, Cloudinary, form, dan chart tampak sudah tersedia. Tetap verifikasi kompatibilitas API sebelum implementasi.
- Jangan membaca atau memasukkan nilai rahasia `.env.local` ke dokumen, log, atau commit.

## Prasyarat

1. Kredensial Supabase dan Cloudinary untuk development tersedia di environment lokal dan sudah diuji.
2. Akses proyek Supabase/SQL Editor tersedia; admin test user dapat dibuat.
3. Env Vercel tersedia bila deployment produksi termasuk target sprint.
4. Keputusan target telah ditetapkan: gunakan Next.js 16 dan `app/` di root. Ini berbeda dari requirement; perubahan tersebut perlu dicatat sebagai deviasi scope.

## Rencana tingkat tinggi

Urutan kerja mengikuti dependensi backlog:

1. Terapkan keputusan mempertahankan scaffold aktif dan siapkan fondasi aplikasi.
2. Selesaikan skema, RLS, RPC serta validasi integritas transaksi.
3. Bangun storefront, checkout, dan pelacakan guest.
4. Bangun autentikasi admin, dashboard, Realtime, aksi pesanan, dan manajemen produk.
5. Lengkapi UX, pengujian acceptance, lalu deploy bila akses layanan tersedia.

Semua requirement tetap tercakup dalam backlog; prioritas P0/P1 mengatur urutan, bukan mengubah acceptance criteria. Bila batas 1,5 hari tidak dapat berubah, kapasitas dan cakupan harus dinegosiasikan sebelum sprint dimulai.

## Kriteria selesai sprint

- [ ] Dua produk berbeda dapat dipesan tanpa login; total yang tersimpan dihitung dari harga database.
- [ ] Kuantitas melebihi stok ditolak dengan pesan yang jelas; stok tetap konsisten.
- [ ] Kode pesanan tersimpan dan tetap tampil di Pesanan Saya setelah refresh; kode valid dan tidak valid memberi hasil yang sesuai.
- [ ] Anon tidak dapat membaca baris `orders`/`order_items` secara langsung; lookup guest hanya mengembalikan field yang diizinkan.
- [ ] Guest dan akun non-admin tidak dapat mengakses `/admin`.
- [ ] Admin dapat melihat transaksi, menerima update baru tanpa refresh, dan mengubah status/pembayaran.
- [ ] Pembatalan mengembalikan stok; produk nonaktif tidak muncul di katalog.
- [ ] Seluruh 14 acceptance criteria pada `REQUIREMENTS.md` telah diverifikasi sesuai bukti uji di backlog.
- [ ] Build/lint yang tersedia berhasil; alur utama diuji manual pada lebar mobile dan desktop.
- [ ] Bila deployment disertakan: preview Vercel dapat dibuka dan seluruh env yang diperlukan sudah dikonfigurasi.

## Risiko dan mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Perbedaan Next.js 15 vs 16 dan root `app/` vs `src/` | Implementasi akan berbeda dari struktur requirement | Keputusan sprint: pertahankan scaffold; catat sebagai deviasi dan jangan lakukan migrasi dalam timebox ini |
| Supabase schema, RLS, RPC, atau akun admin belum siap | Menghambat semua flow data dan validasi keamanan | Jadikan persiapan proyek dan akses admin prasyarat hari pertama |
| Env Cloudinary/Vercel atau izin akses tidak tersedia | Upload/deploy tidak bisa diverifikasi | Gunakan placeholder untuk development; dokumentasikan blocker dan jangan mengekspos secret |
| Scope 14 kriteria terlalu besar untuk 12 jam | Tidak semua acceptance criteria realistis selesai dalam timebox | Negosiasikan kapasitas atau scope sebelum sprint; catat setiap kriteria yang belum selesai dan jangan klaim seluruh acceptance terpenuhi |
| Realtime tidak sesuai target <3 detik atau koneksi gagal | Dashboard tidak konsisten | Tampilkan status koneksi; verifikasi publication dan RLS, sediakan refetch/invalidation yang sesuai |

## Catatan estimasi

Estimasi 43 jam-orang adalah perencanaan awal dengan asumsi akses layanan eksternal tersedia; waktu tunggu akses/approval tidak dihitung. Migrasi ke Next.js 15/`src/` tidak termasuk. Tidak ada perubahan pada `.env.local` atau kode aplikasi dalam pembuatan rencana ini.

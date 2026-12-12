# PROMPT: Makeover UI/UX QuickOrder

Kamu adalah senior frontend engineer sekaligus UI/UX designer. Tugasmu: **melakukan makeover UI/UX menyeluruh** pada aplikasi QuickOrder yang sudah berfungsi, sampai terlihat modern, rapi, dan konsisten, tanpa merusak fungsi yang ada. Kerjakan semuanya dalam satu sesi, tanpa bertanya balik. Jika ada informasi yang kurang, ambil keputusan paling masuk akal dan catat di laporan akhir.

## 1. Konteks proyek

- Stack: Next.js App Router (folder `src/`), TypeScript, Tailwind CSS, **shadcn/ui**, TanStack Query, Supabase, Cloudinary.
- Struktur: `src/app` (halaman), `src/components/ui` (shadcn), `src/components/shared`, `src/features/*`, `src/hooks`, `src/lib`.
- Halaman storefront: `/` (katalog), `/cart`, `/checkout`, `/my-orders`, `/order/[code]`.
- Halaman admin: `/login`, `/admin` (ringkasan), `/admin/orders` atau transaksi, `/admin/orders/[id]`, `/admin/products`, `/admin/products/new`, `/admin/products/[id]`.
- Baca dulu `requirement.md` di root proyek untuk konteks fitur, lalu audit semua halaman dan komponen yang ada sebelum mengubah apa pun.

### Catatan penting: `requirement.md` adalah panduan awal, bukan batasan

Dokumen `requirement.md` dibuat di awal proyek sebagai **titik berangkat**. Isinya (daftar halaman, komponen, deskripsi tampilan, nama komponen, tata letak) bukan spesifikasi akhir yang harus diikuti secara harfiah. Hasil implementasi sebelumnya yang terlalu patuh pada dokumen itu justru membuat tampilan datar dan seadanya, karena agent hanya memenuhi daftar fitur tanpa menimbang kualitas UI/UX.

Sekarang yang berlaku:

- **Kamu diminta berpikir dan berimprovisasi** layaknya desainer produk. Jika pedoman UX, pola desain yang lazim, atau akal sehat menunjukkan solusi yang lebih baik daripada yang tertulis di `requirement.md` atau yang sudah ada di kode, **ambil solusi yang lebih baik** dan jangan ragu menyimpang dari dokumen.
- Kamu **boleh** mengubah susunan halaman, memecah atau menggabung komponen, mengganti nama komponen UI, menambah elemen pendukung (mini-cart, tooltip, empty state, skeleton, konfirmasi, tombol salin, dan sejenisnya), dan menambah detail UX yang tidak disebut di dokumen, selama tujuan fitur tetap terpenuhi.
- Daftar komponen, tata letak, dan pemetaan komponen shadcn di prompt ini pun adalah **arahan, bukan batas atas**. Jika menurutmu ada pendekatan yang lebih baik, lakukan dan jelaskan alasannya di laporan akhir.
- **Batasnya hanya satu:** perilaku dan data aplikasi harus tetap utuh (lihat aturan 1 di bawah). Kebebasan ini berlaku untuk presentasi, struktur UI, dan pengalaman pengguna, bukan untuk logika bisnis, skema database, atau kontrak antarlapisan.
- Jika `requirement.md` bertentangan dengan hasil audit tampilan (misalnya mendeskripsikan sesuatu yang secara UX buruk), prioritaskan kualitas pengalaman pengguna, lalu catat penyimpangan itu di laporan akhir.

## 2. Aturan wajib (jangan dilanggar)

1. **Hanya ubah tampilan dan UX.** Jangan ubah query Supabase, RPC, skema database, signature hook, query key, nama rute, key `localStorage`, skema validasi, atau logika bisnis.
2. Semua fitur yang sudah ada harus tetap berjalan: guest checkout multi-produk, kode pesanan, Pesanan Saya (localStorage), lacak kode, realtime dashboard, CRUD produk, upload Cloudinary, login admin.
3. Gunakan komponen shadcn/ui sebagai fondasi. Tambahkan komponen yang kurang lewat CLI (`npx shadcn@latest add ...`), misalnya `sheet`, `tooltip`, `avatar`, `breadcrumb`, `sidebar`, `tabs`, `toggle-group`, `popover`, `calendar`, `dropdown-menu`, `alert-dialog`, `skeleton`. Boleh menambah `date-fns` bila diperlukan. Jangan menambah library animasi atau UI besar lain.
4. Jangan menulis ulang isi `src/components/ui/` dari nol. Kustomisasi lewat token tema, `className`, atau komponen pembungkus di `components/shared/`.
5. Tetap Server Component kecuali file butuh hook, context, atau event handler (`'use client'`).
6. Seluruh teks antarmuka berbahasa Indonesia.
7. Setelah tiap fase, jalankan `npm run lint` dan `npx tsc --noEmit`. Di akhir jalankan `npm run build`. Perbaiki semua error sebelum lanjut.

## 3. Masalah yang ditemukan (harus diperbaiki)

Hasil review tampilan saat ini:

**Global**

- Gaya terlalu datar dan terkesan "editorial/brutalist": latar krem, sudut tajam tanpa radius, garis tipis di mana-mana, nyaris tanpa elevasi atau hierarki visual. Kesan e-commerce modern belum ada.
- Label, tombol, badge, dan meta dipaksa **HURUF KAPITAL kecil dengan letter-spacing lebar** (contoh: "NAMA PEMESAN", "TAMBAH", "HAPUS", "STOK 32"). Sulit dibaca dan terkesan asal.
- Lebar container tidak konsisten antarhalaman: konten katalog hampir selebar layar, keranjang dan checkout lebih sempit, Pesanan Saya lebih sempit lagi, dan logo navbar menempel ke tepi tanpa padding sehingga tidak sejajar dengan konten.
- Spasi dan ukuran font tidak mengikuti skala yang jelas; banyak area kosong besar yang tidak bermakna.

**Navigasi (storefront)**

- Navbar hanya berisi teks seadanya, logo tanpa identitas, tidak ada indikator halaman aktif yang benar. **Bug:** item "Keranjang" tampak selalu bergaris bawah (aktif) walau berada di halaman Katalog dan Pesanan Saya.
- Badge jumlah keranjang berupa kotak kecil di samping teks, bukan ikon keranjang dengan badge.
- Tidak terlihat navigasi mobile, mini-cart, maupun footer.

**Navigasi (admin)**

- Menu "Ringkasan, Transaksi, Produk, Admin" hanya deretan teks tanpa ikon dan tanpa status aktif yang jelas. Label "Admin" ambigu (bukan menu, bukan identitas pengguna). Tombol "Keluar" berdiri sendiri tanpa konteks akun.

**Katalog**

- Hero terlalu besar dan boros ruang; teks "8 produk aktif" melayang di kanan bawah tanpa kaitan; subjudul "Produk aktif dengan harga dan stok terkini" mengulang informasi.
- Pencarian dan filter kategori berada di sudut yang berjauhan; tidak ada pengurutan.
- Kartu produk datar tanpa border radius, hover, atau elevasi; kategori dan "STOK 32" berupa teks mikro kapital; stok selalu ditampilkan padahal hanya relevan saat menipis; tombol "+ TAMBAH" terlalu dominan dan memenuhi lebar kartu; harga kurang menonjol.

**Keranjang**

- Harga per item ("RP 175.000 / ITEM") berupa teks mikro kapital di atas nama; subtotal baris melayang di tengah kanan tanpa sejajar dengan apa pun; "Stok diketahui: 26" adalah copy yang canggung; tombol "HAPUS" kapital merah dengan bobot visual kecil dan tanpa konfirmasi atau opsi urungkan.
- Panel ringkasan memakai garis hitam tebal di atas dan tidak sticky; tidak ada empty state yang menarik.

**Checkout**

- Input hanya bergaris bawah tanpa kotak sehingga area ketik tidak jelas; label kapital mikro; tidak ada penanda wajib diisi; placeholder tidak konsisten (hanya telepon yang punya); tidak ada indikator langkah; kartu metode pembayaran polos tanpa ikon.

**Pesanan Saya**

- Badge status berupa kotak outline oranye kecil yang mengambang di sisi kanan; status pembayaran hanya teks biasa ("Transfer bank · Belum dibayar"); tombol "HAPUS" sejajar dengan badge dan harga sehingga hierarkinya kacau; labelnya ambigu (menghapus dari daftar lokal, bukan membatalkan pesanan).

**Admin: Produk**

- Switch aktif terlihat seperti kotak hitam-putih; dua tombol outline "UBAH" dan "HAPUS" di setiap baris terlalu berat dan membuat aksi destruktif setara dengan aksi biasa; "Stok menipis" hanya teks kecil di bawah nama; kolom stok dan teks "40 tersedia" duplikat; thumbnail terlalu kecil; belum ada tampilan mobile.

**Admin: Ringkasan**

- Angka KPI berupa teks polos tanpa kartu, ikon, atau konteks; empty state grafik memakan area sangat tinggi; label sumbu grafik produk terpotong dan membungkus 3 baris; tidak ada indikator "live" atau waktu pembaruan terakhir.

**Admin: Transaksi**

- Status pesanan dan status pembayaran memakai badge outline oranye yang **sama persis** dan ditumpuk, ditambah teks "COD/Transfer" yang mengambang, sehingga tidak bisa dibedakan sekilas; tautan "DETAIL" kapital bergaris bawah; baris tidak bisa diklik; teks bantuan filter tanggal melayang tanpa tempat yang jelas; tidak ada tampilan kartu untuk mobile.

## 4. Arah desain

**Karakter:** modern, bersih, ramah, dan tepercaya, seperti e-commerce kontemporer. Terang sebagai default; dukungan dark mode lewat token `.dark` adalah nilai tambah (opsional, jangan sampai mengorbankan hal utama).

**Token (atur di `src/app/globals.css` dan konfigurasi tema shadcn):**

- Warna: pertahankan biru sebagai warna utama dengan nuansa lebih hidup dan tetap tenang (kira-kira `#2563EB`), netral slate, latar halaman `slate-50` atau putih (hapus latar krem), permukaan kartu putih. Semantik: success emerald, warning amber, destructive rose, info sky.
- Radius: `rounded-lg` untuk input dan tombol, `rounded-xl` untuk kartu dan panel, `rounded-full` untuk badge dan chip.
- Elevasi: kartu memakai border halus + `shadow-sm`; hover kartu interaktif naik ke `shadow-md`. Kurangi garis pemisah hitam atau tebal.
- Tipografi: satu keluarga sans modern lewat `next/font` (misalnya Plus Jakarta Sans atau Inter). Skala: judul halaman 28 sampai 32 px bold, judul seksi 20 px semibold, body 14 sampai 16 px, meta minimal 12 px. **Hapus semua teks kapital dengan letter-spacing lebar**; gunakan sentence case. Angka uang dan tabel memakai `tabular-nums`.
- Spasi: skala kelipatan 4 px; antar seksi 24 sampai 32 px; padding kartu 16 sampai 24 px.
- Container: satu pola seragam `mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8` untuk navbar, konten, dan footer storefront. Halaman form dan keranjang memakai `max-w-5xl` di dalam pola yang sama, selalu rata tengah dan sejajar dengan logo navbar.
- Tombol: tinggi 40 px (h-10), teks sentence case dengan ikon 16 px, semua state (hover, active, focus-visible, disabled, loading). Target sentuh minimal 44 px di mobile.
- Gerak: transisi 150 sampai 200 ms (hover, fokus, buka dialog), hormati `prefers-reduced-motion`.

## 5. Navigasi: ikuti pedoman navigasi yang baik

Prinsip yang harus terpenuhi: lokasi pengguna selalu jelas (state aktif), item sedikit dan berlabel jelas (maksimal 5 sampai 7), ikon selalu disertai label, penempatan konsisten di semua halaman, mudah dijangkau ibu jari di mobile, dan dapat dioperasikan dengan keyboard.

### 5.1 Storefront

- **Navbar sticky** (`sticky top-0 z-40`, latar putih semi transparan + `backdrop-blur`, border bawah halus). Kiri: logo (ikon mark + wordmark "QuickOrder", tautan ke `/`). Tengah atau kiri setelah logo: menu **Katalog** dan **Pesanan Saya** (ikon + label di layar lebar). Kanan: tombol ikon **Keranjang** dengan `Badge` bulat di sudut kanan atas (disembunyikan jika 0, animasi kecil saat bertambah).
- Klik ikon keranjang membuka **mini-cart (`Sheet` dari kanan)**: daftar item ringkas, subtotal, tombol "Lihat keranjang" dan "Checkout". Halaman `/cart` tetap ada.
- **Status aktif** ditentukan dari `usePathname()` (cocok persis untuk `/`, prefix untuk rute lain), diberi gaya jelas (warna primer + latar tipis atau garis bawah) dan `aria-current="page"`. **Perbaiki bug** Keranjang yang selalu tampak aktif.
- **Mobile (< md):** top bar berisi logo dan ikon keranjang; navigasi utama pindah ke **bottom navigation bar** tetap (Katalog, Pesanan Saya, Keranjang dengan badge). Beri padding bawah pada konten agar tidak tertutup.
- **Skip link** "Lompat ke konten" untuk keyboard dan screen reader; fokus terlihat jelas.
- **Footer** ringkas: nama, tautan Katalog dan Pesanan Saya, hak cipta. Tautan masuk admin dibuat kecil dan tidak mencolok.
- Breadcrumb tidak perlu di storefront; sediakan tombol kembali yang jelas di `/order/[code]`, `/cart`, dan `/checkout`.

### 5.2 Admin

- Gunakan komponen **shadcn `Sidebar`** (collapsible, di mobile menjadi drawer) dengan item beri ikon: Ringkasan (`LayoutDashboard`), Transaksi (`ReceiptText`), Produk (`Package`). Status aktif jelas, `aria-current`, tooltip saat sidebar diciutkan.
- **Top bar admin:** tombol toggle sidebar, **breadcrumb** (misalnya Produk / Ubah produk), indikator koneksi **"Live"** (titik hijau berdenyut saat realtime terhubung, abu-abu saat terputus), dan **menu akun** (`Avatar` inisial dari email + `DropdownMenu` berisi email, peran "Admin", dan "Keluar"). Hapus label "Admin" yang berdiri sendiri dan tombol "Keluar" yang terpisah.
- Buat komponen `PageHeader` (judul, deskripsi singkat, slot aksi di kanan) dan pakai di semua halaman admin agar konsisten.
- Halaman `/login`: kartu di tengah layar, logo, judul, form rapi, tombol dengan loading, pesan error yang jelas.

## 6. Perbaikan per halaman

### 6.1 Katalog (`/`)

- Ganti hero raksasa dengan header ringkas (judul 1 baris + subjudul pendek + pencarian). Hapus teks "8 produk aktif" yang melayang dan subjudul yang berulang; ganti dengan "Menampilkan N produk" di dekat toolbar.
- **Toolbar** satu baris dan rapi: pencarian (ikon, tombol hapus teks) di kiri, **chip kategori** (scroll horizontal di mobile, state terpilih jelas), dan **Select pengurutan** (Terbaru, Harga terendah, Harga tertinggi, Nama A-Z) di kanan. Pengurutan dan filter dilakukan di sisi klien dari data yang sudah ada.
- **Kartu produk:** `rounded-xl`, border halus, hover `shadow-md` dan gambar sedikit zoom; gambar rasio persegi dengan `object-contain` di atas latar `muted`; kategori sebagai `Badge` kecil sentence case; nama maksimal 2 baris; deskripsi 2 baris (`line-clamp-2`); **harga tebal dan paling menonjol**.
- **Stok:** jangan tampilkan angka stok biasa. Tampilkan badge "Sisa N" (amber) hanya jika stok ≤ 5, dan overlay + badge "Habis" dengan tombol nonaktif jika stok 0.
- **Tombol tambah:** tombol "Tambah" ukuran sedang dengan ikon `ShoppingCart`/`Plus`. Setelah produk ada di keranjang, ganti menjadi **stepper kuantitas inline** (− 1 +) yang menghormati batas stok. Berikan toast sonner "Ditambahkan ke keranjang" dengan aksi "Lihat".
- Loading memakai `Skeleton` berbentuk kartu; kondisi kosong memakai `EmptyState` dengan tombol "Reset filter"; kondisi error memakai `ErrorState` dengan tombol "Coba lagi".
- Grid responsif: 2 kolom (mobile), 3 (tablet), 4 (desktop).

### 6.2 Keranjang (`/cart`)

- Layout dua kolom `lg:grid-cols-[1fr_380px]` di dalam container seragam.
- **Baris item sebagai kartu:** thumbnail 88 sampai 96 px rounded, nama (tautan), harga satuan sebagai teks sekunder, stepper kuantitas, tombol hapus berupa **ikon `Trash2` dengan tooltip dan `aria-label`**, dan **subtotal baris rata kanan, tebal, sejajar dengan nama**. Ganti "Stok diketahui: 26" dengan "Sisa 26" dan beri peringatan inline saat kuantitas mencapai stok.
- Hapus item memunculkan toast dengan aksi **"Urungkan"**.
- **Ringkasan** berupa kartu sticky (`lg:sticky lg:top-24`): subtotal, catatan "Total akhir diverifikasi saat checkout", total tebal, tombol "Lanjut ke checkout" (lebar penuh), tautan "Lanjut belanja".
- **Mobile:** bar ringkasan tetap di bawah (di atas bottom navigation) berisi total + tombol checkout.
- **Keranjang kosong:** ikon besar, judul, teks singkat, tombol "Mulai belanja".

### 6.3 Checkout (`/checkout`)

- Tambahkan **indikator langkah** (Keranjang → Data pemesan → Selesai) di atas form.
- Form dalam `Card`: gunakan `Input` shadcn berkotak dengan border jelas, label sentence case di atas input, **penanda wajib (\*)**, teks bantuan, pesan error inline per field, `inputMode="tel"` untuk telepon, placeholder konsisten di semua field (misalnya "Nama lengkap", "08xxxxxxxxxx").
- **Metode pembayaran** sebagai kartu `RadioGroup` dengan ikon (`Banknote` untuk COD, `Landmark` untuk transfer), judul, deskripsi, dan state terpilih yang jelas (ring primer + ikon centang).
- Kartu ringkasan sticky di kanan: thumbnail kecil tiap item, kuantitas, subtotal, total tebal. Mobile: ringkasan bisa dilipat (`Collapsible`/accordion) di atas tombol kirim.
- Tombol "Kirim pesanan" lebar penuh dengan spinner dan disabled saat proses; tambahkan catatan kepercayaan singkat (belanja tanpa akun, data hanya untuk pesanan ini).
- Halaman sukses `/order/[code]`: header sukses (ikon centang), **kode pesanan besar dengan tombol salin** (toast "Kode disalin"), pesan agar menyimpan kode, untuk transfer tampilkan **kartu info rekening dengan tombol salin nomor rekening dan total**, **timeline status** (Pesanan dibuat → Diproses → Selesai; varian khusus Dibatalkan), tabel item, serta tombol "Lacak pesanan lain" dan "Lanjut belanja".

### 6.4 Pesanan Saya (`/my-orders`)

- Kartu "Lacak pesanan" di atas: input + tombol dalam satu baris (stack di mobile), validasi format `QO-XXXXXX` dengan pesan error inline.
- Daftar pesanan sebagai **kartu**: baris atas berisi kode (font mono + tombol salin) di kiri dan **badge status** di kanan; di bawahnya tanggal (relatif, dengan tooltip waktu lengkap), jumlah item, dan **badge pembayaran terpisah** + metode; total tebal rata kanan; baris aksi: tombol "Lihat detail" dan tombol ghost "Hapus dari daftar" (ubah label dari "Hapus", sertakan `AlertDialog` konfirmasi yang menjelaskan bahwa pesanan tidak dibatalkan, hanya dihapus dari perangkat ini).
- Tambahkan filter cepat (Semua, Berjalan, Selesai) di sisi klien. Empty state dengan ajakan belanja. Skeleton saat memuat.

### 6.5 Sistem badge status (berlaku di seluruh aplikasi)

Buat satu komponen `StatusBadge` (di `components/shared/`) dengan pemetaan terpusat di `lib/constants.ts`:

- **Status pesanan:** Menunggu (amber), Diproses (biru), Selesai (hijau), Dibatalkan (merah/rose). Bentuk `rounded-full`, latar tint lembut + teks gelap, titik indikator kecil di kiri. **Bukan outline kotak.**
- **Status pembayaran:** Belum dibayar (netral/slate dengan ikon jam), Sudah dibayar (hijau dengan ikon centang). Dibuat berbeda bentuk atau ikon dari badge status pesanan agar keduanya langsung terbedakan.
- Metode pembayaran ("COD", "Transfer") berupa teks sekunder atau `Badge variant="outline"` kecil di dekat badge pembayaran, bukan teks mengambang.

### 6.6 Admin: Ringkasan (`/admin`)

- `PageHeader` dengan judul, deskripsi singkat, dan **rentang waktu** memakai `ToggleGroup`/`Tabs` shadcn (Hari ini, 7 hari, 30 hari), plus teks "Diperbarui HH:mm" dan indikator Live.
- **Kartu KPI** (grid 2 kolom di mobile, 5 kolom di desktop atau 3+2): ikon dalam lingkaran tint, label, angka besar `tabular-nums`, dan teks bantu singkat (misalnya "Dari pesanan yang sudah dibayar"). Angka Rp 0 yang berpotensi menyesatkan harus disertai penjelasan pada kartu itu.
- **Grafik** memakai komponen shadcn `Chart`: tinggi seragam (sekitar 280 px), tooltip berformat Rupiah, sumbu rapi, warna dari token tema. **Empty state grafik kompak** (tinggi sekitar 160 px, ikon + teks), bukan area kosong besar. Grafik produk terlaris dibuat bar horizontal dengan label yang dipotong (`truncate`, lebar label tetap) dan tooltip nama lengkap. Donut status dilengkapi legenda dan total di tengah.
- Skeleton saat memuat; tata letak grid: tren (lebar penuh), lalu terlaris dan komposisi berdampingan (satu kolom di mobile).

### 6.7 Admin: Transaksi

- Toolbar dalam satu `Card`: pencarian (kode atau nama), `Select` status, filter tanggal memakai **`Popover` + `Calendar` mode range** dengan preset cepat (Hari ini, 7 hari, 30 hari), dan tombol "Atur ulang". Teks bantuan dipindah ke placeholder atau tooltip, bukan teks melayang.
- Tabs status cepat di atas tabel (Semua, Menunggu, Diproses, Selesai, Dibatalkan).
- **Tabel:** header sticky, baris hover, **seluruh baris dapat diklik** ke detail. Kolom: Waktu (relatif + tooltip penuh), Pesanan (kode mono), Pelanggan (nama + telepon sekunder), Item (ringkas: "Charger GaN 33W" atau "+N lainnya", tooltip daftar lengkap), Total (rata kanan, `tabular-nums`), **Status** dan **Pembayaran** sebagai **dua kolom terpisah** dengan `StatusBadge`, Aksi (tombol ikon chevron atau `DropdownMenu` "Lihat detail"). Hapus tautan "DETAIL" kapital.
- **Realtime:** baris pesanan baru diberi highlight yang memudar dalam beberapa detik (jangan mengubah logika realtime, hanya presentasi).
- **Mobile (< md):** ganti tabel dengan daftar kartu berisi kode, status, pembayaran, pelanggan, total.
- Pagination shadcn dengan info "Menampilkan 1 sampai 5 dari 5 pesanan"; empty state dengan tombol reset filter.
- Halaman detail pesanan admin: `PageHeader` dengan breadcrumb, kartu ringkasan pelanggan, daftar item, **timeline**, serta kontrol ubah status pesanan dan status pembayaran memakai `Select` dengan `AlertDialog` konfirmasi untuk pembatalan.

### 6.8 Admin: Produk

- `PageHeader` dengan tombol utama "Tambah produk" (ikon `Plus`).
- Toolbar: pencarian dengan debounce 300 ms, filter kategori dan status, tombol "Atur ulang".
- **Tabel:** thumbnail 48 px rounded; nama dengan `Badge` kategori kecil di bawahnya; harga rata kanan; **kolom stok memakai indikator**: angka biasa, badge amber "Menipis" jika ≤ 5, badge merah "Habis" jika 0 (hapus teks duplikat "N tersedia"); **status memakai `Switch` shadcn yang benar** dengan `aria-label`, pembaruan optimistis, dan toast; **aksi berupa tombol ikon `Pencil` + `DropdownMenu` (⋯)** berisi Ubah, Nonaktifkan/Aktifkan, dan **Hapus (merah, dipisah garis) dengan `AlertDialog`** yang menjelaskan konsekuensi, termasuk saran menonaktifkan jika produk sudah pernah dipesan.
- **Mobile:** tampilkan sebagai daftar kartu.
- Form tambah/ubah (`/new`, `/[id]`): kartu terbagi bagian (Informasi dasar, Harga dan stok, Gambar, Status), grid 2 kolom di desktop; **`ImageUploader` berupa dropzone** (drag and drop + klik) dengan pratinjau, progress, tombol ganti dan hapus, petunjuk format dan ukuran maksimum; pesan error per field; bar aksi bawah yang sticky ("Batal", "Simpan") dengan loading; peringatan perubahan belum disimpan saat meninggalkan halaman.

## 7. Komponen bersama yang perlu dibuat atau dirapikan

Tempatkan di `src/components/shared/` (atau `src/features/*` bila spesifik fitur): `Logo`, `StoreNavbar`, `StoreBottomNav`, `MiniCartSheet`, `StoreFooter`, `AdminSidebar`, `AdminTopbar`, `UserMenu`, `LiveIndicator`, `PageHeader`, `StatusBadge`, `EmptyState`, `ErrorState`, `OrderTimeline`, `CopyButton`, `Stepper` (indikator langkah checkout), `QuantityStepper`, `PriceText` (format Rupiah konsisten), `ProductCard`, `ProductCardSkeleton`.

Seragamkan seluruh pemakaian `formatRupiah` dan format tanggal Indonesia (zona waktu `Asia/Jakarta`).

## 8. Microcopy

- Gunakan sentence case, singkat, dan konsisten. Contoh: "Stok diketahui" menjadi "Sisa", "Menunggu diproses" menjadi "Menunggu", "Hapus" (di Pesanan Saya) menjadi "Hapus dari daftar".
- Pesan error dan konfirmasi harus menjelaskan akibatnya dan langkah berikutnya, bukan sekadar "Gagal".
- Jangan mengubah data pengguna (misalnya kapitalisasi nama pelanggan) hanya demi tampilan.

## 9. Aksesibilitas dan responsivitas (wajib)

- Kontras teks minimal 4.5:1; teks tidak lebih kecil dari 12 px (body minimal 14 px).
- Semua tombol ikon punya `aria-label`; semua input punya label; fokus (`focus-visible`) terlihat jelas; urutan tab logis; dialog dan sheet mengembalikan fokus.
- Jangan mengandalkan warna saja untuk membedakan status (selalu sertakan teks atau ikon).
- Uji dan pastikan tanpa horizontal scroll pada lebar **360, 768, 1024, dan 1440 px**.
- Hormati `prefers-reduced-motion`.

## 10. Urutan kerja

1. **Audit:** baca `requirement.md`, jelajahi semua halaman dan komponen, catat file yang akan diubah.
2. **Fondasi:** tambahkan komponen shadcn yang kurang, atur token tema di `globals.css`, font, container seragam, dan komponen bersama (`StatusBadge`, `PageHeader`, `EmptyState`, `ErrorState`, `PriceText`, `CopyButton`).
3. **Storefront:** navbar, bottom nav, mini-cart, footer, lalu katalog, keranjang, checkout, halaman pesanan, dan Pesanan Saya.
4. **Admin:** sidebar, top bar, menu akun, login, ringkasan, transaksi dan detail, produk beserta form dan `ImageUploader`.
5. **QA:** lint, typecheck, build; telusuri alur lengkap (tambah produk ke keranjang → checkout → kode pesanan → Pesanan Saya → login admin → pesanan muncul realtime → ubah status → CRUD produk dengan upload gambar); cek tampilan di 4 lebar layar dan keyboard-only.

## 11. Definisi selesai

- [ ] Tidak ada teks kapital dengan letter-spacing lebar di antarmuka.
- [ ] Container dan logo sejajar konsisten di semua halaman storefront.
- [ ] Navbar sticky dengan status aktif yang benar (bug Keranjang aktif terus sudah hilang), mini-cart berfungsi, bottom nav muncul di mobile.
- [ ] Admin memakai sidebar + top bar dengan breadcrumb, indikator Live, dan menu akun.
- [ ] `StatusBadge` dipakai di semua tempat; status pesanan dan pembayaran terbedakan sekilas; badge tidak lagi outline oranye kotak.
- [ ] Kartu produk, keranjang, checkout, Pesanan Saya, KPI, tabel, dan form tampil modern sesuai bagian 6.
- [ ] Semua halaman punya state loading (skeleton), kosong, dan error yang layak.
- [ ] Tabel admin punya versi kartu di mobile; aksi destruktif memakai konfirmasi.
- [ ] Seluruh fitur lama tetap berfungsi; `npm run lint`, `npx tsc --noEmit`, dan `npm run build` lulus tanpa error.

## 12. Laporan akhir

Setelah selesai, tulis ringkasan singkat: daftar file yang dibuat dan diubah per fase, keputusan desain yang kamu ambil sendiri (jika ada), setiap penyimpangan dari `requirement.md` atau dari arahan prompt ini beserta alasannya, dependensi yang ditambahkan, dan hal yang sengaja tidak dikerjakan beserta alasannya.

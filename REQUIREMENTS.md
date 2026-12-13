# REQUIREMENT: QuickOrder (Mini E-Commerce & Realtime Dashboard)

Dokumen ini adalah panduan teknis lengkap untuk membangun aplikasi QuickOrder. Ikuti struktur folder, skema database, dan aturan di bawah ini. Jika ada yang ambigu, pilih solusi paling sederhana yang memenuhi kriteria penerimaan.

## 1. Ringkasan

Aplikasi web responsif berbahasa Indonesia dengan dua bagian:

1. **Storefront publik (guest checkout):** customer memilih beberapa produk, mengatur kuantitas, dan memesan tanpa login. Setelah memesan, customer mendapat **kode pesanan unik** yang otomatis tersimpan di `localStorage`, sehingga pesanan tampil di halaman "Pesanan Saya". Kode juga bisa dimasukkan manual untuk melacak pesanan.
2. **Dashboard admin (terproteksi login):** ringkasan statistik, grafik, dan tabel transaksi yang diperbarui **real-time**.

## 2. Tech Stack

| Kebutuhan             | Pilihan                                                                             |
| --------------------- | ----------------------------------------------------------------------------------- |
| Framework             | Next.js 15 **App Router** + TypeScript, memakai folder `src/`                       |
| UI                    | **shadcn/ui** + Tailwind CSS (versi mengikuti hasil `shadcn init`) + `lucide-react` |
| Backend               | Supabase (PostgreSQL, Auth, Realtime, RPC)                                          |
| Data fetching & cache | **TanStack Query v5** (`@tanstack/react-query`), dipakai di Client Components       |
| Supabase client       | `@supabase/supabase-js` + `@supabase/ssr`                                           |
| Form & validasi       | shadcn `form` + `react-hook-form` + `zod` + `@hookform/resolvers`                   |
| Grafik                | `recharts` lewat komponen shadcn `chart`                                            |
| Notifikasi            | `sonner` (komponen shadcn)                                                          |
| Penyimpanan gambar    | **Cloudinary** (upload ter-signed lewat Route Handler)                              |
| Deploy                | Vercel                                                                              |

Setup awal:

```bash
npx create-next-app@latest quickorder --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
cd quickorder
npx shadcn@latest init
npx shadcn@latest add button input textarea label select switch radio-group badge card table tabs dialog alert-dialog dropdown-menu skeleton separator pagination form sonner chart
npm i @supabase/supabase-js @supabase/ssr @tanstack/react-query recharts cloudinary lucide-react react-hook-form zod @hookform/resolvers
npm i -D @tanstack/react-query-devtools
npx skills add supabase/agent-skills
```

Aturan shadcn:

- Komponen dasar hidup di `src/components/ui/` dan dibuat oleh CLI; jangan menulis ulang dari nol dan hindari mengubah logikanya. Kustomisasi dilakukan lewat `className` atau pembungkus di `components/shared/`.
- Helper `cn()` berada di `src/lib/utils.ts`.
- Tema (warna, radius) diatur lewat CSS variable di `src/app/globals.css`.
- Pastikan alias di `components.json`: `components` ke `@/components`, `ui` ke `@/components/ui`, `utils` ke `@/lib/utils`, `hooks` ke `@/hooks`, `lib` ke `@/lib`.

## 3. Environment Variables

Buat `.env.local` (dan isi juga di Vercel). Sertakan `.env.example` tanpa nilai rahasia.

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_BANK_NAME=BCA
NEXT_PUBLIC_BANK_ACCOUNT=1234567890
NEXT_PUBLIC_BANK_HOLDER=Nama Pemilik Toko
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=
NEXT_PUBLIC_CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Jangan pernah memakai atau mengekspos `service_role` key Supabase maupun `CLOUDINARY_API_SECRET` di sisi klien (keduanya tanpa awalan `NEXT_PUBLIC_`; `CLOUDINARY_API_SECRET` hanya dibaca di Route Handler).

## 4. Struktur Folder

```
quickorder/
├── public/                   # Aset statis
│   └── images/               # Logo, placeholder produk
├── src/
│   ├── app/                  # Routing, layout, dan halaman (App Router)
│   │   ├── (auth)/           # Route group (tidak masuk ke URL)
│   │   │   └── login/        # Login admin -> /login
│   │   │       └── page.tsx
│   │   ├── admin/            # Area admin (terproteksi)
│   │   │   ├── layout.tsx    # Cek sesi + admin_users di server, shell AdminLayout
│   │   │   ├── page.tsx      # Dashboard real-time
│   │   │   ├── orders/
│   │   │   │   └── [id]/     # Detail pesanan + ubah status
│   │   │   └── products/
│   │   │       ├── page.tsx  # Daftar produk
│   │   │       ├── new/      # Tambah produk
│   │   │       └── [id]/     # Ubah produk
│   │   ├── cart/             # Keranjang
│   │   ├── checkout/         # Checkout + pilih pembayaran
│   │   ├── my-orders/        # Pesanan Saya (localStorage) + lacak kode manual
│   │   ├── order/
│   │   │   └── [code]/       # Detail & status pesanan guest
│   │   ├── api/              # Route Handlers
│   │   │   ├── health/
│   │   │   │   └── route.ts
│   │   │   └── cloudinary/
│   │   │       ├── sign/
│   │   │       │   └── route.ts    # Signature upload (khusus admin)
│   │   │       └── delete/
│   │   │           └── route.ts    # Hapus gambar (khusus admin)
│   │   ├── _components/      # Internal app/ (diabaikan routing), mis. Providers
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx          # Katalog produk (/)
│   ├── components/           # Komponen lintas halaman
│   │   ├── ui/               # shadcn/ui (digenerate CLI)
│   │   └── shared/           # Navbar, Footer, AdminSidebar, EmptyState, ErrorState, StatusBadge
│   ├── features/             # Modul per fitur
│   │   ├── products/         # Komponen produk (card, grid, form, tabel, ImageUploader)
│   │   ├── cart/             # Komponen keranjang + CartContext
│   │   ├── orders/           # Komponen pesanan + MyOrdersContext
│   │   └── dashboard/        # Kartu ringkasan, grafik, tabel transaksi
│   ├── hooks/                # Custom hooks (TanStack Query + realtime)
│   ├── lib/                  # Helper dan utilitas
│   │   ├── supabase/         # Client browser, client server, helper admin
│   │   └── ...               # utils (cn), queryClient, queryKeys, format, validators, constants, cloudinary
│   ├── middleware.ts         # Refresh sesi Supabase + redirect /admin/* ke /login jika belum login
│   └── types/                # Tipe TypeScript bersama
├── components.json           # Konfigurasi shadcn/ui
├── next.config.ts
├── package.json
└── tsconfig.json
```

Catatan:

- Struktur di atas sudah final; isi file di tiap folder mengikuti kebutuhan fitur pada bagian 6 sampai 9.
- Folder `features/*` hanya berisi komponen dan context milik fitur itu. Hook data fetching dan realtime tetap berada di `src/hooks/`, helper umum di `src/lib/`.
- Halaman di `app/` adalah Server Component secara default. File yang memakai hook, TanStack Query, context, atau `localStorage` wajib diberi `'use client'` di baris pertama.

## 5. Database Supabase

Jalankan SQL di bawah pada SQL Editor Supabase (urut dari atas ke bawah).

### 5.1 Tabel

```sql
create extension if not exists pgcrypto;

create table products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  price numeric(12,2) not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  category text,
  image_url text,
  image_public_id text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  order_code text unique not null,
  customer_name text not null,
  customer_phone text not null,
  customer_address text,
  note text,
  payment_method text not null default 'cod' check (payment_method in ('cod','transfer')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','paid')),
  status text not null default 'pending' check (status in ('pending','processing','completed','cancelled')),
  total_amount numeric(12,2) not null default 0,
  created_at timestamptz not null default now()
);

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid not null references products(id),
  product_name text not null,
  unit_price numeric(12,2) not null,
  quantity integer not null check (quantity >= 1),
  subtotal numeric(12,2) not null
);

create table admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index on orders (created_at desc);
create index on orders (status);
create index on order_items (order_id);
```

### 5.2 Fungsi pembantu & RLS

```sql
create or replace function is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from admin_users where user_id = auth.uid());
$$;

alter table products enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table admin_users enable row level security;

create policy products_public_read on products for select using (is_active or is_admin());
create policy products_admin_write on products for all using (is_admin()) with check (is_admin());
create policy orders_admin_all on orders for all using (is_admin()) with check (is_admin());
create policy order_items_admin_read on order_items for select using (is_admin());
create policy admin_users_self_read on admin_users for select using (user_id = auth.uid());
```

Customer anonim **tidak** punya akses langsung ke `orders` dan `order_items`. Mereka hanya lewat RPC di bawah.

### 5.3 Kode pesanan & pembuatan pesanan (atomik)

```sql
create or replace function generate_order_code() returns text
language plpgsql set search_path = public, extensions as $$
declare
  chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text;
  i int;
begin
  loop
    code := 'QO-';
    for i in 1..6 loop
      code := code || substr(chars, 1 + (get_byte(gen_random_bytes(1), 0) % 32), 1);
    end loop;
    exit when not exists (select 1 from orders where order_code = code);
  end loop;
  return code;
end $$;

create or replace function create_order(
  p_customer_name text,
  p_customer_phone text,
  p_customer_address text,
  p_note text,
  p_payment_method text,
  p_items jsonb
) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_order_id uuid;
  v_code text;
  v_total numeric(12,2) := 0;
  v_item jsonb;
  v_qty int;
  v_product products%rowtype;
begin
  if coalesce(trim(p_customer_name), '') = '' or coalesce(trim(p_customer_phone), '') = '' then
    raise exception 'Nama dan nomor telepon wajib diisi';
  end if;
  if p_payment_method not in ('cod', 'transfer') then
    raise exception 'Metode pembayaran tidak valid';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Keranjang kosong';
  end if;

  v_code := generate_order_code();

  insert into orders (order_code, customer_name, customer_phone, customer_address, note, payment_method)
  values (v_code, trim(p_customer_name), trim(p_customer_phone), nullif(trim(p_customer_address), ''), nullif(trim(p_note), ''), p_payment_method)
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::int;
    if v_qty is null or v_qty < 1 then
      raise exception 'Kuantitas tidak valid';
    end if;

    select * into v_product from products
    where id = (v_item->>'product_id')::uuid and is_active
    for update;

    if not found then
      raise exception 'Produk tidak tersedia';
    end if;
    if v_product.stock < v_qty then
      raise exception 'Stok % tidak mencukupi', v_product.name;
    end if;

    update products set stock = stock - v_qty where id = v_product.id;

    insert into order_items (order_id, product_id, product_name, unit_price, quantity, subtotal)
    values (v_order_id, v_product.id, v_product.name, v_product.price, v_qty, v_product.price * v_qty);

    v_total := v_total + v_product.price * v_qty;
  end loop;

  update orders set total_amount = v_total where id = v_order_id;
  return v_code;
end $$;

grant execute on function create_order(text, text, text, text, text, jsonb) to anon, authenticated;
```

Aturan: harga dan total **selalu** dihitung di server dari tabel `products`; abaikan harga apa pun dari klien. Klien menggabungkan produk yang sama sebelum mengirim `p_items`.

### 5.4 Pencarian pesanan guest (lewat kode)

```sql
create or replace function get_order_by_code(p_code text) returns jsonb
language sql security definer stable set search_path = public as $$
  select jsonb_build_object(
    'order_code', o.order_code,
    'customer_name', o.customer_name,
    'status', o.status,
    'payment_method', o.payment_method,
    'payment_status', o.payment_status,
    'total_amount', o.total_amount,
    'created_at', o.created_at,
    'items', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'product_name', oi.product_name,
        'unit_price', oi.unit_price,
        'quantity', oi.quantity,
        'subtotal', oi.subtotal)), '[]'::jsonb)
      from order_items oi where oi.order_id = o.id)
  )
  from orders o where o.order_code = upper(trim(p_code));
$$;

create or replace function get_orders_by_codes(p_codes text[]) returns jsonb
language sql security definer stable set search_path = public as $$
  select coalesce(jsonb_agg(t.j order by t.created_at desc), '[]'::jsonb)
  from (
    select o.created_at,
      jsonb_build_object(
        'order_code', o.order_code,
        'status', o.status,
        'payment_method', o.payment_method,
        'payment_status', o.payment_status,
        'total_amount', o.total_amount,
        'created_at', o.created_at,
        'item_count', (select coalesce(sum(quantity), 0) from order_items oi where oi.order_id = o.id)
      ) as j
    from orders o
    where o.order_code = any (p_codes)
    limit 50
  ) t;
$$;

grant execute on function get_order_by_code(text) to anon, authenticated;
grant execute on function get_orders_by_codes(text[]) to anon, authenticated;
```

Data yang dikembalikan ke guest tidak boleh memuat `id`, telepon, atau alamat.

### 5.5 Kembalikan stok saat pesanan dibatalkan

```sql
create or replace function restock_on_cancel() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    update products p set stock = p.stock + oi.quantity
    from order_items oi
    where oi.order_id = new.id and oi.product_id = p.id;
  end if;
  return new;
end $$;

create trigger trg_restock_on_cancel
after update of status on orders
for each row execute function restock_on_cancel();
```

### 5.6 Fungsi agregasi dashboard (khusus admin)

Definisi pendapatan: total pesanan dengan `payment_status = 'paid'` dan `status <> 'cancelled'`.

```sql
create or replace function dashboard_summary(p_from timestamptz, p_to timestamptz) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Forbidden'; end if;
  return (
    select jsonb_build_object(
      'total_revenue', coalesce(sum(o.total_amount) filter (where o.payment_status = 'paid' and o.status <> 'cancelled'), 0),
      'total_orders', count(*) filter (where o.status <> 'cancelled'),
      'avg_order_value', coalesce(avg(o.total_amount) filter (where o.status <> 'cancelled'), 0),
      'pending_orders', count(*) filter (where o.status = 'pending'),
      'items_sold', coalesce((
        select sum(oi.quantity) from order_items oi
        join orders o2 on o2.id = oi.order_id
        where o2.status <> 'cancelled' and o2.created_at between p_from and p_to), 0),
      'status_breakdown', jsonb_build_object(
        'pending', count(*) filter (where o.status = 'pending'),
        'processing', count(*) filter (where o.status = 'processing'),
        'completed', count(*) filter (where o.status = 'completed'),
        'cancelled', count(*) filter (where o.status = 'cancelled'))
    )
    from orders o where o.created_at between p_from and p_to
  );
end $$;

create or replace function sales_by_day(p_from timestamptz, p_to timestamptz)
returns table(day date, revenue numeric, order_count bigint)
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Forbidden'; end if;
  return query
    select (o.created_at at time zone 'Asia/Jakarta')::date,
           coalesce(sum(o.total_amount) filter (where o.payment_status = 'paid'), 0),
           count(*)
    from orders o
    where o.status <> 'cancelled' and o.created_at between p_from and p_to
    group by 1 order by 1;
end $$;

create or replace function top_products(p_from timestamptz, p_to timestamptz, p_limit int default 5)
returns table(product_name text, total_qty bigint, total_sales numeric)
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Forbidden'; end if;
  return query
    select oi.product_name, sum(oi.quantity)::bigint, sum(oi.subtotal)
    from order_items oi join orders o on o.id = oi.order_id
    where o.status <> 'cancelled' and o.created_at between p_from and p_to
    group by oi.product_name order by 2 desc limit p_limit;
end $$;

revoke execute on function dashboard_summary(timestamptz, timestamptz) from public, anon;
revoke execute on function sales_by_day(timestamptz, timestamptz) from public, anon;
revoke execute on function top_products(timestamptz, timestamptz, int) from public, anon;
grant execute on function dashboard_summary(timestamptz, timestamptz) to authenticated;
grant execute on function sales_by_day(timestamptz, timestamptz) to authenticated;
grant execute on function top_products(timestamptz, timestamptz, int) to authenticated;
```

### 5.7 Realtime & seed

```sql
alter publication supabase_realtime add table orders;

insert into products (name, description, price, stock, category, image_url) values
('Kabel USB-C ke USB-C 1 m', 'Kabel braided, mendukung pengisian cepat hingga 60W', 45000, 80, 'Power', 'https://res.cloudinary.com/ddmtvnh6o/image/upload/v1797068349/my-app-folder/mflbpanuai08cqdh0xbp.webp'),
('Charger GaN 33W', 'Charger kecil 2 port (USB-C dan USB-A), pengisian cepat', 149000, 35, 'Power', 'https://res.cloudinary.com/ddmtvnh6o/image/upload/v1797068395/my-app-folder/swnjwvahresy3u6jxtnh.webp'),
('Powerbank 10.000 mAh', 'Powerbank slim dengan output USB-C PD 20W', 189000, 25, 'Power', 'https://res.cloudinary.com/ddmtvnh6o/image/upload/v1797068434/my-app-folder/r53xx10doew0kblfs65s.webp'),
('Earbuds Bluetooth TWS', 'Earbuds nirkabel dengan casing charging, baterai hingga 24 jam', 175000, 30, 'Audio', 'https://res.cloudinary.com/ddmtvnh6o/image/upload/v1797068473/my-app-folder/mkiqcmlwnsf4d5vwdmqt.webp'),
('Headphone Bluetooth', 'Headphone over-ear, bass kuat, bisa dilipat', 259000, 12, 'Audio', 'https://res.cloudinary.com/ddmtvnh6o/image/upload/v1797068506/my-app-folder/yofvqinxvlp7axalvx6v.webp'),
('Mouse Wireless 2.4G', 'Mouse nirkabel senyap dengan receiver USB', 79000, 40, 'Aksesoris', 'https://res.cloudinary.com/ddmtvnh6o/image/upload/v1797068551/my-app-folder/i5kzh56rotiiwggbdjf9.webp'),
('Stand Laptop Aluminium', 'Stand laptop lipat, tinggi bisa diatur', 119000, 4, 'Aksesoris', 'https://res.cloudinary.com/ddmtvnh6o/image/upload/v1797068587/my-app-folder/lgtjbn7ipetpnr34nibw.webp'),
('Webcam Full HD 1080p', 'Webcam dengan mikrofon bawaan untuk meeting online', 229000, 0, 'Aksesoris', 'https://res.cloudinary.com/ddmtvnh6o/image/upload/v1797068587/my-app-folder/lgtjbn7ipetpnr34nibw.webp');
```

Karena RLS aktif, event Realtime pada `orders` hanya diterima oleh admin (yang lolos policy select). Guest tidak berlangganan Realtime.

Buat akun admin lewat Supabase Auth, lalu daftarkan: `insert into admin_users (user_id) values ('<uuid-user-admin>');`

## 6. Fitur & Halaman

### 6.1 Storefront

| Rute            | Fitur                                                                                                                                                            |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`             | Daftar produk aktif (gambar, nama, harga, stok), pencarian dan filter kategori, tombol tambah ke keranjang, ringkasan pesanan untuk mengubah kuantitas, menghapus item, melihat subtotal, dan lanjut ke checkout |
| `/cart`         | Redirect ke ringkasan pesanan di katalog                                                                                                                           |
| `/checkout`     | Form: nama (wajib), telepon (wajib), alamat (opsional), catatan (opsional), pilihan pembayaran, bukti transfer JPG/PNG maksimal 5 MB untuk metode transfer, ringkasan pesanan, modal konfirmasi transaksi sebelum pengiriman, tombol "Kirim Pesanan" (disabled saat proses) |
| `/order/[code]` | Detail pesanan: kode, status, status pembayaran, item, total; jika transfer, tampilkan info rekening dan total; refetch otomatis tiap 15 detik                   |
| `/my-orders`    | Daftar pesanan dari localStorage beserta status terbaru, input kode manual untuk melacak, tombol hapus dari daftar                                               |

Aturan checkout:

- Kuantitas minimal 1 dan tidak melebihi stok yang diketahui; validasi final tetap di server.
- Pesan error dari RPC (misalnya stok tidak cukup) ditampilkan lewat toast.
- Setelah sukses: simpan kode ke `MyOrdersContext`, kosongkan keranjang, arahkan ke `/order/[code]`.
- Halaman `/order/[code]` untuk kode yang tidak ditemukan menampilkan pesan "Pesanan tidak ditemukan".

### 6.2 Metode pembayaran

- **COD (bayar di tempat):** tidak ada instruksi tambahan.
- **Transfer bank manual:** tampilkan nama bank, nomor rekening, atas nama (dari env), dan total yang harus dibayar di halaman pesanan.
- `payment_status` awal selalu `unpaid`. Hanya admin yang dapat mengubahnya menjadi `paid`.
- Tidak ada integrasi payment gateway.

### 6.3 Dashboard Admin

| Rute                 | Fitur                                                                                                        |
| -------------------- | ------------------------------------------------------------------------------------------------------------ |
| `/login`             | Login admin dengan email dan password via Supabase Auth; jika sudah login sebagai admin, arahkan ke `/admin` |
| `/admin`             | Kartu ringkasan, grafik, dan tabel transaksi real-time                                                       |
| `/admin/orders/[id]` | Detail pesanan, ubah status pesanan dan status pembayaran                                                    |
| `/admin/products`    | Daftar produk dan pengelolaan lengkap (lihat bagian 6.4)                                                     |

Komponen dashboard:

- **Kartu ringkasan:** total pendapatan, jumlah pesanan, rata-rata nilai pesanan, pesanan pending, item terjual.
- **Grafik (Recharts):** garis tren pendapatan per hari, bar produk terlaris, donut komposisi status pesanan.
- **Tabel transaksi:** kode, waktu, customer, jumlah item, total, metode dan status pembayaran, status pesanan; filter rentang tanggal, status, pencarian kode atau nama; pagination.
- **Real-time:** pesanan baru atau perubahan status memperbarui kartu, grafik, dan tabel tanpa refresh, ditambah toast "Pesanan baru: QO-XXXXXX" dan penanda baris baru.
- **Filter rentang waktu:** hari ini, 7 hari, 30 hari (default 7 hari).

Proteksi rute admin (App Router), dua lapis:

1. `src/middleware.ts` menyegarkan sesi Supabase dan mengarahkan `/admin/*` ke `/login` jika belum ada sesi.
2. `src/app/admin/layout.tsx` (Server Component) memanggil `requireAdmin()` dari `lib/supabase/server.ts`. Jika user tidak terdaftar di `admin_users`, redirect ke `/login`.

### 6.4 Manajemen Produk (CRUD)

| Rute                   | Fitur                                                                                                                                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/admin/products`      | Tabel produk (gambar, nama, kategori, harga, stok, status aktif), pencarian nama, filter kategori dan status, pagination, tombol "Tambah Produk", aksi per baris: ubah, aktif/nonaktif (toggle), hapus |
| `/admin/products/new`  | Form tambah produk                                                                                                                                                                                     |
| `/admin/products/[id]` | Form ubah produk (data terisi otomatis)                                                                                                                                                                |

Field form produk:

| Field        | Aturan                                                                                   |
| ------------ | ---------------------------------------------------------------------------------------- |
| Nama         | Wajib, minimal 2 karakter                                                                |
| Deskripsi    | Opsional, maksimal 500 karakter                                                          |
| Harga        | Wajib, angka ≥ 0                                                                         |
| Stok         | Wajib, bilangan bulat ≥ 0                                                                |
| Kategori     | Opsional (teks bebas atau pilihan dari kategori yang sudah ada)                          |
| Gambar       | Opsional, upload ke Cloudinary (lihat 6.5), tampilkan preview, bisa diganti atau dihapus |
| Status aktif | Toggle; produk nonaktif tidak tampil di storefront                                       |

Aturan:

- **Create/Update:** setelah berhasil, tampilkan toast, kembali ke daftar, dan invalidasi query `['products']` serta `['admin', 'products']`.
- **Hapus:** tampilkan modal konfirmasi. Produk yang sudah pernah dipesan tidak bisa dihapus permanen karena dirujuk `order_items` (error kode `23503`); tampilkan pesan "Produk sudah pernah dipesan, nonaktifkan saja" dan tawarkan tombol Nonaktifkan. Produk yang belum pernah dipesan dihapus permanen beserta gambarnya di Cloudinary.
- **Nonaktifkan:** mengubah `is_active` menjadi `false`; riwayat pesanan tetap utuh.
- Badge "Stok menipis" jika stok ≤ 5 dan "Habis" jika stok = 0.
- Akses data memakai RLS: hanya admin yang boleh menulis ke tabel `products`.

### 6.5 Penyimpanan Gambar (Cloudinary)

Alur upload (signed upload, tanpa mengekspos secret):

1. Admin memilih file pada `ImageUploader`. Validasi di klien: format JPG, PNG, atau WebP, ukuran maksimal 2 MB.
2. Klien memanggil `POST /api/cloudinary/sign`. Route Handler memeriksa sesi admin (`isAdmin()` dari `lib/supabase/server.ts`), lalu mengembalikan `timestamp`, `folder`, `signature`, `apiKey`, dan `cloudName`.
3. Klien mengunggah file langsung ke `https://api.cloudinary.com/v1_1/<cloudName>/image/upload` memakai `FormData` (`file`, `api_key`, `timestamp`, `signature`, `folder`).
4. Respons Cloudinary (`secure_url` dan `public_id`) disimpan di state form sebagai `image_url` dan `image_public_id`. Data baru masuk ke database saat form disimpan.
5. Saat gambar diganti, dihapus, atau produk dihapus, setelah operasi database berhasil, klien memanggil `POST /api/cloudinary/delete` dengan `public_id` lama. Jika penghapusan di Cloudinary gagal, operasi utama tetap dianggap berhasil (cukup catat error di konsol).

Ketentuan:

- Folder Cloudinary: `quickorder/products`.
- `lib/cloudinary.ts` menyediakan `cldUrl(url, { w, h })` yang menyisipkan transformasi `f_auto,q_auto,c_fill,w_<w>,h_<h>` setelah segmen `/upload/` agar gambar ringan dan responsif. Jika URL bukan dari Cloudinary (misalnya placeholder lokal), kembalikan URL apa adanya.
- Jika memakai `next/image`, tambahkan `res.cloudinary.com` pada `images.remotePatterns` di `next.config.ts`.
- Tampilkan loading saat upload dan pesan error yang jelas jika gagal (ukuran, format, atau jaringan).

Contoh `src/app/api/cloudinary/sign/route.ts`:

```ts
import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { isAdmin } from "@/lib/supabase/server";

export async function POST() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const timestamp = Math.round(Date.now() / 1000);
  const folder = "quickorder/products";
  const signature = cloudinary.utils.api_sign_request(
    { timestamp, folder },
    process.env.CLOUDINARY_API_SECRET!,
  );

  return NextResponse.json({
    timestamp,
    folder,
    signature,
    apiKey: process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY,
    cloudName: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  });
}
```

`src/app/api/cloudinary/delete/route.ts` bekerja serupa: periksa admin, baca `public_id` dari body JSON, tolak jika tidak diawali `quickorder/products/`, panggil `cloudinary.config({ cloud_name, api_key, api_secret })`, lalu `cloudinary.uploader.destroy(public_id)`.

## 7. TanStack Query

### 7.1 Setup

`src/lib/queryClient.ts`:

```ts
import { QueryClient } from "@tanstack/react-query";

export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
    },
  });
```

`src/app/_components/providers.tsx`:

```tsx
"use client";

import { useState } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { Toaster } from "@/components/ui/sonner";
import { createQueryClient } from "@/lib/queryClient";
import { CartProvider } from "@/features/cart/CartContext";
import { MyOrdersProvider } from "@/features/orders/MyOrdersContext";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(createQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <CartProvider>
        <MyOrdersProvider>
          {children}
          <Toaster richColors />
        </MyOrdersProvider>
      </CartProvider>
      {process.env.NODE_ENV === "development" && <ReactQueryDevtools />}
    </QueryClientProvider>
  );
}
```

`src/app/layout.tsx` membungkus `{children}` dengan `<Providers>`. TanStack Query hanya dipakai di Client Components; halaman server cukup merender kerangka halaman dan komponen client.

### 7.2 Query keys (`src/lib/queryKeys.ts`)

```ts
export const qk = {
  products: (filters?: object) => ["products", filters ?? {}] as const,
  adminProducts: (filters?: object) =>
    ["admin", "products", filters ?? {}] as const,
  adminProduct: (id: string) => ["admin", "product", id] as const,
  order: (code: string) => ["order", code] as const,
  myOrders: (codes: string[]) => ["my-orders", [...codes].sort()] as const,
  adminOrders: (filters?: object) =>
    ["admin", "orders", filters ?? {}] as const,
  adminOrder: (id: string) => ["admin", "order", id] as const,
  dashboard: (range: { from: string; to: string }) =>
    ["admin", "dashboard", range] as const,
};
```

### 7.3 Daftar hook (`src/hooks/`)

| Hook                                                  | Jenis                                                         | Sumber data                                                                                                                                                |
| ----------------------------------------------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useProducts`                                         | `useQuery`                                                    | `from('products').select().eq('is_active', true)`                                                                                                          |
| `useCreateOrder`                                      | `useMutation`                                                 | `rpc('create_order', {...})`, `onSuccess`: simpan kode, invalidasi `products`                                                                              |
| `useOrderByCode`                                      | `useQuery`                                                    | `rpc('get_order_by_code')`, `refetchInterval: 15_000`                                                                                                      |
| `useMyOrders`                                         | `useQuery`                                                    | `rpc('get_orders_by_codes', { p_codes })`, aktif jika ada kode, `refetchInterval: 15_000`                                                                  |
| `useAdminOrders`                                      | `useQuery`                                                    | `from('orders').select('*, order_items(*)')` dengan filter dan pagination                                                                                  |
| `useUpdateOrder`                                      | `useMutation`                                                 | `from('orders').update(...)`, invalidasi `['admin']`                                                                                                       |
| `useDashboard`                                        | `useQueries`                                                  | `rpc('dashboard_summary')`, `rpc('sales_by_day')`, `rpc('top_products')`                                                                                   |
| `useAdminProducts`                                    | `useQuery` (list dengan filter dan pagination, detail per id) | `from('products').select()`                                                                                                                                |
| `useProductMutations` (di file `useAdminProducts.ts`) | `useMutation` create, update, toggle aktif, delete            | `insert`, `update`, `delete` pada `products`; invalidasi `['products']` dan `['admin']`; setelah ganti gambar atau hapus, panggil `/api/cloudinary/delete` |
| `useUploadImage`                                      | `useMutation`                                                 | `/api/cloudinary/sign`, lalu upload ke Cloudinary; mengembalikan `{ url, publicId }`                                                                       |
| `useOrdersRealtime`                                   | efek langganan                                                | channel `orders` (lihat 7.4)                                                                                                                               |

Client Supabase di browser dibuat lewat `createClient()` dari `src/lib/supabase/client.ts` (`createBrowserClient` dari `@supabase/ssr`).

### 7.4 Realtime memicu invalidasi cache

`src/hooks/useOrdersRealtime.ts`:

```ts
"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";

export function useOrdersRealtime() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("orders-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        (payload) => {
          queryClient.invalidateQueries({ queryKey: ["admin"] });
          if (payload.eventType === "INSERT") {
            toast.success(
              `Pesanan baru: ${(payload.new as { order_code: string }).order_code}`,
            );
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);
}
```

Panggil hook ini sekali di komponen client AdminLayout (shell admin). Tampilkan indikator koneksi (terhubung atau terputus) dari status `subscribe`.

## 8. State Lokal (Context)

Kedua context adalah Client Component (`'use client'`) dan dipasang lewat `Providers` (lihat 7.1).

### CartContext (`src/features/cart/CartContext.tsx`)

- State: `items: { productId, name, price, imageUrl, quantity, stock }[]`.
- Aksi: `addItem`, `setQuantity`, `removeItem`, `clear`; turunan: `totalItems`, `totalPrice`.
- Simpan ke `localStorage` key `quickorder:cart`. Baca di `useEffect` setelah mount agar tidak terjadi hydration mismatch.

### MyOrdersContext (`src/features/orders/MyOrdersContext.tsx`)

- State: `orders: { code: string; createdAt: string }[]` (maksimal 50, terbaru di depan).
- Aksi: `addOrder(code)`, `removeOrder(code)`; abaikan duplikat.
- Simpan ke `localStorage` key `quickorder:my-orders`, dengan pola hydrate yang sama seperti keranjang.
- Seluruh akses `localStorage` dibungkus `try/catch` dan hanya dijalankan di browser.

## 9. Validasi (`src/lib/validators.ts`)

```ts
import { z } from "zod";

export const checkoutSchema = z.object({
  customer_name: z.string().trim().min(2, "Nama minimal 2 karakter"),
  customer_phone: z
    .string()
    .trim()
    .regex(/^(\+62|62|0)8[0-9]{8,12}$/, "Nomor telepon tidak valid"),
  customer_address: z.string().trim().optional(),
  note: z.string().trim().max(300).optional(),
  payment_method: z.enum(["cod", "transfer"]),
});

export const productSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter"),
  description: z.string().trim().max(500).optional(),
  price: z.coerce.number().min(0, "Harga tidak boleh negatif"),
  stock: z.coerce
    .number()
    .int("Stok harus bilangan bulat")
    .min(0, "Stok tidak boleh negatif"),
  category: z.string().trim().optional(),
  image_url: z.string().url().nullable().optional(),
  image_public_id: z.string().nullable().optional(),
  is_active: z.boolean(),
});

export const trackCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^QO-[A-Z0-9]{6}$/, "Format kode: QO-XXXXXX"),
});
```

Skema ini dipakai bersama komponen `Form` shadcn lewat `zodResolver` dari `@hookform/resolvers/zod`.

## 10. UI & UX (shadcn/ui)

Pemetaan komponen shadcn:

| Kebutuhan                              | Komponen shadcn                                        |
| -------------------------------------- | ------------------------------------------------------ |
| Kartu produk                           | `Card`, `Badge`, `Button`                              |
| Kuantitas dan input form               | `Input`, `Label`, `Textarea`, `Form`                   |
| Pilihan pembayaran                     | `RadioGroup`                                           |
| Toggle aktif produk                    | `Switch`                                               |
| Filter status, kategori, rentang waktu | `Select`                                               |
| Tabel transaksi dan produk             | `Table`, `Pagination`, `DropdownMenu` (aksi per baris) |
| Konfirmasi hapus                       | `AlertDialog`                                          |
| Notifikasi                             | `sonner` (`toast`)                                     |
| Loading                                | `Skeleton`                                             |
| Grafik dashboard                       | `Chart` (membungkus Recharts)                          |
| Tab atau pemisah bagian                | `Tabs`, `Separator`                                    |

Aturan tampilan:

- Mobile-first, lebar minimum 360 px; navbar sederhana dengan menu Produk, Keranjang, Pesanan Saya.
- Semua data fetching memiliki tiga keadaan: loading (`Skeleton`), error (dengan tombol coba lagi), dan kosong (`EmptyState`).
- Format uang `Rp 18.000` dan tanggal lokal Indonesia (`lib/format.ts`, zona waktu `Asia/Jakarta`).
- Badge status berwarna: pending (kuning), diproses (biru), selesai (hijau), dibatalkan (merah); pembayaran: belum dibayar (abu-abu), sudah dibayar (hijau). Dibungkus dalam satu komponen `StatusBadge` di `components/shared/`.
- Tombol submit di-disable saat mutation berjalan untuk mencegah pesanan ganda.
- Gambar produk ditampilkan lewat `cldUrl()` (transformasi Cloudinary) dan memakai fallback placeholder dari `public/images` jika URL kosong atau gagal dimuat.
- Teks antarmuka berbahasa Indonesia.

## 11. Aturan Kode

- TypeScript strict; hindari `any`. Tipe domain berada di `src/types/`.
- Alias impor `@/*` mengarah ke `src/*` (`tsconfig.json`).
- Komponen berupa fungsi dengan satu tanggung jawab; logika akses data hanya di `src/hooks/`, bukan di komponen atau halaman.
- Gunakan `'use client'` hanya pada file yang membutuhkannya (hook, context, `localStorage`, event handler); biarkan halaman dan layout sebagai Server Component bila memungkinkan.
- Tidak ada akses `localStorage` langsung di komponen; gunakan context.
- Jangan mengubah isi `src/components/ui/` secara berlebihan; kustomisasi lewat `className` atau komponen pembungkus.
- Jangan commit `.env.local`.

## 12. Kriteria Penerimaan

1. Customer dapat memesan tanpa login dengan minimal dua produk berbeda dalam satu transaksi, dan total di server sama dengan total di layar.
2. Pesanan dengan kuantitas melebihi stok ditolak dengan pesan yang jelas, dan stok tidak pernah negatif.
3. Setelah memesan, customer mendapat kode unik (`QO-XXXXXX`), kode tersimpan di `localStorage`, dan pesanan tampil di `/my-orders` bahkan setelah refresh.
4. Memasukkan kode yang benar menampilkan status dan detail pesanan; kode yang salah menampilkan pesan tidak ditemukan.
5. Guest tidak dapat membaca data pesanan orang lain secara langsung (uji dengan anon key pada tabel `orders` harus mengembalikan kosong).
6. `/admin` tanpa login selalu diarahkan ke `/login`; akun non-admin ditolak.
7. Dashboard menampilkan kartu ringkasan, grafik, dan tabel transaksi rinci.
8. Pesanan baru yang dibuat dari tab lain muncul di dashboard admin tanpa refresh dalam waktu kurang dari 3 detik.
9. Admin dapat mengubah status pesanan dan status pembayaran, dan perubahan terlihat oleh guest pada pembaruan berikutnya (maksimal 15 detik).
10. Membatalkan pesanan mengembalikan stok produk.
11. Admin dapat menambah, mengubah, dan menonaktifkan produk dari `/admin/products`; produk nonaktif tidak tampil di storefront.
12. Upload gambar produk berhasil tersimpan di Cloudinary, URL-nya tampil di storefront, dan hanya admin yang dapat memanggil `/api/cloudinary/sign` dan `/api/cloudinary/delete`.
13. Produk yang sudah pernah dipesan tidak bisa dihapus permanen (muncul saran menonaktifkan); produk yang belum pernah dipesan terhapus beserta gambarnya di Cloudinary.
14. Aplikasi berjalan baik di ponsel dan desktop, serta berhasil dideploy ke Vercel dengan semua env (Supabase dan Cloudinary) yang benar.

## 13. Urutan Pengerjaan yang Disarankan

1. Buat proyek Next.js (App Router, folder `src/`), jalankan `shadcn init`, tambahkan komponen shadcn dan dependensi (bagian 2), lalu susun folder sesuai bagian 4.
2. Jalankan seluruh SQL di bagian 5, buat akun admin dan daftarkan ke `admin_users`.
3. Setup `lib/supabase` (client browser dan server), `middleware.ts`, `Providers` (QueryClient, context, Toaster), dan `layout.tsx`.
4. Storefront inti: katalog, keranjang (CartContext), checkout, `create_order`, halaman `/order/[code]`.
5. `MyOrdersContext`, halaman `/my-orders`, dan pelacakan kode manual.
6. Halaman `/login` dan proteksi admin (middleware + `admin/layout.tsx`).
7. Dashboard: kartu ringkasan, grafik, tabel, lalu `useOrdersRealtime`.
8. Detail pesanan admin dan ubah status.
9. Manajemen produk: halaman daftar, form tambah/ubah, Route Handler Cloudinary, `ImageUploader`.
10. Polishing responsif, loading/error/empty state, lalu deploy ke Vercel dan uji alur end-to-end.

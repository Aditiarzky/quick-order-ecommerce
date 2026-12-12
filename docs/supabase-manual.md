# Panduan Supabase Manual — QuickOrder

Panduan ini menjalankan setup database QuickOrder **tanpa Supabase CLI**, melalui Supabase Dashboard. Migrasi SQL yang menjadi sumber kebenaran ada di [file migrasi awal](../supabase/migrations/20261212095927_create_quickorder_schema_and_rpcs.sql).

## Prasyarat dan keamanan

- Pastikan Anda memiliki akses SQL Editor sebagai pemilik/admin database.
- Pastikan project yang dibuka benar: hostname project harus cocok dengan `NEXT_PUBLIC_SUPABASE_URL` di `.env.local`.
- Jalankan pertama kali pada project development/staging jika tersedia. Migrasi membuat tabel, fungsi, policy, trigger, mengaktifkan Realtime, dan memasukkan 8 produk seed.
- Jangan menaruh `service_role` key atau password database di aplikasi/browser, dokumen, chat, atau repository. Untuk aplikasi, gunakan public key yang memang disediakan Supabase.
- `.env.example` mencantumkan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` dan nama legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Isi **salah satu saja** di `.env.local`; publishable key direkomendasikan.

## 1. Periksa kondisi project sebelum migrasi

Di Supabase Dashboard, pilih project yang benar, buka **SQL Editor**, lalu jalankan pemeriksaan berikut:

```sql
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in ('products', 'orders', 'order_items', 'admin_users')
order by table_name;
```

Untuk database baru, hasilnya harus kosong. Migrasi menggunakan `CREATE TABLE` tanpa `IF NOT EXISTS` agar tidak menyamarkan skema lama yang mungkin berbeda. **Jika query mengembalikan tabel apa pun, berhenti dan tinjau skema/data terlebih dahulu**; jangan hapus tabel atau jalankan migrasi ulang begitu saja.

Pastikan publication Realtime tersedia:

```sql
select exists (
  select 1
  from pg_catalog.pg_publication
  where pubname = 'supabase_realtime'
) as realtime_publication_exists;
```

Hasil yang diharapkan adalah `true`. Jika tidak, jangan lanjutkan sebelum Realtime Supabase dikonfigurasi untuk project tersebut.

## 2. Jalankan migrasi

1. Di Supabase Dashboard, buka **SQL Editor → New query**.
2. Buka [file migrasi awal](../supabase/migrations/20261212095927_create_quickorder_schema_and_rpcs.sql) di repository.
3. Salin seluruh isi file dan jalankan **sekali** pada project yang sudah diverifikasi.
4. Periksa hasil eksekusi. Jika ada error, simpan pesan error dan periksa keadaan database sebelum mencoba lagi.

Jangan menjalankan hanya sebagian blok atau menjalankan ulang script setelah sukses. Seed produk berada di dalam migrasi; menjalankannya ulang dapat menggandakan produk. Jika eksekusi gagal, jangan menghapus objek secara manual tanpa mengetahui bagian mana yang sudah berhasil.

## 3. Verifikasi tabel, RLS, policy, dan Realtime

Pastikan semua tabel memiliki RLS aktif:

```sql
select
  namespace.nspname as schema_name,
  relation.relname as table_name,
  relation.relrowsecurity as rls_enabled
from pg_catalog.pg_class as relation
join pg_catalog.pg_namespace as namespace
  on namespace.oid = relation.relnamespace
where namespace.nspname = 'public'
  and relation.relname in ('products', 'orders', 'order_items', 'admin_users')
  and relation.relkind = 'r'
order by relation.relname;
```

Harus ada empat baris dan `rls_enabled = true` pada semuanya.

Lihat policy yang terpasang:

```sql
select tablename, policyname, roles, cmd
from pg_catalog.pg_policies
where schemaname = 'public'
  and tablename in ('products', 'orders', 'order_items', 'admin_users')
order by tablename, policyname;
```

Pastikan policy publik hanya membaca produk aktif. Penulisan produk, pembacaan/pengelolaan order, pembacaan item, dan pembacaan `admin_users` dibatasi sesuai policy admin/pengguna pada migrasi.

Pastikan `orders` masuk publication Realtime:

```sql
select schemaname, tablename
from pg_catalog.pg_publication_tables
where pubname = 'supabase_realtime'
  and schemaname = 'public'
  and tablename = 'orders';
```

Query harus mengembalikan satu baris.

## 4. Uji batas akses guest

SQL Editor biasanya berjalan dengan role berhak tinggi. Untuk menguji kebijakan guest, jalankan query berikut dalam satu sesi SQL Editor:

```sql
begin;
set local role anon;

select count(*) as visible_orders from public.orders;
select count(*) as visible_order_items from public.order_items;
select public.get_order_by_code('QO-000000') is null as unknown_code_not_found;
select public.get_orders_by_codes(array['QO-000000']::text[]) = '[]'::jsonb
  as unknown_code_list_empty;

rollback;
```

`visible_orders` dan `visible_order_items` harus `0`; kedua pemeriksaan kode harus `true`. Kode contoh tersebut tidak dibuat sebagai pesanan. `ROLLBACK` mengembalikan sesi ke kondisi semula.

## 5. Daftarkan admin

1. Di Dashboard, buka **Authentication → Users** dan buat pengguna admin untuk pengujian.
2. Salin UUID pengguna tersebut.
3. Kembali ke SQL Editor dan jalankan query berikut dengan UUID yang benar:

```sql
insert into public.admin_users (user_id)
values ('<UUID_USER_ADMIN>')
on conflict (user_id) do nothing;
```

Jangan mendaftarkan semua pengguna sebagai admin. Hanya UUID yang memang diizinkan yang boleh dimasukkan.

## 6. Uji transaksi dan restock dengan rollback

Script opsional ini membuat satu pesanan untuk produk aktif yang masih memiliki stok, memeriksa pengurangan stok, membatalkannya, lalu memeriksa pengembalian stok. Seluruh perubahan di-rollback agar tidak meninggalkan pesanan uji. Jalankan script lengkap dalam satu sesi SQL Editor:

```sql
begin;

do $test$
declare
  v_product_id uuid;
  v_stock_before integer;
  v_stock_after integer;
  v_code text;
begin
  select id, stock
  into v_product_id, v_stock_before
  from public.products
  where is_active and stock > 0
  order by id
  limit 1;

  if not found then
    raise exception 'Tidak ada produk aktif dengan stok untuk pengujian';
  end if;

  v_code := public.create_order(
    'QuickOrder Smoke Test',
    '08123456789',
    null,
    null,
    'cod',
    jsonb_build_array(
      jsonb_build_object('product_id', v_product_id, 'quantity', 1)
    )
  );

  select stock into v_stock_after
  from public.products
  where id = v_product_id;

  if v_stock_after <> v_stock_before - 1 then
    raise exception 'Stok tidak berkurang sesuai kuantitas';
  end if;

  update public.orders
  set status = 'cancelled'
  where order_code = v_code;

  select stock into v_stock_after
  from public.products
  where id = v_product_id;

  if v_stock_after <> v_stock_before then
    raise exception 'Stok tidak kembali setelah pembatalan';
  end if;
end;
$test$;

rollback;
```

Jika script gagal, jangan lanjutkan ke aplikasi sampai penyebabnya dipahami. Pastikan hasil akhirnya tidak menyisakan order uji.

## 7. Jadikan pembatalan order final

QO-09 menetapkan bahwa order berstatus `cancelled` tidak dapat dibuka kembali. Jalankan SQL berikut **setelah migrasi awal berhasil**, satu kali, melalui **SQL Editor**. Jangan jalankan ulang migrasi awal hanya untuk menerapkan perubahan ini.

```sql
create or replace function public.prevent_cancelled_order_reopen()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status = 'cancelled' and new.status <> 'cancelled' then
    raise exception using
      errcode = '23514',
      message = 'Cancelled orders cannot be reopened';
  end if;

  return new;
end;
$$;

revoke all on function public.prevent_cancelled_order_reopen() from public;

drop trigger if exists trg_prevent_cancelled_order_reopen on public.orders;

create trigger trg_prevent_cancelled_order_reopen
before update of status on public.orders
for each row
execute function public.prevent_cancelled_order_reopen();
```

Pastikan trigger terpasang:

```sql
select trigger_name
from information_schema.triggers
where event_object_schema = 'public'
  and event_object_table = 'orders'
  and trigger_name = 'trg_prevent_cancelled_order_reopen';
```

Query harus menghasilkan satu baris. Untuk memverifikasi perilaku tanpa menyimpan perubahan, jalankan pada project development/staging yang memiliki setidaknya satu order `pending`:

```sql
begin;

do $test$
declare
  v_order_id uuid;
begin
  select id
  into v_order_id
  from public.orders
  where status = 'pending'
  order by created_at desc
  limit 1
  for update;

  if not found then
    raise exception 'Diperlukan satu order pending untuk pengujian';
  end if;

  update public.orders
  set status = 'cancelled'
  where id = v_order_id;

  begin
    update public.orders
    set status = 'pending'
    where id = v_order_id;

    raise exception using
      errcode = 'P0001',
      message = 'Trigger tidak menolak pembukaan kembali order';
  exception
    when check_violation then
      null;
  end;
end;
$test$;

rollback;
```

Transaksi dibatalkan dengan `ROLLBACK`; status order dan stok harus kembali seperti semula.

## Catatan penting: eksekusi manual dan riwayat migrasi

Menjalankan SQL lewat Dashboard **tidak otomatis mencatat** file ini sebagai migrasi yang sudah diterapkan. Karena itu:

- Catat project, waktu, dan hasil eksekusi sesuai prosedur tim.
- Jangan mengubah tabel riwayat `supabase_migrations` secara manual.
- Jangan langsung menjalankan mekanisme deployment migrasi terhadap project ini kemudian; migrasi dapat dicoba ulang dan gagal karena tabel/fungsi sudah ada. Sebelum memakai workflow migrasi otomatis, rekonsiliasi riwayat dengan skema remote dan tinjau perubahan secara terpisah.
- Untuk perubahan berikutnya, pilih satu workflow tim dan gunakan secara konsisten agar skema remote dan repository tidak menyimpang.


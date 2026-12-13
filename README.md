This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

QuickOrder tidak membutuhkan `vercel.json` khusus. Hubungkan repository ini ke Vercel sebagai project Next.js dan gunakan Node.js 20 atau yang lebih baru.

### Environment variables

Set variabel berikut pada **Preview** dan **Production** sesuai kebutuhan environment:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
# Alternatif legacy; gunakan hanya jika publishable key tidak dipakai.
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_BANK_NAME=
NEXT_PUBLIC_BANK_ACCOUNT=
NEXT_PUBLIC_BANK_HOLDER=
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=
NEXT_PUBLIC_CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

`CLOUDINARY_API_SECRET` hanya boleh disimpan sebagai environment variable server-side. Jangan menambahkan `service_role`, database password, atau secret Cloudinary ke variabel yang diawali `NEXT_PUBLIC_`.

### Deployment checklist

1. Jalankan migration Supabase secara berurutan, termasuk migration payment workflow dan laporan terbaru.
2. Pastikan user admin terdaftar pada `public.admin_users`.
3. Pastikan publication Realtime Supabase sudah mencakup tabel `public.orders`.
4. Deploy branch ke Preview terlebih dahulu.
5. Verifikasi route publik `/`, `/checkout`, `/my-orders`, `/order/<kode>`, dan `/login`.
6. Verifikasi guest diarahkan dari `/admin` ke `/login`.
7. Dengan akun admin, verifikasi `/admin`, `/admin/orders`, dan `/admin/products`.
8. Uji signed upload produk dan bukti pembayaran; jangan menaruh secret di browser.
9. Setelah acceptance smoke test lulus, promote Preview ke Production.

### Post-deploy smoke test

```powershell
Invoke-WebRequest https://<deployment-domain>/
Invoke-WebRequest https://<deployment-domain>/checkout
Invoke-WebRequest https://<deployment-domain>/my-orders
Invoke-WebRequest https://<deployment-domain>/admin -MaximumRedirection 0
```

Uji mutasi order, upload Cloudinary, Realtime, dan perubahan status sebaiknya dilakukan pada Preview dengan data uji, bukan langsung pada data Production.

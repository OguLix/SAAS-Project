# SajiKas POS (SaaS Multi-Tenant)

Aplikasi kasir (Point of Sale) berbasis web multi-tenant untuk usaha kuliner (kedai kopi, kafe, rumah makan), dirancang berorientasi layar tablet dan ponsel serta siap dideploy di atas **OguLix PaaS**.

## Fitur Utama

- **Multi-Tenant SaaS:** setiap usaha yang mendaftar memiliki ruang kerja terisolasi (`Tenant` dan `Outlet`), peran pengguna (`OWNER`, `CASHIER`, `KITCHEN`), serta kuota paket `STARTER` dan `PRO`.
- **Kasir Satu Layar (`/pos`):** katalog menu, filter kategori, pilihan varian dan tambahan (suhu, ukuran, level pedas, topping), catatan dapur, tipe pesanan (`Dine-In`, `Takeaway`, `Delivery`), pembayaran `Tunai`/`QRIS`/`Transfer`, dan pratinjau cetak struk thermal 80mm.
- **Layar Dapur (`/kitchen`):** antrean tiket pesanan real-time (`Menunggu`, `Diproses`, `Siap Saji`) aktif pada paket `PRO`.
- **Kelola Menu & Stok (`/menu`):** tambah kategori, tambah produk bervarian, dan ubah status stok (`Tersedia` / `Habis`).
- **Transaksi & Shift (`/transactions`):** buka/tutup shift kasir dengan perhitungan selisih uang laci, riwayat nota nyata, cetak ulang struk, pembatalan (`VOID`), dan unduh CSV.
- **Pengaturan (`/settings`):** identitas struk, pajak/PB1, label QRIS, kelola pegawai, dan simulasi ganti paket `STARTER` / `PRO`.

## Menjalankan Lokal (Tanpa Docker)

```bash
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

Buka `http://localhost:3000`. Akun demo dari `db:seed`:
- Email: `demo@sajikas.local`
- Kata sandi: `sajikas123`

## Siap Deploy ke OguLix PaaS

- Dockerfile multi-stage di root (`Dockerfile`), menjalankan Next.js standalone pada `0.0.0.0:3000`.
- Health check endpoint: `GET /api/health` (dan `GET /`).
- Ringan untuk limit container OguLix (`0.5 CPU`, `512 MiB RAM`, `100 PIDs`).

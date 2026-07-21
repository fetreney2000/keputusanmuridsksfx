# SK SF(X) - Sistem Keputusan Murid

Sistem pengurusan keputusan peperiksaan, maklum balas, dan kehadiran murid untuk Sekolah Kebangsaan SF(X).

## Ciri-ciri Utama

- **Pengurusan Murid** - Pendaftaran dan pengurusan maklumat murid
- **Keputusan Peperiksaan** - Kemasukan keputusan pelbagai mata pelajaran dan tempoh peperiksaan
- **Maklum Balas** - Kemasukan maklum balas/ulasan untuk setiap murid
- **Kehadiran** - Penyepaduan API kehadiran luaran dengan cache
- **Laporan** - Jana laporan harian/mingguan/bulanan/tahunan
- **Eksport** - Eksport ke Excel (.xlsx) dan PDF
- **PWA** - Boleh dipasang pada peranti mudah alih

## Teknologi

| Lapisan | Teknologi |
|---------|-----------|
| Framework | Next.js 15 (App Router) |
| UI | shadcn/ui + Tailwind CSS |
| Jadual | TanStack Table v8 |
| Data Fetching | TanStack Query v5 |
| Animasi | Framer Motion v11 |
| Database | MongoDB Atlas (Mongoose) |
| Auth | JWT (jose) + bcryptjs |
| Bahasa | TypeScript (strict mode) |

## Persediaan Tempatan

### Prasyarat

- Node.js 18.17+ 
- MongoDB (local atau Atlas)
- npm

### 1. Pasang Dependensi

```bash
npm install
```

### 2. Konfigurasi Persekitaran

Salin `.env.example` kepada `.env.local` dan isi nilai:

```bash
cp .env.example .env.local
```

| Pemboleh Ubah | Penerangan |
|---------------|------------|
| `MONGODB_URI` | URI sambungan MongoDB |
| `JWT_SECRET` | Rahsia JWT (minimum 32 aksara) |
| `ATTENDANCE_API_BASE_URL` | URL API kehadiran luaran (pilihan) |
| `ATTENDANCE_API_KEY` | Kunci API kehadiran (pilihan) |
| `NEXT_PUBLIC_APP_URL` | URL aplikasi |

### 3. Seed Data Sampel

```bash
npx tsx scripts/seed.ts
```

Ini akan mencipta:
- **Admin**: username=`admin`, password=`admin123`
- **Guru Kelas 1**: username=`guru_bestari`, password=`guru123`
- **Guru Kelas 2**: username=`guru_cerdik`, password=`guru123`
- **Guru Kelas 3**: username=`guru_bijaksana`, password=`guru123`
- 8 mata pelajaran, 3 kelas, 15 murid

### 4. Jalankan Pembangunan

```bash
npm run dev
```

Buka http://localhost:3000

## Pengeluaran ke Vercel

### 1. Push ke GitHub

```bash
git init
git add .
git commit -m "initial commit"
git remote add origin <repo-url>
git push -u origin main
```

### 2. Deploy ke Vercel

1. Pergi ke [vercel.com](https://vercel.com) dan import repo GitHub anda
2. Tetapkan environment variables:
   - `MONGODB_URI` - URI MongoDB Atlas anda
   - `JWT_SECRET` - Rahsia JWT yang selamat
   - `ATTENDANCE_API_BASE_URL` (pilihan)
   - `ATTENDANCE_API_KEY` (pilihan)
3. Deploy!

### 3. MongoDB Atlas Setup

1. Cipta akaun di [mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Cipta cluster percuma (M0)
3. Cipta database user
4. Tambah IP address ke whitelist (0.0.0.0/0 untuk Vercel)
5. Salin connection string ke `MONGODB_URI`

## Penggunaan

### Peranan

| Peranan | Akses |
|---------|-------|
| **Pentadbir** | Semua kelas, mata pelajaran, murid, laporan sekolah |
| **Guru Kelas** | Kelas sendiri sahaja - murid, keputusan, maklum balas |

### Aliran Kerja Biasa

1. **Pentadbir** mencipta kelas, mata pelajaran, dan akaun guru
2. **Guru Kelas** mendaftarkan murid untuk kelas mereka
3. **Guru Kelas** memasukkan keputusan peperiksaan dan maklum balas
4. **Kedua-dua** peranan boleh melihat laporan dan mengeksport data

## Struktur Projek

```
src/
├── app/
│   ├── api/              # Route handlers REST API
│   ├── (dashboard)/      # Halaman dilindungi (sidebar layout)
│   │   ├── dashboard/    # Papan pemuka
│   │   ├── murid/        # Pengurusan murid
│   │   ├── kelas/        # Pengurusan kelas
│   │   ├── mata-pelajaran/
│   │   ├── keputusan/    # Kemasukan keputusan
│   │   ├── maklum-balas/ # Kemasukan maklum balas
│   │   ├── kehadiran/    # Paparan kehadiran
│   │   └── laporan/      # Jana laporan
│   ├── layout.tsx        # Root layout
│   └── page.tsx          # Halaman log masuk
├── components/
│   ├── ui/               # Komponen shadcn/ui
│   ├── tables/           # Komponen jadual TanStack
│   └── providers.tsx     # React providers
├── hooks/                # Custom React hooks
├── lib/
│   ├── auth.ts           # Pengesahan JWT
│   ├── mongodb.ts        # Sambungan MongoDB
│   ├── i18n/strings.ts   # Teks Bahasa Melayu
│   ├── attendance/       # Penyepaduan kehadiran
│   └── exports/          # Eksport Excel & PDF
├── models/               # Model Mongoose
└── scripts/              # Skrip seed data
```

## Lesen

Hak cipta terpelihara. Untuk kegunaan pendidikan sahaja.

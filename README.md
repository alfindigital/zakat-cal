# ZakatCal: Kalkulator Zakat Online Gratis

[![MIT License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![CI](https://github.com/alfindigital/zakat-cal/actions/workflows/ci.yml/badge.svg)](https://github.com/alfindigital/zakat-cal/actions/workflows/ci.yml)

Kalkulator zakat untuk Muslim yang ingin tahu berapa zakat yang harus dibayar: harta, penghasilan, fitrah, sampai fidyah. Gratis, tanpa login, dan bisa dijalankan sendiri.

**Coba langsung: https://zakat.alfindigital.com**

> Hasil hitungan adalah estimasi untuk membantu, bukan fatwa. Aplikasi ini belum diperiksa BAZNAS atau ulama. Salurkan zakat lewat amil atau lembaga tepercaya.

## Yang bisa dilakukan

- **Zakat penghasilan** bulanan atau tahunan, dengan nisab BAZNAS 2026 (Rp7.640.144 per bulan) atau 85 gram emas murni.
- **Zakat maal** dari tabungan, emas, perak, investasi, dan properti, dikurangi hutang.
- **Zakat ternak** kambing, sapi, dan unta. Tampil hewan yang wajib dikeluarkan, lengkap dengan pilihannya.
- Zakat perniagaan, pertanian (gabah atau beras), rikaz, dan ma'din.
- Zakat fitrah per jiwa (beras atau uang) dan fidyah, dengan angka BAZNAS 2026 sekali tekan.
- Pengingat haul, riwayat hitungan, hasil dalam PDF, mode gelap dan terang.

## Dari mana angkanya

| Hitungan | Sumber |
|---|---|
| Emas, perak, perniagaan, pertanian, rikaz, fitrah | [Peraturan Menteri Agama 52/2014](https://peraturan.go.id/files/bn1830-2014.pdf) |
| Tambang | Nisab dan kadar dari Peraturan Menteri Agama 52/2014. Peraturan itu menunggu setahun; jumhur ulama saat hasil diperoleh |
| Ternak | [Peraturan Menteri Agama 69/2015](https://peraturan.go.id/files/bn1737-2015.pdf) dan tabel fikih klasik |
| Nisab penghasilan | [Peraturan Menteri Agama 31/2019](https://peraturan.go.id/files/bn1503-2019.pdf) dan [kajian BAZNAS 2026](https://baznas.go.id/assets/images/pustaka/pdf/Kajian_Nisab_Zakat_Pendapatan_dan_Jasa_2026.pdf) |

Angka yang berganti tiap tahun dibaca dari [`src/lib/acuan.ts`](src/lib/acuan.ts). Setelah diganti, `npm test` menunjukkan berkas teks yang tertinggal. Angka BAZNAS 2027 belum terbit saat terakhir dicek, 24 Desember 2026.

## Privasi

- Angka harta dan penghasilan tidak dikirim ke server. Riwayat disimpan di browser.
- Saat dibuka, aplikasi meminta harga emas, perak, dan kurs ke gold-api.com dan exchangerate-api.com. Ini bisa dimatikan di Pengaturan, dan harga bisa diisi sendiri.
- Tautan dari tombol Bagikan memuat nominal zakat, jadi terbaca oleh penerimanya.
- Situs di Lovable menambahkan skrip statistik pengunjung miliknya sendiri.

## Jalankan di komputer sendiri

```bash
git clone https://github.com/alfindigital/zakat-cal.git
cd zakat-cal
npm install
npm run dev
```

Buka http://localhost:8080. Build produksi: `npm run build`, pratinjau: `npm run preview`. Butuh Node.js 20+. Pengaturan opsional (tombol kontak) ada di bagian Konfigurasi.

---

## Konfigurasi

Salin `.env.example` ke `.env` lalu isi nilainya:

| Variabel | Deskripsi | Wajib |
|---|---|---|
| `VITE_SITE_URL` | Alamat situsmu, untuk pratinjau tautan dan mesin pencari. Ganti juga alamat di `index.html`, `public/sitemap.xml`, dan `public/robots.txt` | Tidak |
| `VITE_TELEGRAM_HANDLE` | Handle Telegram untuk tombol "Hubungi Amil" | Tidak |

Jika `VITE_TELEGRAM_HANDLE` dikosongkan, fitur kontak akan disembunyikan.

---

## Struktur Proyek

```
zakat-cal/
├── src/
│   ├── components/        # Komponen UI yang dapat digunakan ulang
│   │   ├── ui/            # shadcn/ui primitives
│   │   └── Zakat*.tsx     # Kalkulator per jenis zakat (Maal, Fitrah, dst.)
│   ├── hooks/             # Custom React hooks
│   ├── lib/               # Rumus zakat, angka acuan tahunan, format
│   ├── pages/             # Halaman aplikasi (React Router)
│   │   ├── Index.tsx      # Halaman utama - semua kalkulator
│   │   ├── Riwayat.tsx    # Riwayat perhitungan
│   │   ├── Pengaturan.tsx # Pengaturan nisab & preferensi
│   │   ├── ZakatEmas.tsx  # Info harga emas & nisab
│   │   ├── PanduanZakat.tsx # Panduan & FAQ zakat
│   │   └── Tentang.tsx    # Tentang aplikasi
│   └── main.tsx           # Entry point
├── public/                # Aset statis (ikon, manifest, OG image)
├── e2e/                   # E2E tests (Playwright) - a11y & visual regression
├── .env.example           # Template variabel lingkungan
├── index.html             # HTML entry point
└── package.json
```

---

## Tech Stack

| Teknologi | Versi | Peran |
|---|---|---|
| [React](https://react.dev) | 18 | UI framework |
| [Vite](https://vitejs.dev) | 6 | Build tool & dev server |
| [TypeScript](https://www.typescriptlang.org) | 5 | Type safety |
| [React Router](https://reactrouter.com) | 7 | Client-side routing |
| [shadcn/ui](https://ui.shadcn.com) | latest | UI components (Radix UI + Tailwind) |
| [Tailwind CSS](https://tailwindcss.com) | 3 | Styling |
| [TanStack Query](https://tanstack.com/query) | 5 | Server state management |
| [React Hook Form](https://react-hook-form.com) | 7 | Form handling |
| [Zod](https://zod.dev) | 4 | Schema validation |
| [jsPDF](https://github.com/parallax/jsPDF) | 4 | PDF export |
| [Framer Motion](https://www.framer.com/motion) | 12 | Animasi |
| [Vitest](https://vitest.dev) | 4 | Unit testing |
| [Playwright](https://playwright.dev) | 1 | E2E & accessibility testing |

---

## Testing

```bash
npm test                   # Unit tests (Vitest)
npm run test:e2e           # E2E tests (Playwright CI config)
npm run test:e2e:a11y      # Aksesibilitas - ARIA, keyboard nav
npm run test:e2e:visual    # Visual regression
```

---

## Contributing

Kontribusi sangat diterima! Baca [CONTRIBUTING.md](CONTRIBUTING.md) untuk panduan lengkap.

---

## Security

Untuk melaporkan kerentanan keamanan, baca [SECURITY.md](SECURITY.md).

---

## License

[MIT](LICENSE)

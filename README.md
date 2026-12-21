# ZakatCal: Kalkulator Zakat Online Gratis

[![MIT License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![CI](https://github.com/alfindigital/zakat-cal/actions/workflows/ci.yml/badge.svg)](https://github.com/alfindigital/zakat-cal/actions/workflows/ci.yml)

Kalkulator zakat untuk Muslim yang ingin tahu berapa zakat yang harus dibayar: harta, penghasilan, fitrah, sampai fidyah. Gratis, tanpa login, dan bisa dijalankan sendiri.

**Coba langsung: https://zakat-cal.lovable.app**

> Hasil hitungan adalah estimasi untuk membantu, bukan fatwa. Salurkan zakat lewat amil atau lembaga tepercaya.

## Yang bisa dilakukan

- Zakat maal (nisab emas/perak, haul), zakat penghasilan/profesi, perniagaan, pertanian, peternakan, rikaz dan ma'din.
- Zakat fitrah per jiwa (mode beras atau uang) dan fidyah.
- Harga emas bisa diperbarui dari internet atas permintaanmu (memakai gold-api.com dan exchangerate-api.com), atau diisi manual.
- Riwayat hitungan, ekspor hasil ke PDF, mode gelap/terang.
- Angka harta dan penghasilan yang kamu isi tidak dikirim ke server; riwayat disimpan di browser. Situs di Lovable menambahkan skrip statistik pengunjung miliknya sendiri.

## Jalankan di komputer sendiri

```bash
git clone https://github.com/alfindigital/zakat-cal.git
cd zakat-cal
npm install
npm run dev
```

Buka http://localhost:5173. Build produksi: `npm run build`, pratinjau: `npm run preview`. Butuh Node.js 18+. Pengaturan opsional (tombol kontak) ada di bagian Konfigurasi.

---

## Konfigurasi

Salin `.env.example` ke `.env` lalu isi nilainya:

| Variabel | Deskripsi | Wajib |
|---|---|---|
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
│   ├── lib/               # Utilitas (logika hitung zakat, format, kontak)
│   ├── pages/             # Halaman aplikasi (React Router)
│   │   ├── Index.tsx      # Halaman utama — semua kalkulator
│   │   ├── Riwayat.tsx    # Riwayat perhitungan
│   │   ├── Pengaturan.tsx # Pengaturan nisab & preferensi
│   │   ├── ZakatEmas.tsx  # Info harga emas & nisab
│   │   ├── PanduanZakat.tsx # Panduan & FAQ zakat
│   │   └── Tentang.tsx    # Tentang aplikasi
│   └── main.tsx           # Entry point
├── public/                # Aset statis (ikon, manifest, OG image)
├── e2e/                   # E2E tests (Playwright) — a11y & visual regression
├── .env.example           # Template variabel lingkungan
├── index.html             # HTML entry point
└── package.json
```

---

## Tech Stack

| Teknologi | Versi | Peran |
|---|---|---|
| [React](https://react.dev) | 18 | UI framework |
| [Vite](https://vitejs.dev) | 5 | Build tool & dev server |
| [TypeScript](https://www.typescriptlang.org) | 5 | Type safety |
| [React Router](https://reactrouter.com) | 6 | Client-side routing |
| [shadcn/ui](https://ui.shadcn.com) | latest | UI components (Radix UI + Tailwind) |
| [Tailwind CSS](https://tailwindcss.com) | 3 | Styling |
| [TanStack Query](https://tanstack.com/query) | 5 | Server state management |
| [React Hook Form](https://react-hook-form.com) | 7 | Form handling |
| [Zod](https://zod.dev) | 3 | Schema validation |
| [jsPDF](https://github.com/parallax/jsPDF) | 4 | PDF export |
| [Framer Motion](https://www.framer.com/motion) | 12 | Animasi |
| [Vitest](https://vitest.dev) | 3 | Unit testing |
| [Playwright](https://playwright.dev) | 1 | E2E & accessibility testing |

---

## Testing

```bash
npm test                   # Unit tests (Vitest)
npm run test:e2e           # E2E tests (Playwright CI config)
npm run test:e2e:a11y      # Aksesibilitas — ARIA, keyboard nav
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

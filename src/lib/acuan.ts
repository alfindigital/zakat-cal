/**
 * Angka acuan resmi yang berganti tiap tahun.
 *
 * Semua kode membaca angka tahunan dari sini. Berkas statis (index.html,
 * public/llms.txt, README.md) harus diganti juga: `npm test` gagal dan
 * menyebut berkasnya bila angkanya tertinggal.
 */
export const ACUAN = {
  /** Tahun Masehi keputusan BAZNAS yang dipakai. */
  tahun: 2026,
  /** Kapan terakhir kali dicek apakah sudah ada keputusan yang lebih baru. */
  diperiksa: "24 Desember 2026",
  /** Keputusan Ketua BAZNAS Nomor 15 Tahun 2026 (nisab zakat pendapatan dan jasa). */
  nisabPenghasilanBulan: 7_640_144,
  nisabPenghasilanTahun: 91_681_728,
  skPenghasilan: "Keputusan Ketua BAZNAS No. 15 Tahun 2026",
  /** Keputusan Ketua BAZNAS Nomor 14 Tahun 2026 (zakat fitrah dan fidyah). */
  fitrahPerJiwa: 50_000,
  fidyahPerHari: 65_000,
  skFitrah: "Keputusan Ketua BAZNAS No. 14 Tahun 2026",
} as const;

/** 7640144 menjadi "7.640.144". */
export const angkaRibuan = (n: number) => n.toLocaleString("id-ID");

/** true bila tahun berjalan sudah melewati tahun acuan. */
export function acuanLewatTahun(now: Date = new Date()): boolean {
  return now.getFullYear() > ACUAN.tahun;
}

/** Kalimat pengingat yang ditampilkan di sebelah angka acuan. */
export function catatanAcuan(now: Date = new Date()): string {
  return acuanLewatTahun(now)
    ? `Ini angka BAZNAS tahun ${ACUAN.tahun}. Angka tahun ${now.getFullYear()} belum masuk ke aplikasi ini, jadi cek dulu di baznas.go.id.`
    : `Angka BAZNAS tahun ${ACUAN.tahun}. BAZNAS daerah boleh menetapkan angka sendiri.`;
}

export interface Rujukan {
  nama: string;
  isi: string;
  url: string;
}

export const RUJUKAN: Rujukan[] = [
  {
    nama: "Peraturan Menteri Agama No. 52 Tahun 2014",
    isi: "Nisab dan kadar emas, perak, uang, perniagaan, pertanian, tambang, rikaz, serta takaran zakat fitrah. Untuk tambang, peraturan ini menunggu haul; jumhur ulama saat hasil diperoleh.",
    url: "https://peraturan.go.id/files/bn1830-2014.pdf",
  },
  {
    nama: "Peraturan Menteri Agama No. 69 Tahun 2015",
    isi: "Tabel nisab dan zakat ternak. Untuk umur dan pilihan sapi, aplikasi memakai tabel fikih klasik yang lebih rinci.",
    url: "https://peraturan.go.id/files/bn1737-2015.pdf",
  },
  {
    nama: "Peraturan Menteri Agama No. 31 Tahun 2019",
    isi: "Nisab zakat pendapatan senilai 85 gram emas, kadar 2,5%.",
    url: "https://peraturan.go.id/files/bn1503-2019.pdf",
  },
  {
    nama: "Kajian Nisab Zakat Pendapatan dan Jasa 2026, BAZNAS",
    isi: `Asal angka Rp${angkaRibuan(ACUAN.nisabPenghasilanBulan)} per bulan: 85 gram emas 14 karat, harga rata-rata tahun 2025.`,
    url: "https://baznas.go.id/assets/images/pustaka/pdf/Kajian_Nisab_Zakat_Pendapatan_dan_Jasa_2026.pdf",
  },
];

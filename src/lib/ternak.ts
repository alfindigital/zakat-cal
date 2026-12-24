/**
 * Zakat ternak.
 *
 * Rujukan: Lampiran Peraturan Menteri Agama No. 69 Tahun 2015 dan tabel fikih
 * klasik. Keduanya sama untuk kambing dan unta. Untuk sapi 30 sampai 59 ekor,
 * peraturan hanya menulis "1 ekor anak sapi betina"; fikih klasik membedakan
 * tabi' (30 sampai 39) dan musinnah (40 sampai 59). Yang dipakai di sini
 * pembagian klasik, karena lebih rinci dan jumlah ekornya tetap sama. Di
 * atas 120 ekor peraturan berhenti di 3 ekor; pembagian klasik terus bertambah.
 */
export type LivestockType = "kambing" | "sapi" | "unta";

export type HewanZakat =
  | "kambing"
  | "tabi"
  | "musinnah"
  | "bintuMakhad"
  | "bintuLabun"
  | "hiqqah"
  | "jadzaah";

export const HEWAN_ZAKAT: Record<HewanZakat, { nama: string; umur: string }> = {
  kambing: { nama: "kambing", umur: "umur 1 tahun lebih" },
  tabi: { nama: "tabi' (anak sapi)", umur: "umur 1 tahun lebih" },
  musinnah: { nama: "musinnah (sapi betina)", umur: "umur 2 tahun lebih" },
  bintuMakhad: { nama: "bintu makhad (unta betina)", umur: "umur 1 tahun lebih" },
  bintuLabun: { nama: "bintu labun (unta betina)", umur: "umur 2 tahun lebih" },
  hiqqah: { nama: "hiqqah (unta betina)", umur: "umur 3 tahun lebih" },
  jadzaah: { nama: "jadza'ah (unta betina)", umur: "umur 4 tahun lebih" },
};

export interface BagianZakat {
  hewan: HewanZakat;
  ekor: number;
}

/** Satu cara menunaikan, misalnya 1 tabi' + 1 musinnah. */
export type PilihanZakat = BagianZakat[];

export interface HasilTernak {
  isWajib: boolean;
  minNisab: number;
  /** Kosong bila belum wajib. Lebih dari satu bila pemilik boleh memilih. */
  pilihan: PilihanZakat[];
}

export const NISAB_TERNAK: Record<LivestockType, number> = { kambing: 40, sapi: 30, unta: 5 };

/** Batas wajar supaya salah ketik tidak menghasilkan jawaban aneh. */
export const MAKS_TERNAK = 10_000_000;

const satu = (hewan: HewanZakat, ekor: number): PilihanZakat[] => [[{ hewan, ekor }]];

/**
 * Semua kombinasi kelompok kecil dan besar yang menutup jumlah terbanyak.
 * Sapi: tiap 30 ekor tabi', tiap 40 ekor musinnah.
 * Unta di atas 120: tiap 40 ekor bintu labun, tiap 50 ekor hiqqah.
 */
function kombinasi(
  jumlah: number,
  kecil: { ukuran: number; hewan: HewanZakat },
  besar: { ukuran: number; hewan: HewanZakat },
): PilihanZakat[] {
  for (let tertutup = Math.floor(jumlah / 10) * 10; tertutup > 0; tertutup -= 10) {
    const jumlahBesar: number[] = [];
    for (let b = 0; b * besar.ukuran <= tertutup; b++) {
      if ((tertutup - b * besar.ukuran) % kecil.ukuran === 0) jumlahBesar.push(b);
    }
    if (jumlahBesar.length === 0) continue;
    // Lebih dari tiga pilihan hanya membingungkan: tampilkan kedua ujungnya.
    const dipakai =
      jumlahBesar.length <= 3 ? jumlahBesar : [jumlahBesar[0], jumlahBesar[jumlahBesar.length - 1]];
    return dipakai.map((b) =>
      [
        { hewan: kecil.hewan, ekor: (tertutup - b * besar.ukuran) / kecil.ukuran },
        { hewan: besar.hewan, ekor: b },
      ].filter((bagian) => bagian.ekor > 0),
    );
  }
  return [];
}

function pilihanKambing(n: number): PilihanZakat[] {
  if (n <= 120) return satu("kambing", 1);
  if (n <= 200) return satu("kambing", 2);
  if (n <= 399) return satu("kambing", 3);
  return satu("kambing", Math.floor(n / 100));
}

function pilihanUnta(n: number): PilihanZakat[] {
  if (n <= 9) return satu("kambing", 1);
  if (n <= 14) return satu("kambing", 2);
  if (n <= 19) return satu("kambing", 3);
  if (n <= 24) return satu("kambing", 4);
  if (n <= 35) return satu("bintuMakhad", 1);
  if (n <= 45) return satu("bintuLabun", 1);
  if (n <= 60) return satu("hiqqah", 1);
  if (n <= 75) return satu("jadzaah", 1);
  if (n <= 90) return satu("bintuLabun", 2);
  if (n <= 120) return satu("hiqqah", 2);
  return kombinasi(n, { ukuran: 40, hewan: "bintuLabun" }, { ukuran: 50, hewan: "hiqqah" });
}

export function hitungTernak(jumlah: number, jenis: LivestockType): HasilTernak {
  const minNisab = NISAB_TERNAK[jenis];
  const n = Math.min(MAKS_TERNAK, Math.floor(Number.isFinite(jumlah) ? jumlah : 0));
  if (n < minNisab) return { isWajib: false, minNisab, pilihan: [] };
  const pilihan =
    jenis === "kambing"
      ? pilihanKambing(n)
      : jenis === "unta"
        ? pilihanUnta(n)
        : kombinasi(n, { ukuran: 30, hewan: "tabi" }, { ukuran: 40, hewan: "musinnah" });
  return { isWajib: true, minNisab, pilihan };
}

/** "1 ekor tabi' (anak sapi) + 1 ekor musinnah (sapi betina)" */
export function teksPilihan(p: PilihanZakat): string {
  return p.map((b) => `${b.ekor.toLocaleString("id-ID")} ekor ${HEWAN_ZAKAT[b.hewan].nama}`).join(" + ");
}

/** Hewan apa saja yang harganya perlu ditanyakan. */
export function hewanDipakai(pilihan: PilihanZakat[]): HewanZakat[] {
  const set = new Set<HewanZakat>();
  for (const p of pilihan) for (const b of p) set.add(b.hewan);
  return [...set];
}

/** Nilai rupiah satu pilihan, atau null bila ada harga yang belum diisi. */
export function nilaiPilihan(p: PilihanZakat, harga: Partial<Record<HewanZakat, number>>): number | null {
  let total = 0;
  for (const b of p) {
    const h = harga[b.hewan] ?? 0;
    if (!(h > 0)) return null;
    total += h * b.ekor;
  }
  return total;
}

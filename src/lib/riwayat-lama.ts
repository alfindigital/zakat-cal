import { formatNumberInput, parseFormattedNumber } from "@/lib/format";

export const teks = (v: unknown) => (typeof v === "string" ? v : "");

/**
 * Riwayat versi lama menyimpan gaji per bulan, bonus per TAHUN, dan pengurang
 * per bulan, lalu menghitung setahun. Diubah ke isian setahun supaya jumlahnya sama.
 */
export function isianPenghasilan(prefill?: Record<string, unknown>): Record<string, unknown> {
  if (!prefill || !("monthly" in prefill)) return prefill ?? {};
  const setahun = (v: unknown) => {
    const n = parseFormattedNumber(teks(v)) * 12;
    return n > 0 ? formatNumberInput(String(n)) : "";
  };
  return {
    periode: "tahun",
    dasar: "emas",
    pokok: setahun(prefill.monthly),
    lain: teks(prefill.bonus),
    potongan: prefill.method === "netto" ? setahun(prefill.deduction) : "",
  };
}

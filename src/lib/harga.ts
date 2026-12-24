import type { PriceSource } from "@/lib/zakat";

export interface MetaHarga {
  date: string;
  source: PriceSource;
}

/** Dari mana harga yang sedang dipakai, dan per tanggal berapa. */
export function teksSumberHarga({ date, source }: MetaHarga): string {
  if (source === "manual") return `Isian sendiri, ${date}`;
  if (source === "online") return `Harga dunia, ${date}`;
  return `Perkiraan per ${date}, belum diperbarui`;
}

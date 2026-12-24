import { Link } from "react-router-dom";
import { formatRupiah } from "@/lib/zakat";
import { teksSumberHarga, type MetaHarga } from "@/lib/harga";

interface Props {
  gold: number;
  silver: number;
  meta: MetaHarga;
  tampilPerak: boolean;
  memuat: boolean;
}

/** Harga logam yang dipakai menghitung nisab, supaya hasilnya bisa diperiksa. */
export default function HargaAcuan({ gold, silver, meta, tampilPerak, memuat }: Props) {
  return (
    <div className="mt-4 border-t border-border/60 pt-3 text-xs text-muted-foreground" data-testid="harga-acuan">
      <p>
        <span className="font-medium text-foreground">
          Emas {formatRupiah(gold)}/gram
          {tampilPerak && <>, perak {formatRupiah(silver)}/gram</>}
        </span>{" "}
        ({memuat ? "sedang diperbarui" : teksSumberHarga(meta)}).{" "}
        <Link to="/pengaturan" className="text-primary underline underline-offset-4">
          Ubah harga
        </Link>
      </p>
      {meta.source !== "manual" && (
        <p className="mt-1">
          Harga jual emas batangan di toko biasanya lebih tinggi dari harga dunia. Kalau mau memakai harga toko, isi
          sendiri.
        </p>
      )}
    </div>
  );
}

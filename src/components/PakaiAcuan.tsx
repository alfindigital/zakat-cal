import { formatRupiah } from "@/lib/zakat";
import { ACUAN } from "@/lib/acuan";

interface Props {
  nilai: number;
  satuan: string;
  /** true bila isian sekarang sudah sama dengan angka acuan. */
  aktif: boolean;
  onPakai: () => void;
  catatan: string;
}

/** Tombol sekali tekan untuk memakai angka BAZNAS, lengkap dengan tahunnya. */
export default function PakaiAcuan({ nilai, satuan, aktif, onPakai, catatan }: Props) {
  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={onPakai}
        aria-pressed={aktif}
        className={`min-h-11 w-full rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0 ${
          aktif ? "border-primary bg-primary/10 text-foreground" : "border-border hover:bg-muted text-foreground"
        }`}
      >
        {aktif ? "Memakai" : "Pakai"} angka BAZNAS {ACUAN.tahun}: {formatRupiah(nilai)} {satuan}
      </button>
      <p className="text-[11px] leading-snug text-muted-foreground">{catatan}</p>
    </div>
  );
}

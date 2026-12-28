import { useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { calcFidyah, formatRupiah, addHistory } from "@/lib/zakat";
import { generateZakatPdf } from "@/lib/pdf-generator";
import { track } from "@/lib/analytics";
import { formatNumberInput, parseFormattedNumber, formattedChange } from "@/lib/format";
import { handleRupiahPaste } from "@/lib/rupiah-paste";
import { ResultCard, MobilePdfFab } from "./MobileCalcChrome";
import { toast } from "sonner";
import { ACUAN, catatanAcuan } from "@/lib/acuan";
import PakaiAcuan from "@/components/PakaiAcuan";
import { focusFirstInvalid } from "@/lib/focus-invalid";
import { FieldError, ValidationSummary } from "@/components/ValidationHints";

interface Props {
  isActive: boolean;
  onCalculated: () => void;
  prefill?: Record<string, unknown>;
}

export default function ZakatFidyah({ isActive, onCalculated, prefill }: Props) {
  const [hari, setHari] = useState<string>(() => (prefill?.hari as string) ?? "");
  const [harga, setHarga] = useState<string>(() => (prefill?.harga as string) ?? "");
  const [attempted, setAttempted] = useState(false);


  const hariN = Number(hari) || 0;
  const hargaN = parseFormattedNumber(harga);
  const canCalc = hariN > 0 && hargaN > 0;

  const result = useMemo(() => (canCalc ? calcFidyah(hariN, hargaN) : null), [canCalc, hariN, hargaN]);

  const detailRows = result
    ? [
        { label: "Jumlah Hari", value: `${result.days} hari` },
        { label: "Nilai per Hari", value: formatRupiah(result.perDay) },
        { label: "Takaran", value: `±${result.kgPerDay} kg makanan pokok/hari` },
      ]
    : [];

  const fields = [
    { id: "fidyah-hari", label: "Jumlah Hari Ditinggalkan", invalid: hariN <= 0, message: "Isi jumlah hari puasa yang ditinggalkan." },
    { id: "fidyah-harga", label: "Nilai per Hari", invalid: hargaN <= 0, message: "Isi nominal fidyah per hari." },
  ];

  const handleSave = () => {
    setAttempted(true);
    if (focusFirstInvalid(fields)) return;
    if (!result) return;
    addHistory({ type: "Fidyah", amount: result.total, detail: detailRows, inputs: { hari, harga } });
    onCalculated();
    track("save", { type: "Fidyah" });
    toast.success("Tersimpan ke riwayat");
  };

  const handleDownload = () => {
    if (!result) return;
    track("download_pdf", { type: "Fidyah" });
    generateZakatPdf("Fidyah", detailRows, result.total, true).catch(() => toast.error("Gagal membuat PDF"));
  };

  return (
    <div className="space-y-3 sm:space-y-4">
      <p className="text-xs text-muted-foreground bg-muted/50 rounded-lg p-3 border border-border/60">
        Fidyah = denda bagi yang meninggalkan puasa Ramadhan dan tidak mampu menggantinya (mis. lansia, sakit menahun, ibu hamil/menyusui sesuai pendapat tertentu).
        Besarnya ±1 mud (<strong>±0,75 kg</strong>) makanan pokok per hari, atau senilai uang.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="fidyah-hari" className="text-sm">Jumlah Hari Ditinggalkan</Label>
          <Input id="fidyah-hari" type="text" inputMode="numeric" pattern="[0-9]*" placeholder="0"
            value={hari} onChange={(e) => setHari(e.target.value.replace(/\D/g, ""))}
            aria-invalid={attempted && fields[0].invalid}
            aria-describedby={attempted && fields[0].invalid ? "fidyah-hari-error" : undefined}
            className="h-11 sm:h-10 text-base" />
          {attempted && <FieldError id="fidyah-hari" message={fields[0].invalid ? fields[0].message : undefined} />}
        </div>
        <div className="space-y-2">
          <Label htmlFor="fidyah-harga" className="text-sm">Nilai per Hari (Rp)</Label>
          <Input id="fidyah-harga" type="text" inputMode="decimal" pattern="[0-9]*" placeholder="contoh 65.000"
            value={harga} onChange={(e) => formattedChange(e, setHarga, formatNumberInput)}
            onPaste={(e) => handleRupiahPaste(e, setHarga)}
            aria-invalid={attempted && fields[1].invalid}
            aria-describedby={attempted && fields[1].invalid ? "fidyah-harga-error" : undefined}
            className="h-11 sm:h-10 text-base" />
          <PakaiAcuan
            nilai={ACUAN.fidyahPerHari}
            satuan="per hari"
            aktif={hargaN === ACUAN.fidyahPerHari}
            onPakai={() => setHarga(formatNumberInput(String(ACUAN.fidyahPerHari)))}
            catatan={catatanAcuan()}
          />
          {attempted && <FieldError id="fidyah-harga" message={fields[1].invalid ? fields[1].message : undefined} />}
        </div>
      </div>
      <ValidationSummary fields={fields} visible={attempted} />
      <div className="space-y-1.5">
        <Button onClick={handleSave} className="w-full h-11 sm:h-10">
          Simpan ke Riwayat
        </Button>
        <p aria-live="polite" className="text-xs text-muted-foreground text-center">
          {canCalc ? "Perhitungan diperbarui otomatis di bawah." : "Isi jumlah hari & nilai per hari untuk melihat perhitungan otomatis."}
        </p>
      </div>
      <AnimatePresence>
        {result && (
          <ResultCard
            rows={detailRows}
            amount={result.total}
            amountLabel="Total Fidyah"
            isWajib
            statusLabel="Wajib Ditunaikan"
            onDownload={handleDownload}
            waType="Fidyah"
          />
        )}
      </AnimatePresence>
      <MobilePdfFab isActive={isActive} visible={!!result} onClick={handleDownload} />
    </div>
  );
}

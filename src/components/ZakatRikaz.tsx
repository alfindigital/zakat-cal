import { useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { calcZakatRikaz, formatRupiah, addHistory } from "@/lib/zakat";
import { generateZakatPdf } from "@/lib/pdf-generator";
import { track } from "@/lib/analytics";
import { formatNumberInput, parseFormattedNumber, formattedChange } from "@/lib/format";
import { handleRupiahPaste } from "@/lib/rupiah-paste";
import { ResultCard, MobilePdfFab } from "./MobileCalcChrome";
import { toast } from "sonner";
import { focusFirstInvalid } from "@/lib/focus-invalid";
import { FieldError, ValidationSummary } from "@/components/ValidationHints";

interface Props {
  isActive: boolean;
  onCalculated: () => void;
  prefill?: Record<string, unknown>;
}

export default function ZakatRikaz({ isActive, onCalculated, prefill }: Props) {
  const [nilai, setNilai] = useState<string>(() => (prefill?.nilai as string) ?? "");
  const [attempted, setAttempted] = useState(false);


  const nilaiN = parseFormattedNumber(nilai);
  const canCalc = nilaiN > 0;

  const result = useMemo(() => (canCalc ? calcZakatRikaz(nilaiN) : null), [canCalc, nilaiN]);

  const detailRows = result
    ? [
        { label: "Nilai Harta", value: formatRupiah(nilaiN) },
        { label: "Kadar", value: "20%" },
      ]
    : [];

  const fields = [
    { id: "rikaz-nilai", label: "Nilai Harta yang Ditemukan", invalid: nilaiN <= 0, message: "Isi nilai harta lebih dari 0." },
  ];

  const handleSave = () => {
    setAttempted(true);
    if (focusFirstInvalid(fields)) return;
    if (!result) return;
    addHistory({ type: "Rikaz", amount: result.zakatAmount, detail: detailRows, inputs: { nilai } });
    onCalculated();
    track("save", { type: "Rikaz" });
    toast.success("Tersimpan ke riwayat");
  };

  const handleDownload = () => {
    if (!result) return;
    track("download_pdf", { type: "Rikaz" });
    generateZakatPdf("Rikaz", [
      { label: "Nilai Harta Temuan", value: formatRupiah(nilaiN) },
      { label: "Kadar", value: "20% (tanpa nisab, tanpa haul)" },
    ], result.zakatAmount, result.isWajib).catch(() => toast.error("Gagal membuat PDF"));
  };

  return (
    <div className="space-y-3 sm:space-y-4">
      <p className="text-xs text-muted-foreground bg-muted/50 rounded-lg p-3 border border-border/60">
        Rikaz = harta terpendam / karun yang ditemukan. Wajib zakat <strong>20%</strong> langsung tanpa menunggu haul dan tanpa syarat nisab.
      </p>
      <div className="space-y-2">
        <Label htmlFor="rikaz-nilai" className="text-sm">Nilai Harta yang Ditemukan (Rp)</Label>
        <Input id="rikaz-nilai" type="text" inputMode="decimal" pattern="[0-9]*" placeholder="0"
          value={nilai} onChange={(e) => formattedChange(e, setNilai, formatNumberInput)}
          onPaste={(e) => handleRupiahPaste(e, setNilai)}
          aria-invalid={attempted && fields[0].invalid}
          aria-describedby={attempted && fields[0].invalid ? "rikaz-nilai-error" : undefined}
          className="h-11 sm:h-10 text-base" />
        {attempted && <FieldError id="rikaz-nilai" message={fields[0].invalid ? fields[0].message : undefined} />}
      </div>
      <ValidationSummary fields={fields} visible={attempted} />
      <div className="space-y-1.5">
        <Button onClick={handleSave} className="w-full h-11 sm:h-10">
          Simpan ke Riwayat
        </Button>
        <p aria-live="polite" className="text-xs text-muted-foreground text-center">
          {canCalc ? "Perhitungan diperbarui otomatis di bawah." : "Isi nilai harta untuk melihat perhitungan otomatis."}
        </p>
      </div>
      <AnimatePresence>
        {result && (
          <ResultCard
            rows={detailRows}
            amount={result.zakatAmount}
            amountLabel="Zakat yang Harus Dibayar"
            isWajib={result.isWajib}
            statusLabel={result.isWajib ? "Wajib Zakat" : "Belum Wajib"}
            onDownload={handleDownload}
            waType="Rikaz"
          />
        )}
      </AnimatePresence>
      <MobilePdfFab isActive={isActive} visible={!!result} onClick={handleDownload} />
    </div>
  );
}

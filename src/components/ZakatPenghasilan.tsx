import { useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { calcZakatPenghasilan, getNisab, formatRupiah, addHistory, type PeriodePenghasilan } from "@/lib/zakat";
import { ACUAN, acuanLewatTahun, catatanAcuan } from "@/lib/acuan";
import { generateZakatPdf } from "@/lib/pdf-generator";
import { teks, isianPenghasilan } from "@/lib/riwayat-lama";
import { track } from "@/lib/analytics";
import { formatNumberInput, parseFormattedNumber, formattedChange } from "@/lib/format";
import { handleRupiahPaste } from "@/lib/rupiah-paste";
import { ResultCard, MobilePdfFab } from "./MobileCalcChrome";
import { toast } from "sonner";
import { focusFirstInvalid } from "@/lib/focus-invalid";
import { FieldError, ValidationSummary } from "@/components/ValidationHints";

interface Props {
  goldPrice: number;
  isActive: boolean;
  onCalculated: () => void;
  prefill?: Record<string, unknown>;
}

type DasarNisab = "baznas" | "emas";

const itemClass =
  "flex-1 text-sm h-10 rounded-md data-[state=on]:bg-primary data-[state=on]:text-primary-foreground font-semibold";

export default function ZakatPenghasilan({ goldPrice, isActive, onCalculated, prefill }: Props) {
  const [awal] = useState(() => isianPenghasilan(prefill));
  const [periode, setPeriode] = useState<PeriodePenghasilan>(() => (awal.periode === "tahun" ? "tahun" : "bulan"));
  const [dasar, setDasar] = useState<DasarNisab>(() => (awal.dasar === "emas" ? "emas" : "baznas"));
  const [pokok, setPokok] = useState(() => teks(awal.pokok));
  const [lain, setLain] = useState(() => teks(awal.lain));
  const [potongan, setPotongan] = useState(() => teks(awal.potongan));
  const [attempted, setAttempted] = useState(false);

  const pokokN = parseFormattedNumber(pokok);
  const lainN = parseFormattedNumber(lain);
  const potonganN = parseFormattedNumber(potongan);
  const canCalc = pokokN + lainN > 0;

  const nisabEmasTahun = getNisab(goldPrice, "gold");
  const nisabTahun = dasar === "baznas" ? ACUAN.nisabPenghasilanTahun : nisabEmasTahun;
  const labelNisab = dasar === "baznas" ? `BAZNAS ${ACUAN.tahun}` : "85g emas murni";
  const kata = periode === "bulan" ? "sebulan" : "setahun";

  const result = useMemo(
    () => (canCalc ? calcZakatPenghasilan(periode, pokokN, lainN, potonganN, nisabTahun) : null),
    [canCalc, periode, pokokN, lainN, potonganN, nisabTahun],
  );

  const detailRows = result
    ? [
        { label: `Penghasilan ${kata}`, value: formatRupiah(result.bruto) },
        ...(potonganN > 0 ? [{ label: "Dikurangi", value: formatRupiah(potonganN) }] : []),
        { label: "Dasar Zakat", value: formatRupiah(result.dasar) },
        { label: `Nisab ${kata} (${labelNisab})`, value: formatRupiah(result.nisab) },
        { label: "Kadar", value: "2,5%" },
      ]
    : [];

  const fields = [
    {
      id: "gaji-pokok",
      label: `Penghasilan ${kata}`,
      invalid: !canCalc,
      message: "Isi gaji atau penghasilan lain.",
    },
  ];

  const handleSave = () => {
    setAttempted(true);
    if (focusFirstInvalid(fields)) return;
    if (!result) return;
    addHistory({
      type: "Penghasilan",
      amount: result.zakatAmount,
      detail: detailRows,
      inputs: { periode, dasar, pokok, lain, potongan },
    });
    onCalculated();
    track("save", { type: "Penghasilan" });
    toast.success("Tersimpan ke riwayat");
  };

  const handleDownload = () => {
    if (!result) return;
    track("download_pdf", { type: "Penghasilan" });
    generateZakatPdf("Penghasilan", detailRows, result.zakatAmount, result.isWajib).catch(() =>
      toast.error("Gagal membuat PDF"),
    );
  };

  const field = (id: string, label: string, value: string, set: (v: string) => void) => {
    const salah = id === fields[0].id && attempted && fields[0].invalid;
    return (
      <div className="space-y-2">
        <Label htmlFor={id} className="text-sm">{label}</Label>
        <Input
          id={id}
          type="text"
          inputMode="numeric"
          placeholder="0"
          value={value}
          onChange={(e) => formattedChange(e, set, formatNumberInput)}
          onPaste={(e) => handleRupiahPaste(e, set)}
          aria-invalid={salah || undefined}
          aria-describedby={salah ? `${id}-error` : undefined}
          className="h-11 sm:h-10 text-base"
        />
        {salah && <FieldError id={id} message={fields[0].message} />}
      </div>
    );
  };

  const hintBelum =
    periode === "bulan"
      ? `Belum mencapai nisab sebulan, ${formatRupiah(result?.nisab ?? 0)}. Kalau penghasilanmu naik turun, hitung juga jumlah setahun: menurut fatwa MUI No. 3 Tahun 2003, zakat tetap dikeluarkan jika penghasilan bersih setahun sudah cukup nisab.`
      : `Belum mencapai nisab setahun, ${formatRupiah(result?.nisab ?? 0)}.`;

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="space-y-2">
        <Label className="text-sm text-muted-foreground font-medium">Hitung Untuk</Label>
        <ToggleGroup
          type="single"
          value={periode}
          onValueChange={(v) => v && setPeriode(v as PeriodePenghasilan)}
          aria-label="Hitung untuk"
          className="w-full gap-0 rounded-lg border border-border/60 p-0.5"
        >
          <ToggleGroupItem value="bulan" className={itemClass}>Sebulan</ToggleGroupItem>
          <ToggleGroupItem value="tahun" className={itemClass}>Setahun</ToggleGroupItem>
        </ToggleGroup>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {field("gaji-pokok", `Gaji atau honor ${kata} (Rp)`, pokok, setPokok)}
        {field("gaji-lain", `Bonus dan penghasilan lain ${kata} (Rp)`, lain, setLain)}
      </div>

      <div className="space-y-1.5">
        {field("gaji-potongan", `Pengurang ${kata}, boleh dikosongkan (Rp)`, potongan, setPotongan)}
        <p className="text-[11px] leading-snug text-muted-foreground">
          BAZNAS menghitung dari penghasilan kotor, jadi biarkan kosong bila mengikuti BAZNAS. Sebagian ulama
          membolehkan dikurangi kebutuhan pokok atau cicilan yang jatuh tempo.
        </p>
      </div>

      <div className="space-y-2">
        <Label className="text-sm text-muted-foreground font-medium">Batas Wajib (Nisab)</Label>
        <ToggleGroup
          type="single"
          value={dasar}
          onValueChange={(v) => v && setDasar(v as DasarNisab)}
          aria-label="Batas wajib"
          className="w-full gap-0 rounded-lg border border-border/60 p-0.5"
        >
          <ToggleGroupItem value="baznas" className={itemClass}>BAZNAS {ACUAN.tahun}</ToggleGroupItem>
          <ToggleGroupItem value="emas" className={itemClass}>85g emas murni</ToggleGroupItem>
        </ToggleGroup>
        <p className="text-[11px] leading-snug text-muted-foreground" data-testid="catatan-nisab">
          {dasar === "baznas" ? (
            <>
              {formatRupiah(ACUAN.nisabPenghasilanBulan)} sebulan, dari harga 85 gram emas 14 karat (
              {ACUAN.skPenghasilan}).{" "}
              {acuanLewatTahun() && <strong className="text-foreground">{catatanAcuan()}</strong>}
            </>
          ) : (
            <>
              {formatRupiah(nisabEmasTahun / 12)} sebulan, dari harga emas murni hari ini. Batasnya lebih tinggi, jadi
              lebih sedikit orang yang terkena.
            </>
          )}
        </p>
      </div>

      <ValidationSummary fields={fields} visible={attempted} />

      <div className="space-y-1.5">
        <Button onClick={handleSave} className="w-full h-11 sm:h-10">
          Simpan ke Riwayat
        </Button>
        <p aria-live="polite" className="text-xs text-muted-foreground text-center">
          {canCalc ? "Perhitungan diperbarui otomatis di bawah." : "Isi penghasilan untuk melihat perhitungan otomatis."}
        </p>
      </div>

      <AnimatePresence>
        {result && (
          <ResultCard
            rows={detailRows}
            amount={result.zakatAmount}
            amountLabel={`Zakat Penghasilan ${periode === "bulan" ? "Sebulan" : "Setahun"}`}
            isWajib={result.isWajib}
            statusLabel={result.isWajib ? "Wajib Zakat" : "Belum Wajib"}
            notWajibHint={hintBelum}
            onDownload={handleDownload}
            waType="Penghasilan"
          />
        )}
      </AnimatePresence>

      <MobilePdfFab isActive={isActive} visible={!!result} onClick={handleDownload} />
    </div>
  );
}

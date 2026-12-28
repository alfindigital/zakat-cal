import { useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatRupiah, addHistory, roundZakat } from "@/lib/zakat";
import { useRoundUp } from "@/lib/round-context";
import {
  hitungTernak,
  hewanDipakai,
  nilaiPilihan,
  teksPilihan,
  HEWAN_ZAKAT,
  type HewanZakat,
  type LivestockType,
} from "@/lib/ternak";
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

const LABEL: Record<LivestockType, string> = {
  kambing: "Kambing / Domba",
  sapi: "Sapi / Kerbau",
  unta: "Unta",
};

const SEMUA_HEWAN = Object.keys(HEWAN_ZAKAT) as HewanZakat[];

/** Harga tersimpan sebagai "harga:tabi" dst. Isian "harga" dari versi lama
 * tidak dipakai lagi karena tidak jelas itu harga hewan yang mana. */
function hargaAwal(prefill?: Record<string, unknown>): Partial<Record<HewanZakat, string>> {
  const hasil: Partial<Record<HewanZakat, string>> = {};
  for (const h of SEMUA_HEWAN) {
    const v = prefill?.[`harga:${h}`];
    if (typeof v === "string") hasil[h] = v;
  }
  return hasil;
}

export default function ZakatPeternakan({ isActive, onCalculated, prefill }: Props) {
  const [type, setType] = useState<LivestockType>(() =>
    prefill?.type === "sapi" || prefill?.type === "unta" ? prefill.type : "kambing",
  );
  const [jumlah, setJumlah] = useState<string>(() => (prefill?.jumlah as string) ?? "");
  const [harga, setHarga] = useState(() => hargaAwal(prefill));
  const [pilih, setPilih] = useState<number>(() => (typeof prefill?.pilih === "number" ? prefill.pilih : 0));
  const [attempted, setAttempted] = useState(false);
  const roundUp = useRoundUp();

  const jumlahN = parseFormattedNumber(jumlah);
  const result = useMemo(() => (jumlahN > 0 ? hitungTernak(jumlahN, type) : null), [jumlahN, type]);

  const pilihan = result?.pilihan ?? [];
  const idx = pilih < pilihan.length ? pilih : 0;
  const terpilih = pilihan[idx];
  const hewan = terpilih ? hewanDipakai([terpilih]) : [];
  const hargaN = Object.fromEntries(hewan.map((h) => [h, parseFormattedNumber(harga[h] ?? "")])) as Partial<
    Record<HewanZakat, number>
  >;
  const nilai = terpilih ? nilaiPilihan(terpilih, hargaN) : null;
  const zakatHewan = terpilih ? teksPilihan(terpilih) : "";

  const detailRows = result
    ? [
        { label: "Jenis", value: LABEL[type] },
        { label: "Jumlah", value: `${jumlahN.toLocaleString("id-ID")} ekor` },
        { label: "Nisab Minimum", value: `${result.minNisab} ekor` },
        { label: "Zakat Wajib", value: result.isWajib ? zakatHewan : "Belum wajib" },
        ...hewan
          .filter((h) => (hargaN[h] ?? 0) > 0)
          .map((h) => ({ label: `Harga ${HEWAN_ZAKAT[h].nama}`, value: formatRupiah(hargaN[h]!) })),
      ]
    : [];

  const fields = [
    { id: "ternak-jumlah", label: "Jumlah ekor", invalid: jumlahN <= 0, message: "Isi jumlah ekor ternak." },
  ];
  const salah = (id: string) => (attempted ? fields.find((f) => f.id === id && f.invalid) : undefined);

  const handleSave = () => {
    setAttempted(true);
    if (focusFirstInvalid(fields)) return;
    if (!result) return;
    const inputs: Record<string, unknown> = { type, jumlah, pilih: idx };
    for (const h of hewan) inputs[`harga:${h}`] = harga[h] ?? "";
    addHistory({
      type: "Peternakan",
      amount: nilai ?? 0,
      hewan: result.isWajib && nilai === null ? zakatHewan : undefined,
      detail: detailRows,
      inputs,
    });
    onCalculated();
    track("save", { type: "Peternakan" });
    toast.success("Tersimpan ke riwayat");
  };

  const handleDownload = () => {
    if (!result) return;
    track("download_pdf", { type: "Peternakan" });
    generateZakatPdf(
      "Peternakan",
      detailRows,
      nilai ?? 0,
      result.isWajib,
      result.isWajib && nilai === null ? "berupa hewan di atas" : undefined,
    ).catch(() => toast.error("Gagal membuat PDF"));
  };

  return (
    <div className="space-y-3 sm:space-y-4">
      <p className="text-xs text-muted-foreground bg-muted/50 rounded-lg p-3 border border-border/60">
        Untuk ternak yang <strong>digembalakan</strong> dan sudah dimiliki setahun hijriah. Ternak yang dipelihara di
        kandang dihitung sebagai zakat perniagaan, menurut Peraturan Menteri Agama No. 52 Tahun 2014.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="ternak-jenis" className="text-sm">Jenis Hewan</Label>
          <Select
            value={type}
            onValueChange={(v) => {
              setType(v as LivestockType);
              setPilih(0);
            }}
          >
            <SelectTrigger id="ternak-jenis" className="h-11 sm:h-10 text-base"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="kambing">Kambing / Domba (nisab 40 ekor)</SelectItem>
              <SelectItem value="sapi">Sapi / Kerbau (nisab 30 ekor)</SelectItem>
              <SelectItem value="unta">Unta (nisab 5 ekor)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="ternak-jumlah" className="text-sm">Jumlah (ekor)</Label>
          <Input id="ternak-jumlah" type="text" inputMode="numeric" placeholder="0" maxLength={10}
            value={jumlah} onChange={(e) => formattedChange(e, setJumlah, formatNumberInput)}
            aria-invalid={!!salah("ternak-jumlah")}
            aria-describedby={salah("ternak-jumlah") ? "ternak-jumlah-error" : undefined}
            className="h-11 sm:h-10 text-base" />
          {attempted && <FieldError id="ternak-jumlah" message={salah("ternak-jumlah")?.message} />}
        </div>
      </div>

      {pilihan.length > 1 && (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Boleh pilih salah satu</legend>
          {pilihan.map((p, i) => (
            <label
              key={i}
              className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm ${
                i === idx ? "border-primary bg-primary/10" : "border-border"
              }`}
            >
              <input type="radio" name="ternak-pilihan" checked={i === idx} onChange={() => setPilih(i)} className="accent-primary" />
              {teksPilihan(p)}
            </label>
          ))}
        </fieldset>
      )}

      {type === "sapi" && hewan.length > 0 && (
        <p className="text-[11px] leading-snug text-muted-foreground">
          Umur dan pilihan sapi memakai tabel fikih klasik. Tabel Peraturan Menteri Agama No. 69 Tahun 2015 lebih
          ringkas, dan berhenti di 3 ekor untuk ternak lebih dari 120 ekor.
        </p>
      )}

      {hewan.length > 0 && (
        <div className="space-y-2">
          <div className="grid gap-4 sm:grid-cols-2">
            {hewan.map((h) => {
              const id = `ternak-harga-${h}`;
              const setPrice = (value: string) => setHarga((prices) => ({ ...prices, [h]: value }));
              return (
                <div key={h} className="space-y-2">
                  <Label htmlFor={id} className="text-sm">Harga 1 ekor {HEWAN_ZAKAT[h].nama} (Rp)</Label>
                  <Input id={id} type="text" inputMode="numeric" placeholder="0"
                    value={harga[h] ?? ""}
                    onChange={(e) => formattedChange(e, setPrice, formatNumberInput)}
                    onPaste={(e) => handleRupiahPaste(e, setPrice)}
                    className="h-11 sm:h-10 text-base" />
                  <p className="text-[11px] text-muted-foreground">{HEWAN_ZAKAT[h].umur}</p>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] leading-snug text-muted-foreground">
            Isi harga hewan yang dizakatkan, bukan harga ternakmu. Boleh dikosongkan bila zakatnya berupa hewan.
          </p>
        </div>
      )}

      <ValidationSummary fields={fields} visible={attempted} />
      <div className="space-y-1.5">
        <Button onClick={handleSave} className="w-full h-11 sm:h-10">
          Simpan ke Riwayat
        </Button>
        <p aria-live="polite" className="text-xs text-muted-foreground text-center">
          {result ? "Perhitungan diperbarui otomatis di bawah." : "Isi jumlah ternak untuk melihat perhitungan otomatis."}
        </p>
      </div>
      <AnimatePresence>
        {result && (
          <ResultCard
            rows={detailRows}
            amount={nilai ?? 0}
            amountText={result.isWajib ? (nilai === null ? zakatHewan : `${zakatHewan}, senilai ${formatRupiah(roundZakat(nilai, roundUp))}`) : undefined}
            amountLabel="Zakat Ternak"
            isWajib={result.isWajib}
            statusLabel={result.isWajib ? "Wajib Zakat" : "Belum Wajib"}
            notWajibHint={`Jumlah ternak belum mencapai nisab ${result.minNisab} ekor.`}
            onDownload={handleDownload}
            waType="Peternakan"
          />
        )}
      </AnimatePresence>
      <MobilePdfFab isActive={isActive} visible={!!result} onClick={handleDownload} />
    </div>
  );
}

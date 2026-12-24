import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw, Coins } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import HaulReminder from "@/components/HaulReminder";
import { teksSumberHarga } from "@/lib/harga";

import { toast } from "sonner";
import {
  fetchMetalPrices,
  bolehPerbaruiOtomatis,
  loadAutoUpdate,
  saveAutoUpdate,
  loadNisabType,
  saveNisabType,
  loadStoredPrices,
  saveStoredPrices,
  hargaWajar,
  loadRoundUp,
  saveRoundUp,
  getNisab,
  formatRupiah,
  type NisabType,
  type PriceSource,
} from "@/lib/zakat";
import { formattedChange, formatQuantityInput, parseQuantity, formatMetalPrice } from "@/lib/format";
import { useSeo, SITE_URL } from "@/lib/seo";

export default function Pengaturan() {
  useSeo({
    title: "Pengaturan — ZakatCal",
    description:
      "Atur standar nisab, harga emas/perak per gram, pembulatan zakat, dan pengingat haul di ZakatCal.",
    path: "/pengaturan",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: "Pengaturan ZakatCal",
      url: `${SITE_URL}/pengaturan`,
    },
  });

  const stored = loadStoredPrices();
  const [goldPrice, setGoldPrice] = useState(stored.gold);
  const [goldInput, setGoldInput] = useState(formatMetalPrice(stored.gold));
  const [goldError, setGoldError] = useState<string | null>(null);
  const [silverPrice, setSilverPrice] = useState(stored.silver);
  const [silverInput, setSilverInput] = useState(formatMetalPrice(stored.silver));
  const [silverError, setSilverError] = useState<string | null>(null);
  const [priceMeta, setPriceMeta] = useState<{ date: string; source: PriceSource }>({
    date: stored.date,
    source: stored.source,
  });
  const [nisabType, setNisabType] = useState<NisabType>(() => loadNisabType());
  const [autoUpdate, setAutoUpdate] = useState(() => loadAutoUpdate());
  const [roundUp, setRoundUp] = useState(() => loadRoundUp());
  const [refreshing, setRefreshing] = useState(false);

  /** Harga yang sedang diketik dan belum disimpan. */
  const draf = useRef<{ logam: NisabType; teks: string } | null>(null);

  const persistPrices = useCallback((gold: number, silver: number, source: PriceSource) => {
    saveStoredPrices(gold, silver, source);
    const m = loadStoredPrices();
    setPriceMeta({ date: m.date, source: m.source });
  }, []);

  const refreshGoldPrice = useCallback(async (silent = false) => {
    setRefreshing(true);
    try {
      const g = await fetchMetalPrices();
      // Pengguna bisa saja mengisi harga sendiri selagi harga online dimuat.
      if (silent && (!bolehPerbaruiOtomatis() || draf.current)) return;
      if (!g) {
        if (!silent) toast.error("Gagal memuat harga online", { description: "Isi manual bila perlu." });
      } else {
        draf.current = null;
        setGoldPrice(g.gold);
        setGoldInput(formatMetalPrice(g.gold));
        setGoldError(null);
        setSilverPrice(g.silver);
        setSilverInput(formatMetalPrice(g.silver));
        setSilverError(null);
        persistPrices(g.gold, g.silver, "online");
        if (!silent) {
          toast.success("Harga emas dan perak diperbarui", {
            description: `Emas Rp ${formatMetalPrice(g.gold)} / gram`,
          });
        }
      }
    } finally {
      setRefreshing(false);
    }
  }, [persistPrices]);

  // Perbarui harga saat dibuka, kecuali pengguna memakai harga sendiri.
  const autoFetchedRef = useRef(false);
  useEffect(() => {
    if (autoFetchedRef.current) return;
    autoFetchedRef.current = true;
    if (bolehPerbaruiOtomatis()) refreshGoldPrice(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Disimpan saat selesai mengetik, bukan per huruf. Kalau per huruf, angka
  // setengah jadi seperti "2" ikut tersimpan sebagai harga.
  const simpanDraf = useCallback(() => {
    const d = draf.current;
    if (!d) return;
    draf.current = null;
    const setError = d.logam === "gold" ? setGoldError : setSilverError;
    const angka = parseQuantity(d.teks);
    if (!hargaWajar(angka, d.logam)) {
      setError("Harga per gram ini tidak wajar, jadi tidak disimpan. Harga sebelumnya masih dipakai.");
      return;
    }
    setGoldError(null);
    setSilverError(null);
    // Baca ulang harga tersimpan: logam satunya bisa saja diubah di tab lain.
    const kini = loadStoredPrices();
    const gold = d.logam === "gold" ? angka : kini.gold;
    const silver = d.logam === "silver" ? angka : kini.silver;
    setGoldPrice(gold);
    setSilverPrice(silver);
    if (d.logam === "gold") setSilverInput(formatMetalPrice(silver));
    else setGoldInput(formatMetalPrice(gold));
    persistPrices(gold, silver, "manual");
  }, [persistPrices]);

  // Pindah halaman atau menutup tab tidak selalu memicu blur.
  useEffect(() => {
    window.addEventListener("pagehide", simpanDraf);
    return () => {
      window.removeEventListener("pagehide", simpanDraf);
      simpanDraf();
    };
  }, [simpanDraf]);

  const ketikHarga = (logam: NisabType, setInput: (v: string) => void) => ({
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      formattedChange(e, setInput, (v) => formatQuantityInput(v, 2));
      draf.current = { logam, teks: e.target.value };
    },
    onBlur: simpanDraf,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter") simpanDraf();
    },
  });

  const metalPrice = nisabType === "gold" ? goldPrice : silverPrice;
  const currentNisab = getNisab(metalPrice, nisabType);

  return (
    <main
      className="mx-auto w-full max-w-lg md:max-w-2xl px-4 py-4 sm:px-6 sm:py-6 md:px-10 lg:px-12 md:py-8 flex-1 space-y-4 sm:space-y-5 md:space-y-6"
      style={{ paddingBottom: "calc(5.5rem + env(safe-area-inset-bottom, 0px))" }}
    >
      <h1 className="sr-only">Pengaturan ZakatCal</h1>

      {/* Hero Nisab Card */}
      <div className="relative overflow-hidden rounded-3xl bg-primary p-6 text-primary-foreground shadow-xl shadow-primary/25">
          <div className="relative z-10">
            <div className="flex items-start justify-between">
              <p className="text-xs font-medium uppercase tracking-wider text-primary-foreground/95">
                Nisab saat ini
              </p>
              <Coins className="h-6 w-6 text-primary-foreground/40" />
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <h2 className="text-2xl font-bold tabular-nums sm:text-3xl">
                {formatRupiah(currentNisab)}
              </h2>
              <span className="text-sm font-light text-primary-foreground/95">
                / {nisabType === "gold" ? "85g emas" : "595g perak"}
              </span>
            </div>
            <p className="mt-2 text-xs font-medium uppercase tracking-tight text-primary-foreground/90">
              {nisabType === "gold" ? "Emas" : "Perak"} Rp {formatMetalPrice(metalPrice)}/gr
            </p>
          </div>
          <div className="absolute -right-8 -bottom-8 h-32 w-32 rounded-full bg-primary-foreground/10 blur-2xl" />
          <div className="absolute -left-8 -top-8 h-32 w-32 rounded-full bg-primary/30 blur-3xl" />
        </div>

        {/* Main Settings Container */}
        <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
          {/* Standar Nisab */}
          <div className="p-5 sm:p-6">
            <Label className="mb-4 block text-sm font-semibold text-card-foreground">
              Standar Nisab
            </Label>
            <ToggleGroup
              type="single"
              value={nisabType}
              onValueChange={(v) => {
                if (!v) return;
                setNisabType(v as NisabType);
                saveNisabType(v as NisabType);
              }}
              aria-label="Standar nisab"
              className="flex w-full gap-1 rounded-xl bg-muted p-1"
            >
              <ToggleGroupItem
                value="gold"
                className="flex-1 rounded-lg py-2.5 text-sm font-semibold transition-all data-[state=on]:bg-card data-[state=on]:text-primary data-[state=on]:shadow-sm"
              >
                Emas (85g)
              </ToggleGroupItem>
              <ToggleGroupItem
                value="silver"
                className="flex-1 rounded-lg py-2.5 text-sm font-medium text-muted-foreground transition-all hover:text-card-foreground data-[state=on]:bg-card data-[state=on]:text-primary data-[state=on]:shadow-sm"
              >
                Perak (595g)
              </ToggleGroupItem>
            </ToggleGroup>
            <p className="mt-2 text-xs text-muted-foreground">
              Dipakai di Zakat Maal. Aturan Kementerian Agama memakai emas 85 gram. Sebagian ulama memakai perak,
              yang batasnya jauh lebih rendah.
            </p>
          </div>

          {/* Harga Logam */}
          <div className="border-t border-border p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <Label className="text-sm font-semibold text-card-foreground">
                Harga Logam per Gram
                <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                  {teksSumberHarga(priceMeta)}
                  {priceMeta.source === "manual" && ". Tekan tombol di kanan untuk kembali ke harga dunia."}
                </span>
              </Label>
              <Button
                variant="outline"
                size="icon"
                onClick={() => refreshGoldPrice()}
                disabled={refreshing}
                aria-label="Perbarui harga emas dan perak"
                className="h-8 w-8 rounded-full border-primary/10 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
              </Button>
            </div>
            <div className="space-y-4">
              <div className="space-y-1">
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-medium text-muted-foreground">
                    Rp
                  </span>
                  <Input
                    id="gold-price"
                    type="text"
                    inputMode="decimal"
                    value={goldInput}
                    {...ketikHarga("gold", setGoldInput)}
                    aria-invalid={goldError ? true : undefined}
                    aria-describedby={goldError ? "gold-price-error" : undefined}
                    className="h-12 border-border bg-muted pl-12 pr-4 text-base font-medium text-card-foreground placeholder:text-muted-foreground transition-shadow focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25"
                    placeholder="2.140.000"
                  />
                  <Label
                    htmlFor="gold-price"
                    className="absolute -top-2 left-3 bg-card px-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground"
                  >
                    Harga Emas
                  </Label>
                </div>
                {goldError && (
                  <p id="gold-price-error" role="alert" className="text-xs text-destructive">
                    {goldError}
                  </p>
                )}
              </div>
              <div className="space-y-1">
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-medium text-muted-foreground">
                    Rp
                  </span>
                  <Input
                    id="silver-price"
                    type="text"
                    inputMode="decimal"
                    value={silverInput}
                    {...ketikHarga("silver", setSilverInput)}
                    aria-invalid={silverError ? true : undefined}
                    aria-describedby={silverError ? "silver-price-error" : undefined}
                    className="h-12 border-border bg-muted pl-12 pr-4 text-base font-medium text-card-foreground placeholder:text-muted-foreground transition-shadow focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25"
                    placeholder="24.800"
                  />
                  <Label
                    htmlFor="silver-price"
                    className="absolute -top-2 left-3 bg-card px-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground"
                  >
                    Harga Perak
                  </Label>
                </div>
                {silverError && (
                  <p id="silver-price-error" role="alert" className="text-xs text-destructive">
                    {silverError}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Harga otomatis */}
          <div className="border-t border-border p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <Label htmlFor="auto-switch" className="text-sm font-semibold text-card-foreground">
                  Perbarui Harga Otomatis
                </Label>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Ambil harga emas dan perak dunia saat aplikasi dibuka. Harga yang kamu isi sendiri tidak akan
                  ditimpa.
                </p>
              </div>
              <Switch
                id="auto-switch"
                checked={autoUpdate}
                onCheckedChange={(v) => {
                  setAutoUpdate(v);
                  saveAutoUpdate(v);
                  if (v && bolehPerbaruiOtomatis()) refreshGoldPrice(true);
                }}
              />
            </div>
          </div>

          {/* Pembulatan Zakat */}
          <div className="border-t border-border p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <Label htmlFor="roundup-switch" className="text-sm font-semibold text-card-foreground">
                  Pembulatan Zakat
                </Label>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Bulatkan zakat ke atas, ke kelipatan Rp 1.000
                </p>
              </div>
              <Switch
                id="roundup-switch"
                checked={roundUp}
                onCheckedChange={(v) => { setRoundUp(v); saveRoundUp(v); }}
              />
            </div>
          </div>

          {/* Pengingat Haul */}
          <div className="border-t border-border p-5 sm:p-6">
            <HaulReminder embedded />
          </div>
        </div>
    </main>
  );
}


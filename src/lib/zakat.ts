// Harga cadangan per gram (Rp) bila harga online gagal dan pengguna belum mengisi.
// Dari harga emas dan perak dunia serta kurs pada tanggal di bawah.
export const DEFAULT_GOLD_PRICE = 2_140_000;
export const DEFAULT_SILVER_PRICE = 24_800;
export const DEFAULT_PRICE_DATE = "24 Desember 2026";
const NISAB_GOLD_GRAMS = 85;
const NISAB_SILVER_GRAMS = 595;
const ZAKAT_RATE = 0.025;
const FITRAH_KG = 2.5;

export type NisabType = "gold" | "silver";

export function getNisabGrams(type: NisabType) {
  return type === "gold" ? NISAB_GOLD_GRAMS : NISAB_SILVER_GRAMS;
}

export const RICE_OPTIONS = [
  { label: "Beras Standar", pricePerKg: 16_000 },
  { label: "Beras Premium", pricePerKg: 22_000 },
];

// Generate a stable id even where crypto.randomUUID is unavailable
// (older browsers / insecure HTTP contexts).
export function uid(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    // fall through
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export type PriceSource = "manual" | "online" | "default";

export interface MetalPrices {
  gold: number;
  silver: number;
}

export interface StoredPrices {
  gold: number;
  silver: number;
  date: string;
  source: PriceSource;
}

const PRICE_KEY = "zakat-prices";

function todayId(): string {
  return new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

// Load user-persisted prices (manual override survives reloads). Falls back to
// sensible defaults when nothing is stored.
export function loadStoredPrices(): StoredPrices {
  const fallback: StoredPrices = {
    gold: DEFAULT_GOLD_PRICE,
    silver: DEFAULT_SILVER_PRICE,
    date: DEFAULT_PRICE_DATE,
    source: "default",
  };
  if (typeof localStorage === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(PRICE_KEY);
    if (!raw) return fallback;
    const p = JSON.parse(raw) as Partial<StoredPrices>;
    // Harga setengah ketik dari versi lama, misalnya Rp2 per gram, diganti
    // cadangan. Harga satunya yang masih sah tetap dipakai.
    const emasSah = hargaWajar(p.gold, "gold");
    const perakSah = hargaWajar(p.silver, "silver");
    if (!emasSah && !perakSah) return fallback;
    return {
      gold: emasSah ? p.gold! : DEFAULT_GOLD_PRICE,
      silver: perakSah ? p.silver! : DEFAULT_SILVER_PRICE,
      date: p.date || DEFAULT_PRICE_DATE,
      source: p.source || "manual",
    };
  } catch {
    return fallback;
  }
}

export function saveStoredPrices(gold: number, silver: number, source: PriceSource = "manual") {
  if (typeof localStorage === "undefined") return;
  const data: StoredPrices = { gold, silver, date: todayId(), source };
  try {
    localStorage.setItem(PRICE_KEY, JSON.stringify(data));
  } catch {
    // storage full / blocked — non-fatal
  }
}

export function hasStoredPrices(): boolean {
  if (typeof localStorage === "undefined") return false;
  try {
    return localStorage.getItem(PRICE_KEY) !== null;
  } catch {
    return false;
  }
}

const GRAM_PER_TROY_OUNCE = 31.1034768;
const FETCH_TIMEOUT_MS = 8_000;

async function ambilJson(url: string): Promise<Record<string, unknown> | null> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, { headers: { Accept: "application/json" }, signal: ctl.signal });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// Angka di luar rentang ini hampir pasti salah satuan, jadi dianggap gagal.
const RENTANG_HARGA = { gold: [200_000, 50_000_000], silver: [2_000, 2_000_000] } as const;
export function hargaWajar(n: unknown, logam: NisabType): n is number {
  const [min, max] = RENTANG_HARGA[logam];
  return typeof n === "number" && n >= min && n <= max;
}

/**
 * Harga emas dan perak dunia per gram dalam rupiah, atau null bila gagal.
 * Yang dikirim ke kedua layanan hanya permintaan harga, tanpa angka pengguna.
 */
export async function fetchMetalPrices(): Promise<MetalPrices | null> {
  const [emas, perak, kurs] = await Promise.all([
    ambilJson("https://api.gold-api.com/price/XAU"),
    ambilJson("https://api.gold-api.com/price/XAG"),
    ambilJson("https://api.exchangerate-api.com/v4/latest/USD"),
  ]);
  const idr = Number((kurs?.rates as Record<string, unknown> | undefined)?.IDR);
  const gold = Math.round((Number(emas?.price) * idr) / GRAM_PER_TROY_OUNCE);
  const silver = Math.round((Number(perak?.price) * idr) / GRAM_PER_TROY_OUNCE);
  if (!hargaWajar(gold, "gold") || !hargaWajar(silver, "silver")) return null;
  return { gold, silver };
}

/**
 * Harga boleh diperbarui diam-diam saat aplikasi dibuka hanya bila pengguna
 * tidak mematikannya dan tidak sedang memakai harga isian sendiri.
 */
export function bolehPerbaruiOtomatis(): boolean {
  return loadAutoUpdate() && loadStoredPrices().source !== "manual";
}

// ===== Standar nisab untuk Zakat Maal =====
const NISAB_TYPE_KEY = "zakat-nisab-type";
export function loadNisabType(): NisabType {
  try {
    return localStorage.getItem(NISAB_TYPE_KEY) === "silver" ? "silver" : "gold";
  } catch {
    return "gold";
  }
}
export function saveNisabType(t: NisabType) {
  try {
    localStorage.setItem(NISAB_TYPE_KEY, t);
  } catch {
    /* penyimpanan diblokir: pilihan hanya berlaku sampai halaman ditutup */
  }
}

// ===== Auto-update preference =====
const AUTO_UPDATE_KEY = "zakat-auto-update-gold";
export function loadAutoUpdate(): boolean {
  if (typeof localStorage === "undefined") return true;
  try {
    const v = localStorage.getItem(AUTO_UPDATE_KEY);
    return v === null ? true : v === "1";
  } catch {
    return true;
  }
}
export function saveAutoUpdate(on: boolean) {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(AUTO_UPDATE_KEY, on ? "1" : "0");
  } catch {
    /* ignore */
  }
}

export function getNisab(metalPrice: number, type: NisabType = "gold") {
  const grams = type === "gold" ? NISAB_GOLD_GRAMS : NISAB_SILVER_GRAMS;
  return grams * metalPrice;
}

export type PeriodePenghasilan = "bulan" | "tahun";

/**
 * Zakat penghasilan. Semua angka untuk satu periode yang sama (sebulan atau
 * setahun). `nisabTahunan` dibagi 12 untuk perhitungan bulanan.
 */
export function calcZakatPenghasilan(
  periode: PeriodePenghasilan,
  pokok: number,
  lain: number,
  potongan: number,
  nisabTahunan: number,
) {
  const bruto = Math.max(0, pokok) + Math.max(0, lain);
  const dasar = Math.max(0, bruto - Math.max(0, potongan));
  const nisab = periode === "bulan" ? nisabTahunan / 12 : nisabTahunan;
  const isWajib = dasar > 0 && dasar >= nisab;
  return { bruto, dasar, nisab, isWajib, zakatAmount: isWajib ? dasar * ZAKAT_RATE : 0 };
}

export function calcZakatMaal(
  tabungan: number,
  emasGram: number,
  perakGram: number,
  investasi: number,
  properti: number,
  hutang: number,
  goldPrice: number,
  silverPrice: number = DEFAULT_SILVER_PRICE,
  nisabType: NisabType = "gold"
) {
  const emasValue = emasGram * goldPrice;
  const perakValue = perakGram * silverPrice;
  const totalHarta = tabungan + emasValue + perakValue + investasi + properti;
  const hartaBersih = Math.max(0, totalHarta - hutang);
  const metalPrice = nisabType === "gold" ? goldPrice : silverPrice;
  const nisab = getNisab(metalPrice, nisabType);
  const nisabLabel = nisabType === "gold" ? "85g emas" : "595g perak";
  const isWajib = hartaBersih >= nisab;
  const zakatAmount = isWajib ? hartaBersih * ZAKAT_RATE : 0;
  return { totalHarta, hartaBersih, emasValue, perakValue, nisab, nisabLabel, isWajib, zakatAmount };
}

export function calcZakatFitrah(jumlahJiwa: number, riceIndex: number, customPricePerKg?: number) {
  const pricePerKg =
    typeof customPricePerKg === "number" && customPricePerKg > 0
      ? customPricePerKg
      : RICE_OPTIONS[riceIndex]?.pricePerKg ?? RICE_OPTIONS[0].pricePerKg;
  const perPerson = FITRAH_KG * pricePerKg;
  const total = perPerson * jumlahJiwa;
  return { perPerson, total, kg: FITRAH_KG, pricePerKg };
}

// Pay fitrah directly in cash (e.g. BAZNAS regional tariff) — flat Rp per jiwa.
export function calcZakatFitrahUang(jumlahJiwa: number, perJiwa: number) {
  const perPerson = Math.max(0, perJiwa);
  const total = perPerson * Math.max(0, jumlahJiwa);
  return { perPerson, total };
}

// ===== Fidyah (denda puasa yang ditinggalkan) =====
// 1 mud (~0,75 kg) makanan pokok per hari yang ditinggalkan. Banyak lembaga
// mematok nilai uang per hari. Default mengikuti takaran beras.
export const FIDYAH_KG_PER_DAY = 0.75;
export function calcFidyah(jumlahHari: number, hargaPerHari: number) {
  const days = Math.max(0, jumlahHari);
  const perDay = Math.max(0, hargaPerHari);
  const total = days * perDay;
  return { days, perDay, total, kgPerDay: FIDYAH_KG_PER_DAY };
}

// ===== Zakat Perniagaan / Tijarah =====
// Modal kerja + piutang lancar + stok dagang − hutang dagang jangka pendek
// Nisab: 85g emas. Kadar: 2.5%. Haul: 1 tahun.
export function calcZakatPerniagaan(
  modal: number,
  piutang: number,
  stok: number,
  hutangDagang: number,
  goldPrice: number,
) {
  const totalAset = modal + piutang + stok;
  const hartaBersih = Math.max(0, totalAset - hutangDagang);
  const nisab = NISAB_GOLD_GRAMS * goldPrice;
  const isWajib = hartaBersih >= nisab;
  const zakatAmount = isWajib ? hartaBersih * ZAKAT_RATE : 0;
  return { totalAset, hartaBersih, nisab, isWajib, zakatAmount };
}

// ===== Zakat Pertanian =====
// Nisab 653 kg gabah (PMA 52/2014 pasal 14). Pasal itu tidak menyebut beras.
// Padanan 524 kg beras diambil dari pasal 26 peraturan yang sama, tentang
// zakat pendapatan. Kadar 10% tadah hujan, 5% irigasi.
// Tidak ada haul: dibayar saat panen.
export type BentukPanen = "gabah" | "beras";
export const NISAB_PANEN_KG: Record<BentukPanen, number> = { gabah: 653, beras: 524 };
export type IrrigationType = "tadah_hujan" | "irigasi";
export function calcZakatPertanian(
  hasilPanenKg: number,
  hargaPerKg: number,
  irrigation: IrrigationType,
  bentuk: BentukPanen = "gabah",
) {
  const rate = irrigation === "tadah_hujan" ? 0.1 : 0.05;
  const nisabKg = NISAB_PANEN_KG[bentuk];
  const isWajib = hasilPanenKg >= nisabKg;
  const zakatKg = isWajib ? hasilPanenKg * rate : 0;
  const totalValue = hasilPanenKg * hargaPerKg;
  const zakatAmount = zakatKg * hargaPerKg;
  return { nisabKg, rate, isWajib, zakatKg, zakatAmount, totalValue };
}

// ===== Zakat Rikaz (Harta Temuan / Karun) =====
// Tanpa nisab, tanpa haul. Kadar: 20% (1/5).
export function calcZakatRikaz(nilaiHarta: number) {
  const rate = 0.2;
  const isWajib = nilaiHarta > 0;
  const zakatAmount = nilaiHarta * rate;
  return { rate, isWajib, zakatAmount };
}

// ===== Zakat Ma'din (Hasil Tambang) =====
// Nisab 85g emas, kadar 2,5% (PMA 52/2014 pasal 21). Waktunya berbeda: pasal
// 22 menulis setelah haul, jumhur ulama saat hasil diperoleh.
export function calcZakatMadin(nilaiHasilTambang: number, goldPrice: number) {
  const nisab = NISAB_GOLD_GRAMS * goldPrice;
  const isWajib = nilaiHasilTambang >= nisab;
  const zakatAmount = isWajib ? nilaiHasilTambang * ZAKAT_RATE : 0;
  return { nisab, isWajib, zakatAmount };
}

export type ZakatType =
  | "Penghasilan"
  | "Maal"
  | "Fitrah"
  | "Perniagaan"
  | "Pertanian"
  | "Peternakan"
  | "Rikaz"
  | "Madin"
  | "Fidyah";

export interface HistoryDetailRow {
  label: string;
  value: string;
}

export interface ZakatHistory {
  id: string;
  date: string;
  type: ZakatType;
  amount: number;
  /** Zakat ternak yang disimpan tanpa harga, misalnya "1 ekor kambing". */
  hewan?: string;
  /** Optional snapshot of the calculation breakdown, for re-export / review. */
  detail?: HistoryDetailRow[];
  /** Optional user-supplied note/label. */
  label?: string;
  /**
   * Optional raw input snapshot so the calculator can be re-opened with the
   * previous values pre-filled ("edit ulang"). Shape is per-calculator; keep
   * to serialisable primitives (string/number/boolean).
   */
  inputs?: Record<string, unknown>;
  /** ISO timestamp used for date-range filtering (newer entries). */
  createdAt?: string;
}

const ID_MONTHS: Record<string, number> = {
  Januari: 0,
  Februari: 1,
  Maret: 2,
  April: 3,
  Mei: 4,
  Juni: 5,
  Juli: 6,
  Agustus: 7,
  September: 8,
  Oktober: 9,
  November: 10,
  Desember: 11,
};

/**
 * Extract a usable Date from a history entry. Prefer the ISO `createdAt`
 * field; fall back to parsing the Indonesian locale `date` string for
 * backwards compatibility with older entries.
 */
export function historyItemDate(item: ZakatHistory): Date {
  if (item.createdAt) {
    const d = new Date(item.createdAt);
    if (!Number.isNaN(d.getTime())) return d;
  }
  // Parse "26 Juli 2026" produced by toLocaleDateString("id-ID", ...).
  const parts = item.date.split(" ");
  if (parts.length === 3) {
    const day = parseInt(parts[0], 10);
    const month = ID_MONTHS[parts[1]];
    const year = parseInt(parts[2], 10);
    if (!Number.isNaN(day) && month !== undefined && !Number.isNaN(year)) {
      return new Date(year, month, day);
    }
  }
  return new Date(0);
}

/** Yang ditampilkan di riwayat: hewan bila tanpa harga, selain itu rupiah. */
export const teksZakat = (h: Pick<ZakatHistory, "amount" | "hewan">) => h.hewan ?? formatRupiah(h.amount);

const STORAGE_KEY = "zakat-history";
const HISTORY_EVENT = "zakat-history-changed";

function emitHistoryChange() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(HISTORY_EVENT));
}

/**
 * Subscribe to history changes from this tab (custom event) AND other tabs (storage event).
 * Returns an unsubscribe function.
 */
export function subscribeHistory(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY || e.key === null) cb();
  };
  const onLocal = () => cb();
  window.addEventListener("storage", onStorage);
  window.addEventListener(HISTORY_EVENT, onLocal);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(HISTORY_EVENT, onLocal);
  };
}

export function getHistory(): ZakatHistory[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

export function addHistory(entry: Omit<ZakatHistory, "id" | "date" | "createdAt">) {
  const history = getHistory();
  const now = new Date();
  history.unshift({
    ...entry,
    amount: roundZakat(entry.amount),
    id: uid(),
    date: now.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }),
    createdAt: now.toISOString(),
  });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(0, 50)));
  emitHistoryChange();
}


// Replace the whole history list (used by Import). Newest-first invariant kept.
export function importHistory(items: ZakatHistory[], mode: "merge" | "replace" = "merge") {
  if (!Array.isArray(items)) return;
  const sanitized: ZakatHistory[] = items
    .filter((i) => i && typeof i.amount === "number" && typeof i.type === "string")
    .map((i) => ({
      id: typeof i.id === "string" && i.id ? i.id : uid(),
      date: typeof i.date === "string" ? i.date : todayId(),
      type: i.type,
      amount: i.amount,
      hewan: typeof i.hewan === "string" ? i.hewan : undefined,
      detail: Array.isArray(i.detail) ? i.detail : undefined,
      label: typeof i.label === "string" ? i.label : undefined,
      inputs: i.inputs && typeof i.inputs === "object" ? i.inputs : undefined,
      createdAt: typeof i.createdAt === "string" ? i.createdAt : undefined,
    }));
  let merged: ZakatHistory[] = sanitized;
  if (mode === "merge") {
    const current = getHistory();
    const seen = new Set(current.map((c) => c.id));
    merged = [...sanitized.filter((s) => !seen.has(s.id)), ...current];
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(merged.slice(0, 50)));
  emitHistoryChange();
}

export function removeHistory(id: string) {
  const history = getHistory().filter((h) => h.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  emitHistoryChange();
}

/** Delete several entries at once (bulk selection). Returns how many were removed. */
export function removeHistoryMany(ids: string[]): number {
  const set = new Set(ids);
  const history = getHistory();
  const next = history.filter((h) => !set.has(h.id));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  emitHistoryChange();
  return history.length - next.length;
}


/**
 * Re-insert a previously removed entry (Undo).
 * Uses anchor ids to find the correct slot even if the list mutated since removal:
 *   1. Insert AFTER `predecessorId` if it still exists.
 *   2. Otherwise insert BEFORE `successorId` if it still exists.
 *   3. Otherwise fall back to the clamped original index.
 */
export function restoreHistory(
  entry: ZakatHistory,
  fallbackIndex: number,
  anchors?: { predecessorId?: string | null; successorId?: string | null },
) {
  const history = getHistory();
  if (history.some((h) => h.id === entry.id)) return; // already present

  let idx = -1;
  if (anchors?.predecessorId) {
    const pIdx = history.findIndex((h) => h.id === anchors.predecessorId);
    if (pIdx !== -1) idx = pIdx + 1;
  }
  if (idx === -1 && anchors?.successorId) {
    const sIdx = history.findIndex((h) => h.id === anchors.successorId);
    if (sIdx !== -1) idx = sIdx;
  }
  if (idx === -1) idx = Math.max(0, Math.min(fallbackIndex, history.length));

  history.splice(idx, 0, entry);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(0, 50)));
  emitHistoryChange();
}

export function clearHistory() {
  localStorage.removeItem(STORAGE_KEY);
  emitHistoryChange();
}

/**
 * Restore a previously cleared list (Undo "Hapus Semua").
 * Merges with any items added after the clear so we don't drop new work.
 * New items are placed at the top (newest-first invariant), snapshot follows.
 */
export function restoreAllHistory(items: ZakatHistory[]) {
  if (!items?.length) return;
  const current = getHistory();
  const snapshotIds = new Set(items.map((i) => i.id));
  const additions = current.filter((c) => !snapshotIds.has(c.id));
  const merged = [...additions, ...items];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(merged.slice(0, 50)));
  emitHistoryChange();
}




export function formatRupiah(n: number) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n);
}

// ===== Pembulatan ihtiyat (kehati-hatian) =====
// Optional: round the final zakat amount UP to the nearest Rp 1.000.
const ROUNDUP_KEY = "zakat-roundup";

export function loadRoundUp(): boolean {
  if (typeof localStorage === "undefined") return true;
  try {
    const v = localStorage.getItem(ROUNDUP_KEY);
    return v === null ? true : v === "1";
  } catch {
    return true;
  }
}

export function saveRoundUp(on: boolean) {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(ROUNDUP_KEY, on ? "1" : "0");
  } catch {
    /* ignore */
  }
}

export function roundZakat(amount: number, on = loadRoundUp()): number {
  if (!on || amount <= 0) return amount;
  return Math.ceil(amount / 1000) * 1000;
}

// ===== LocalStorage schema versioning =====
// Bumped whenever the on-disk shape of any zakat-* key changes so we can run
// future migrations safely. `migrateStorage` is idempotent and cheap; safe to
// call on every app mount.
export const SCHEMA_VERSION = 1;
const SCHEMA_KEY = "zakat-schema-version";

export function migrateStorage(): number {
  if (typeof localStorage === "undefined") return SCHEMA_VERSION;
  try {
    const raw = localStorage.getItem(SCHEMA_KEY);
    const current = raw ? Number(raw) : 0;
    if (current === SCHEMA_VERSION) return current;
    // v0 -> v1: no destructive change; just stamp the version so future
    // migrations know the baseline shape.
    localStorage.setItem(SCHEMA_KEY, String(SCHEMA_VERSION));
    return SCHEMA_VERSION;
  } catch {
    return SCHEMA_VERSION;
  }
}

// ===== Shareable result deep-links =====
// Disimpan di belakang tanda # supaya nominalnya tidak ikut terkirim ke server
// saat tautan dibuka. Tautan lama yang memakai `?share=` tetap terbaca.
export interface SharedResult {
  type: ZakatType;
  amount: number;
  label?: string;
}

export function encodeSharedResult(r: SharedResult): string {
  const payload = { t: r.type, a: Math.round(r.amount), l: r.label };
  try {
    // btoa is safe for our ASCII-only JSON payload here.
    return btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
  } catch {
    return "";
  }
}

export function decodeSharedResult(token: string): SharedResult | null {
  if (!token) return null;
  try {
    const json = decodeURIComponent(escape(atob(token)));
    const p = JSON.parse(json);
    if (!p || typeof p.t !== "string" || typeof p.a !== "number") return null;
    return { type: p.t as ZakatType, amount: p.a, label: typeof p.l === "string" ? p.l : undefined };
  } catch {
    return null;
  }
}

export function buildShareUrl(base: string, r: SharedResult): string {
  const polos = base.split(/[?#]/)[0];
  const token = encodeSharedResult(r);
  return token ? `${polos}#share=${encodeURIComponent(token)}` : polos;
}

/** Ambil token dari alamat, baik bentuk baru (#share=) maupun lama (?share=). */
export function readShareToken(search: string, hash: string): string | null {
  return (
    new URLSearchParams(hash.replace(/^#/, "")).get("share") ?? new URLSearchParams(search).get("share")
  );
}

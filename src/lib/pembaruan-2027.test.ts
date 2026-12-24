import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  bolehPerbaruiOtomatis,
  buildShareUrl,
  calcZakatPenghasilan,
  calcZakatPertanian,
  decodeSharedResult,
  DEFAULT_GOLD_PRICE,
  DEFAULT_PRICE_DATE,
  addHistory,
  fetchMetalPrices,
  getHistory,
  importHistory,
  teksZakat,
  loadNisabType,
  loadStoredPrices,
  readShareToken,
  saveAutoUpdate,
  saveNisabType,
  saveStoredPrices,
} from "./zakat";
import { ACUAN, acuanLewatTahun, angkaRibuan, catatanAcuan } from "./acuan";
import { isianPenghasilan } from "./riwayat-lama";
import { parseFormattedNumber } from "./format";
import indexHtml from "../../index.html?raw";
import llms from "../../public/llms.txt?raw";
import readme from "../../README.md?raw";
import { getIdulFitriInfo } from "./ramadhan";
import { ALL_PAGES, SITE_URL, labelForZakatType } from "./seo";

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe("Zakat penghasilan", () => {
  const NISAB = ACUAN.nisabPenghasilanTahun;

  it("angka BAZNAS 2026 sebulan dan setahun saling cocok", () => {
    expect(ACUAN.nisabPenghasilanBulan).toBe(7_640_144);
    expect(ACUAN.nisabPenghasilanBulan * 12).toBe(NISAB);
  });
  it("gaji sebulan tepat di nisab sudah wajib, Rp1 di bawahnya belum", () => {
    expect(calcZakatPenghasilan("bulan", 7_640_144, 0, 0, NISAB)).toMatchObject({ isWajib: true, zakatAmount: 191_003.6 });
    expect(calcZakatPenghasilan("bulan", 7_640_143, 0, 0, NISAB)).toMatchObject({ isWajib: false, zakatAmount: 0 });
  });
  it("gaji Rp10 juta ditambah bonus Rp2 juta: zakat Rp300 ribu", () => {
    const r = calcZakatPenghasilan("bulan", 10_000_000, 2_000_000, 0, NISAB);
    expect(r.bruto).toBe(12_000_000);
    expect(r.zakatAmount).toBe(300_000);
  });
  it("pengurang menurunkan dasar zakat dan tidak bisa membuatnya minus", () => {
    expect(calcZakatPenghasilan("bulan", 10_000_000, 0, 1_000_000, NISAB).zakatAmount).toBe(225_000);
    expect(calcZakatPenghasilan("bulan", 5_000_000, 0, 9_000_000, NISAB)).toMatchObject({ dasar: 0, isWajib: false });
  });
  it("setahun dibandingkan dengan nisab setahun", () => {
    expect(calcZakatPenghasilan("tahun", NISAB, 0, 0, NISAB).isWajib).toBe(true);
    expect(calcZakatPenghasilan("tahun", 7_640_144, 0, 0, NISAB).isWajib).toBe(false);
  });
  it("isian kosong tidak pernah wajib, walau nisabnya nol", () => {
    expect(calcZakatPenghasilan("bulan", 0, 0, 0, 0).isWajib).toBe(false);
  });
});

describe("Zakat pertanian: gabah dan beras", () => {
  it("nisab gabah 653 kg, beras 524 kg", () => {
    expect(calcZakatPertanian(600, 7_000, "irigasi").isWajib).toBe(false);
    expect(calcZakatPertanian(600, 14_000, "irigasi", "beras")).toMatchObject({ isWajib: true, nisabKg: 524, zakatKg: 30 });
    expect(calcZakatPertanian(523.9, 14_000, "irigasi", "beras").isWajib).toBe(false);
  });
});

describe("Harga logam", () => {
  const jawab = (peta: Record<string, unknown>) =>
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      const kunci = Object.keys(peta).find((k) => url.includes(k));
      if (!kunci) throw new Error("putus");
      return { ok: true, json: async () => peta[kunci] };
    }));

  it("mengubah harga dunia per troy ons menjadi rupiah per gram", async () => {
    jawab({ XAU: { price: 3110.34768 }, XAG: { price: 31.1034768 }, USD: { rates: { IDR: 18_000 } } });
    expect(await fetchMetalPrices()).toEqual({ gold: 1_800_000, silver: 18_000 });
  });
  it("null bila salah satu layanan gagal atau angkanya tidak wajar", async () => {
    jawab({ XAU: { price: 3000 }, USD: { rates: { IDR: 18_000 } } });
    expect(await fetchMetalPrices()).toBeNull();
    jawab({ XAU: { price: 3000 }, XAG: { price: 40 }, USD: { rates: { IDR: 1 } } });
    expect(await fetchMetalPrices()).toBeNull();
    jawab({ XAU: {}, XAG: {}, USD: {} });
    expect(await fetchMetalPrices()).toBeNull();
  });
  it("harga isian sendiri tidak boleh ditimpa otomatis", () => {
    expect(bolehPerbaruiOtomatis()).toBe(true);
    saveStoredPrices(2_440_000, 25_000, "manual");
    expect(bolehPerbaruiOtomatis()).toBe(false);
    saveStoredPrices(2_140_000, 25_000, "online");
    expect(bolehPerbaruiOtomatis()).toBe(true);
    saveAutoUpdate(false);
    expect(bolehPerbaruiOtomatis()).toBe(false);
  });
  it("harga cadangan memakai tanggalnya sendiri, bukan tanggal hari ini", () => {
    expect(loadStoredPrices()).toMatchObject({ gold: DEFAULT_GOLD_PRICE, date: DEFAULT_PRICE_DATE, source: "default" });
  });
});

describe("Standar nisab", () => {
  it("pilihan perak tersimpan", () => {
    expect(loadNisabType()).toBe("gold");
    saveNisabType("silver");
    expect(loadNisabType()).toBe("silver");
  });
});

describe("Tautan bagikan", () => {
  const url = buildShareUrl("https://zakat.example.com/zakat-penghasilan?utm=x#lama", {
    type: "Penghasilan",
    amount: 300_000,
    label: "Zakat Penghasilan Sebulan",
  });
  it("nominal hanya ada di belakang tanda #, yang tidak dikirim ke server", () => {
    const u = new URL(url);
    expect(u.search).toBe("");
    expect(u.pathname).toBe("/zakat-penghasilan");
    expect(decodeSharedResult(readShareToken(u.search, u.hash)!)).toEqual({
      type: "Penghasilan",
      amount: 300_000,
      label: "Zakat Penghasilan Sebulan",
    });
  });
  it("tautan lama ?share= tetap terbaca", () => {
    const token = readShareToken("", new URL(url).hash)!;
    expect(readShareToken(`?share=${encodeURIComponent(token)}`, "")).toBe(token);
    expect(readShareToken("", "")).toBeNull();
  });
});

describe("Acuan tahunan", () => {
  it("mengingatkan begitu tahun berganti", () => {
    expect(acuanLewatTahun(new Date(2026, 11, 31))).toBe(false);
    expect(acuanLewatTahun(new Date(2027, 0, 1))).toBe(true);
    expect(catatanAcuan(new Date(2027, 0, 18))).toContain("Angka tahun 2027 belum masuk");
  });
});

describe("Perkiraan Idul Fitri", () => {
  it("dari 18 Januari 2027: 9 Maret 2027, 1448 H", () => {
    const r = getIdulFitriInfo(new Date(2027, 0, 18))!;
    expect([r.target.getFullYear(), r.target.getMonth(), r.target.getDate()]).toEqual([2027, 2, 9]);
    expect(r).toMatchObject({ daysLeft: 50, hijriYear: 1448, inRamadhan: false });
  });
  it("sesudah lebaran menunjuk tahun hijriah berikutnya", () => {
    const r = getIdulFitriInfo(new Date(2027, 2, 20))!;
    expect(r.hijriYear).toBe(1449);
    expect(r.daysLeft).toBeGreaterThan(300);
  });
});

describe("Halaman", () => {
  it("zakat penghasilan punya halaman dan nama sendiri", () => {
    expect(ALL_PAGES.map((p) => p.slug)).toContain("zakat-penghasilan");
    expect(labelForZakatType("Penghasilan")).toBe("Penghasilan");
  });
  it("alamat situs bukan contoh kosong", () => expect(SITE_URL).not.toContain("YOUR_DOMAIN"));
});

describe("Berkas statis ikut angka acuan", () => {
  it.each([["index.html", indexHtml], ["public/llms.txt", llms], ["README.md", readme]])("%s memuat nisab penghasilan yang berlaku", (_, isi) => {
    const nominal = isi.match(/Rp\s?\d{1,3}(?:\.\d{3}){2,}(?= per (?:bulan|tahun))/g) ?? [];
    expect(nominal.length).toBeGreaterThan(0);
    const sah = [ACUAN.nisabPenghasilanBulan, ACUAN.nisabPenghasilanTahun].map((n) => `Rp${angkaRibuan(n)}`);
    for (const n of nominal) expect(sah).toContain(n);
    expect(isi).toContain(String(ACUAN.tahun));
  });
});

describe("Riwayat penghasilan versi lama", () => {
  it("jumlah setahunnya sama dengan hitungan versi lama", () => {
    // Versi lama: 12 jt x 12 + bonus setahun 3 jt - 1 jt x 12 = 135 jt.
    const awal = isianPenghasilan({ monthly: "12.000.000", bonus: "3.000.000", method: "netto", deduction: "1.000.000" });
    expect(awal).toMatchObject({ periode: "tahun", dasar: "emas", pokok: "144.000.000", lain: "3.000.000", potongan: "12.000.000" });
    const n = (k: string) => parseFormattedNumber(awal[k] as string);
    expect(calcZakatPenghasilan("tahun", n("pokok"), n("lain"), n("potongan"), 1).dasar).toBe(135_000_000);
  });
  it("metode bruto mengabaikan pengurang, isian baru tidak diubah", () => {
    expect(isianPenghasilan({ monthly: "5.000.000", bonus: "", method: "bruto", deduction: "1.000.000" }).potongan).toBe("");
    const baru = { periode: "bulan", pokok: "10.000.000" };
    expect(isianPenghasilan(baru)).toBe(baru);
    expect(isianPenghasilan()).toEqual({});
  });
});

describe("Harga setengah ketik", () => {
  it("harga Rp2 per gram dari versi lama tidak pernah dipakai", () => {
    saveStoredPrices(2, 24_800, "manual");
    expect(loadStoredPrices()).toMatchObject({ gold: DEFAULT_GOLD_PRICE, silver: 24_800 });
    expect(bolehPerbaruiOtomatis()).toBe(false);
    saveStoredPrices(2, 3, "manual");
    expect(bolehPerbaruiOtomatis()).toBe(true);
  });
  it("satu harga rusak tidak membuang harga lain yang diisi sendiri", () => {
    saveStoredPrices(2_500_000, 2, "manual");
    expect(loadStoredPrices()).toMatchObject({ gold: 2_500_000, silver: 24_800, source: "manual" });
  });
});

describe("Riwayat ternak tanpa harga", () => {
  it("menampilkan hewannya, juga setelah cadangan dipulihkan", () => {
    addHistory({ type: "Peternakan", amount: 0, hewan: "1 ekor kambing" });
    const cadangan = getHistory();
    expect(teksZakat(cadangan[0])).toBe("1 ekor kambing");
    localStorage.clear();
    importHistory(cadangan, "replace");
    expect(teksZakat(getHistory()[0])).toBe("1 ekor kambing");
  });
});

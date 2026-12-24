import { describe, it, expect } from "vitest";
import {
  calcZakatPenghasilan,
  calcZakatMaal,
  calcZakatPerniagaan,
  calcZakatPertanian,
  calcZakatRikaz,
  calcZakatMadin,
  calcZakatFitrah,
  getNisab,
  DEFAULT_SILVER_PRICE,
  RICE_OPTIONS,
} from "./zakat";

const GOLD = 1_000_000; // nisab 85g = 85.000.000
const NISAB = 85 * GOLD;

describe("Pembulatan & presisi — kasus batas nisab", () => {
  it("Penghasilan: 1 rupiah di bawah nisab → tidak wajib", () => {
    const r = calcZakatPenghasilan("tahun", NISAB - 1, 0, 0, NISAB);
    expect(r.dasar).toBeLessThan(NISAB);
    expect(r.isWajib).toBe(false);
    expect(r.zakatAmount).toBe(0);
  });

  it("Penghasilan: tepat di nisab → wajib dan zakat = 2.5% (presisi 6 desimal)", () => {
    const r = calcZakatPenghasilan("tahun", NISAB, 0, 0, NISAB);
    expect(r.isWajib).toBe(true);
    expect(r.zakatAmount).toBeCloseTo(NISAB * 0.025, 6);
  });

  it("Maal: harta = nisab + 0.0001 → tetap wajib (batas desimal)", () => {
    const r = calcZakatMaal(NISAB + 0.0001, 0, 0, 0, 0, 0, GOLD);
    expect(r.isWajib).toBe(true);
    expect(r.zakatAmount).toBeCloseTo((NISAB + 0.0001) * 0.025, 6);
  });

  it("Perniagaan: hutang menyebabkan tepat di nisab", () => {
    const r = calcZakatPerniagaan(NISAB + 1_000_000, 0, 0, 1_000_000, GOLD);
    expect(r.hartaBersih).toBe(NISAB);
    expect(r.isWajib).toBe(true);
    expect(r.zakatAmount).toBeCloseTo(NISAB * 0.025, 6);
  });

  it("Madin: 1 rupiah di bawah nisab → tidak wajib", () => {
    const r = calcZakatMadin(NISAB - 1, GOLD);
    expect(r.isWajib).toBe(false);
    expect(r.zakatAmount).toBe(0);
  });
});

describe("Pembagian gram emas — presisi pecahan", () => {
  it("getNisab konsisten untuk harga pecahan", () => {
    const price = 1_234_567.89;
    expect(getNisab(price, "gold")).toBeCloseTo(85 * price, 6);
    expect(getNisab(price, "silver")).toBeCloseTo(595 * price, 6);
  });

  it("Maal: gram emas pecahan (12.345g) menghasilkan emasValue yang konsisten", () => {
    const r = calcZakatMaal(0, 12.345, 0, 0, 0, 0, GOLD);
    expect(r.emasValue).toBeCloseTo(12.345 * GOLD, 6);
    expect(r.totalHarta).toBeCloseTo(12.345 * GOLD, 6);
  });

  it("Maal: emas+perak akumulasi presisi (0.1 + 0.2 problem)", () => {
    const r = calcZakatMaal(0, 0.1, 0.2, 0, 0, 0, GOLD, DEFAULT_SILVER_PRICE);
    expect(r.emasValue).toBeCloseTo(0.1 * GOLD, 6);
    expect(r.perakValue).toBeCloseTo(0.2 * DEFAULT_SILVER_PRICE, 6);
    expect(r.totalHarta).toBeCloseTo(0.1 * GOLD + 0.2 * DEFAULT_SILVER_PRICE, 6);
  });
});

describe("Persentase rate — konsistensi 2.5%, 5%, 10%, 20%", () => {
  it("2.5% identik antara Maal, Penghasilan, Perniagaan, Madin untuk nilai sama", () => {
    const v = 200_000_000;
    const a = calcZakatMaal(v, 0, 0, 0, 0, 0, GOLD).zakatAmount;
    const b = calcZakatPenghasilan("tahun", v, 0, 0, NISAB).zakatAmount;
    const c = calcZakatPerniagaan(v, 0, 0, 0, GOLD).zakatAmount;
    const d = calcZakatMadin(v, GOLD).zakatAmount;
    expect(a).toBeCloseTo(b, 6);
    expect(b).toBeCloseTo(c, 6);
    expect(c).toBeCloseTo(d, 6);
    expect(a).toBeCloseTo(v * 0.025, 6);
  });

  it("Pertanian 5% vs 10% menghasilkan rasio tepat 2x", () => {
    const a = calcZakatPertanian(1000, 10_000, "irigasi");
    const b = calcZakatPertanian(1000, 10_000, "tadah_hujan");
    expect(b.zakatAmount).toBeCloseTo(a.zakatAmount * 2, 6);
    expect(b.zakatKg).toBeCloseTo(a.zakatKg * 2, 6);
  });

  it("Rikaz 20% pada nilai pecahan", () => {
    const r = calcZakatRikaz(12_345_678.9);
    expect(r.zakatAmount).toBeCloseTo(12_345_678.9 * 0.2, 6);
  });

  it("Pertanian: hasil panen pecahan menghasilkan zakatKg konsisten", () => {
    const r = calcZakatPertanian(653.333, 10_000, "irigasi");
    expect(r.zakatKg).toBeCloseTo(653.333 * 0.05, 6);
    expect(r.zakatAmount).toBeCloseTo(653.333 * 0.05 * 10_000, 6);
  });
});

describe("Fitrah — pembagian 2.5 kg × harga beras", () => {
  it("per orang = 2.5 × harga beras (presisi)", () => {
    const r = calcZakatFitrah(1, 0);
    expect(r.kg).toBe(2.5);
    expect(r.perPerson).toBeCloseTo(2.5 * RICE_OPTIONS[0].pricePerKg, 6);
    expect(r.total).toBeCloseTo(2.5 * RICE_OPTIONS[0].pricePerKg, 6);
  });

  it("total = perPerson × jumlahJiwa untuk jumlah besar", () => {
    const r = calcZakatFitrah(1000, 1);
    expect(r.total).toBeCloseTo(2.5 * RICE_OPTIONS[1].pricePerKg * 1000, 6);
  });

  it("harga beras kustom mengganti preset", () => {
    const r = calcZakatFitrah(2, 0, 30_000);
    expect(r.pricePerKg).toBe(30_000);
    expect(r.total).toBeCloseTo(2.5 * 30_000 * 2, 6);
  });
});

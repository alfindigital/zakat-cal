import { describe, it, expect } from "vitest";
import { hitungTernak, nilaiPilihan, teksPilihan, hewanDipakai, type HewanZakat, type LivestockType } from "./ternak";

const semua = (n: number, jenis: LivestockType) => hitungTernak(n, jenis).pilihan.map(teksPilihan);
const ringkas = (n: number, jenis: LivestockType) =>
  hitungTernak(n, jenis).pilihan.map((p) => p.map((b) => `${b.ekor} ${b.hewan}`).join("+"));

describe("Kambing (PMA 69/2015)", () => {
  it.each([
    [40, 1], [120, 1], [121, 2], [200, 2], [201, 3], [300, 3], [399, 3],
    [400, 4], [499, 4], [500, 5], [999, 9], [1000, 10], [12_345, 123],
  ])("%i ekor: %i kambing", (n, k) => {
    expect(ringkas(n, "kambing")).toEqual([`${k} kambing`]);
  });
  it("39 ekor belum wajib", () => {
    expect(hitungTernak(39, "kambing")).toEqual({ isWajib: false, minNisab: 40, pilihan: [] });
  });
});

describe("Sapi (PMA 69/2015)", () => {
  it.each([
    [30, ["1 tabi"]], [39, ["1 tabi"]], [40, ["1 musinnah"]], [59, ["1 musinnah"]],
    [60, ["2 tabi"]], [69, ["2 tabi"]], [70, ["1 tabi+1 musinnah"]], [80, ["2 musinnah"]],
    [90, ["3 tabi"]], [100, ["2 tabi+1 musinnah"]], [110, ["1 tabi+2 musinnah"]],
    [120, ["4 tabi", "3 musinnah"]], [150, ["5 tabi", "1 tabi+3 musinnah"]],
  ])("%i ekor", (n, harap) => {
    expect(ringkas(n as number, "sapi")).toEqual(harap);
  });
  it("29 ekor belum wajib", () => expect(hitungTernak(29, "sapi").isWajib).toBe(false));
});

describe("Unta (PMA 69/2015)", () => {
  it.each([
    [5, "1 kambing"], [9, "1 kambing"], [10, "2 kambing"], [15, "3 kambing"], [24, "4 kambing"],
    [25, "1 bintuMakhad"], [35, "1 bintuMakhad"], [36, "1 bintuLabun"], [45, "1 bintuLabun"],
    [46, "1 hiqqah"], [60, "1 hiqqah"], [61, "1 jadzaah"], [75, "1 jadzaah"], [76, "2 bintuLabun"],
    [90, "2 bintuLabun"], [91, "2 hiqqah"], [120, "2 hiqqah"], [121, "3 bintuLabun"], [129, "3 bintuLabun"],
    [130, "2 bintuLabun+1 hiqqah"], [140, "1 bintuLabun+2 hiqqah"], [150, "3 hiqqah"], [160, "4 bintuLabun"],
    [170, "3 bintuLabun+1 hiqqah"], [180, "2 bintuLabun+2 hiqqah"], [190, "1 bintuLabun+3 hiqqah"],
  ])("%i ekor: %s", (n, harap) => {
    expect(ringkas(n as number, "unta")).toEqual([harap]);
  });
  it("200 ekor: 5 bintu labun atau 4 hiqqah", () => {
    expect(ringkas(200, "unta")).toEqual(["5 bintuLabun", "4 hiqqah"]);
  });
  it("4 ekor belum wajib", () => expect(hitungTernak(4, "unta").isWajib).toBe(false));
});

describe("Sifat umum", () => {
  // Dihitung ulang dengan cara lain: coba semua pasangan, ambil sisa terkecil.
  it("setiap pilihan sapi menyisakan ternak sesedikit mungkin", () => {
    for (let n = 30; n <= 1500; n++) {
      let terbaik = 0;
      for (let a = 0; a * 30 <= n; a++) {
        const b = Math.floor((n - a * 30) / 40);
        terbaik = Math.max(terbaik, a * 30 + b * 40);
      }
      const { pilihan } = hitungTernak(n, "sapi");
      expect(pilihan.length).toBeGreaterThan(0);
      for (const p of pilihan) {
        const tertutup = p.reduce((t, b) => t + b.ekor * (b.hewan === "tabi" ? 30 : 40), 0);
        expect(tertutup).toBe(terbaik);
      }
    }
  });
  it("jumlah zakat kambing tidak pernah turun saat ternak bertambah", () => {
    let lalu = 0;
    for (let n = 1; n <= 3000; n++) {
      const k = hitungTernak(n, "kambing").pilihan[0]?.[0].ekor ?? 0;
      expect(k).toBeGreaterThanOrEqual(lalu);
      lalu = k;
    }
  });
  it("isian aneh dianggap belum wajib", () => {
    for (const n of [0, -10, NaN, -Infinity]) expect(hitungTernak(n, "sapi").isWajib).toBe(false);
  });
});

describe("Nilai rupiah", () => {
  const harga: Partial<Record<HewanZakat, number>> = { tabi: 12_000_000, musinnah: 20_000_000, kambing: 3_000_000 };
  it("memakai harga masing-masing hewan, bukan satu harga untuk semua", () => {
    expect(nilaiPilihan(hitungTernak(100, "sapi").pilihan[0], harga)).toBe(2 * 12_000_000 + 20_000_000);
  });
  it("5 unta dinilai dengan harga kambing", () => {
    const [p] = hitungTernak(5, "unta").pilihan;
    expect(hewanDipakai([p])).toEqual(["kambing"]);
    expect(nilaiPilihan(p, harga)).toBe(3_000_000);
  });
  it("null bila ada harga yang belum diisi", () => {
    expect(nilaiPilihan(hitungTernak(70, "sapi").pilihan[0], { tabi: 12_000_000 })).toBeNull();
    expect(nilaiPilihan(hitungTernak(40, "kambing").pilihan[0], { kambing: 0 })).toBeNull();
  });
  it("teksnya terbaca orang awam", () => {
    expect(semua(70, "sapi")).toEqual(["1 ekor tabi' (anak sapi) + 1 ekor musinnah (sapi betina)"]);
  });
});

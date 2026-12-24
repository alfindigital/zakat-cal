import { describe, it, expect } from "vitest";
import { formatMetalPrice, formatQuantityInput, formattedChange, parseQuantity, formatNumberInput } from "./format";

describe("formatMetalPrice", () => {
  it("always renders exactly 2 decimals", () => {
    expect(formatMetalPrice(1000)).toBe("1.000,00");
    expect(formatMetalPrice(1000.5)).toBe("1.000,50");
    expect(formatMetalPrice(1234567.891)).toBe("1.234.567,89");
    expect(formatMetalPrice(0)).toBe("0,00");
  });

  it("uses Indonesian locale thousand separators", () => {
    expect(formatMetalPrice(2000000)).toBe("2.000.000,00");
    expect(formatMetalPrice(28000.4)).toBe("28.000,40");
  });

  it("handles invalid input safely", () => {
    expect(formatMetalPrice(NaN)).toBe("0,00");
    expect(formatMetalPrice(Infinity)).toBe("0,00");
    expect(formatMetalPrice(-Infinity)).toBe("0,00");
    expect(formatMetalPrice(null)).toBe("0,00");
    expect(formatMetalPrice(undefined)).toBe("0,00");
    expect(formatMetalPrice("abc")).toBe("0,00");
    expect(formatMetalPrice("")).toBe("0,00");
  });

  it("clamps negative values to zero", () => {
    expect(formatMetalPrice(-500)).toBe("0,00");
    expect(formatMetalPrice(-0.01)).toBe("0,00");
  });

  it("handles zero and near-zero values", () => {
    expect(formatMetalPrice(0)).toBe("0,00");
    expect(formatMetalPrice(0.001)).toBe("0,00");
    expect(formatMetalPrice(0.005)).toMatch(/^0,0[01]$/); // rounding at 2dp
    expect(formatMetalPrice(0.5)).toBe("0,50");
  });

  it("rounds long decimals to 2 places (banker/half-even tolerant)", () => {
    expect(formatMetalPrice(1234.567)).toBe("1.234,57");
    expect(formatMetalPrice(1234.564)).toBe("1.234,56");
    expect(formatMetalPrice(999999.999)).toBe("1.000.000,00");
    expect(formatMetalPrice(0.123456789)).toBe("0,12");
  });

  it("handles very large numbers", () => {
    expect(formatMetalPrice(1_000_000_000)).toBe("1.000.000.000,00");
    expect(formatMetalPrice(12345678901.23)).toBe("12.345.678.901,23");
  });

  it("accepts string inputs (plain and id-ID formatted)", () => {
    expect(formatMetalPrice("1234.5")).toBe("1.234,50");
    expect(formatMetalPrice("1000")).toBe("1.000,00");
    expect(formatMetalPrice("1.234.567,89")).toBe("1.234.567,89");
    expect(formatMetalPrice("28.000,4")).toBe("28.000,40");
    expect(formatMetalPrice("  2000000  ")).toBe("2.000.000,00");
  });
});

describe("formatQuantityInput", () => {
  it("groups thousands and keeps one comma", () => {
    expect(formatQuantityInput("1234567")).toBe("1.234.567");
    expect(formatQuantityInput("1234,5")).toBe("1.234,5");
  });

  it("caps decimals when maxDecimals given", () => {
    expect(formatQuantityInput("1234,567", 2)).toBe("1.234,56");
  });
});

describe("parseQuantity", () => {
  it("parses id-ID formatted numbers", () => {
    expect(parseQuantity("1.234,5")).toBe(1234.5);
    expect(parseQuantity("2.000.000")).toBe(2000000);
  });
});

describe("formatNumberInput", () => {
  it("formats integers with dots", () => {
    expect(formatNumberInput("10000000")).toBe("10.000.000");
    expect(formatNumberInput("")).toBe("");
  });
});

describe("mengetik per huruf", () => {
  /** Tiru peramban: ubah nilai di posisi kursor, lalu kirim jenis kejadiannya. */
  function papanKetik(format = (v: string) => formatQuantityInput(v)) {
    const el = document.createElement("input");
    const kirim = (nilai: string, kursor: number, inputType: string) => {
      el.value = nilai;
      el.setSelectionRange(kursor, kursor);
      formattedChange({ target: el, nativeEvent: new InputEvent("input", { inputType }) }, (v) => { el.value = v; }, format);
      el.setSelectionRange(el.value.length, el.value.length);
    };
    return {
      el,
      ketik: (teks: string, jenis = "insertText") => {
        for (const c of teks) kirim(el.value + c, el.value.length + 1, jenis);
        return el.value;
      },
      hapus: (kali = 1) => {
        for (let i = 0; i < kali; i++) kirim(el.value.slice(0, -1), el.value.length - 1, "deleteContentBackward");
        return el.value;
      },
      tempel: (teks: string) => {
        kirim(teks, teks.length, "insertFromPaste");
        return el.value;
      },
    };
  }

  it.each([
    ["10000", "10.000", 10_000],
    ["2600000", "2.600.000", 2_600_000],
    ["1234,5", "1.234,5", 1234.5],
    ["1234.5", "1.234,5", 1234.5],
    ["2.5", "2,5", 2.5],
    ["0.25", "0,25", 0.25],
    [".5", "0,5", 0.5],
    ["1,2.3", "1,23", 1.23],
  ])("%s tampil %s", (diketik, tampil, nilai) => {
    for (const jenis of ["insertText", "insertCompositionText"]) {
      const k = papanKetik();
      expect(k.ketik(diketik, jenis)).toBe(tampil);
      expect(parseQuantity(k.el.value)).toBe(nilai);
    }
  });
  it("tampilan selalu sama dengan angka yang dihitung, untuk 1 sampai 9 digit", () => {
    for (const s of ["1", "12", "123", "1234", "12345", "123456", "1234567", "12345678", "123456789"]) {
      const k = papanKetik();
      k.ketik(s);
      expect(parseQuantity(k.el.value)).toBe(Number(s));
      for (let n = s.length - 1; n > 0; n--) expect(parseQuantity(k.hapus())).toBe(Number(s.slice(0, n)));
    }
  });
  it("menghapus lalu melanjutkan ketikan", () => {
    const k = papanKetik((v) => formatQuantityInput(v, 2));
    k.tempel("2.140.000,00");
    expect(k.hapus(3)).toBe("2.140.000");
    expect(k.hapus(2)).toBe("21.400");
    expect(k.ketik("55,755")).toBe("2.140.055,75");
  });
  it("tempelan dibaca sebagai angka utuh", () => {
    expect(papanKetik().tempel("1.234")).toBe("1.234");
    expect(papanKetik().tempel("2.440.000")).toBe("2.440.000");
    expect(papanKetik().tempel("12.5")).toBe("12,5");
    expect(papanKetik().tempel("0.500")).toBe("0,500");
  });
});

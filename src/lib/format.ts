// Format a numeric input string with Indonesian thousand separators (e.g. "10000000" -> "10.000.000").
// Currency fields are integers only — decimals are intentionally stripped.
export function formatNumberInput(val: string): string {
  const digits = val.replace(/\D/g, "");
  if (!digits) return "";
  return new Intl.NumberFormat("id-ID").format(Number(digits));
}

// Parse a formatted number string back to a plain number.
export function parseFormattedNumber(val: string): number {
  if (!val) return 0;
  return Number(val.replace(/\D/g, "")) || 0;
}

// Format a metal price (gold / silver) per gram with Indonesian locale — always
// shows exactly 2 decimals and thousand separators, e.g. 1234567.5 -> "1.234.567,50".
export function formatMetalPrice(n: number | string | null | undefined): string {
  let num: number;
  if (typeof n === "string") {
    // Accept id-ID ("1.234,50") or plain ("1234.5") forms defensively.
    const cleaned = n.trim().replace(/\s/g, "");
    const hasComma = cleaned.includes(",");
    const normalized = hasComma
      ? cleaned.replace(/\./g, "").replace(",", ".")
      : cleaned;
    num = Number(normalized);
  } else {
    num = Number(n);
  }
  if (!Number.isFinite(num)) return "0,00";
  // Guard against negatives (metal prices are always positive).
  if (num < 0) num = 0;
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

// ===== Quantity inputs (gram / kg / liter) — allow ONE decimal fraction =====
// Currency uses formatNumberInput above (integer only). Quantities like gold
// grams (2,5 gr) or harvest weight (1.234,5 kg) need a fractional part, so we
// keep a single decimal separator (Indonesian comma) plus thousand grouping.

/**
 * Titik pada teks utuh (tempelan, isi otomatis): pemisah ribuan atau desimal?
 * "1.234" dan "1.234.567" ribuan, "12.5" dan "0.500" desimal.
 */
function titikDesimal(val: string): boolean {
  const bagian = val.split(".");
  return bagian.length === 2 && !(/^[1-9]\d{0,2}$/.test(bagian[0]) && bagian[1].length === 3);
}

/**
 * Rapikan angka berdesimal: ribuan memakai titik, desimal satu koma.
 * Untuk isian yang sedang diketik, `formattedChange` lebih dulu membuang titik
 * ribuannya, karena "10.0000" (10.000 ditambah satu nol) tidak bisa ditebak
 * dari teksnya saja. maxDecimals membatasi angka di belakang koma.
 */
export function formatQuantityInput(val: string, maxDecimals?: number): string {
  const bersih = val.replace(/[^\d.,]/g, "");
  const teks = !bersih.includes(",") && titikDesimal(bersih) ? bersih.replace(".", ",") : bersih.replace(/\./g, "");
  const koma = teks.indexOf(",");
  const bulat = koma === -1 ? teks : teks.slice(0, koma);
  const desimal = koma === -1 ? "" : teks.slice(koma + 1).replace(/,/g, "").slice(0, maxDecimals);
  const ribuan = bulat ? new Intl.NumberFormat("id-ID").format(Number(bulat)) : "";
  // Koma di ujung dipertahankan supaya desimalnya bisa dilanjutkan.
  return koma === -1 ? ribuan : `${ribuan || "0"},${desimal}`;
}

// Parse a formatted quantity string ("1.234,5") back to a number (1234.5).
export function parseQuantity(val: string): number {
  if (!val) return 0;
  const cleaned = val.replace(/[^\d.,]/g, "").replace(/\./g, "").replace(",", ".");
  const n = Number(cleaned);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

// Reformat an input on change WHILE preserving the caret position, so editing
// in the middle of a grouped number ("10.0|00") doesn't jump the cursor to the
// end. Caret is anchored to the count of significant chars (digits + comma)
// before it, which survives the thousand-separator reshuffle.
// Returns the formatted text.
export function formattedChange(
  e: { target: HTMLInputElement; nativeEvent?: Event },
  set: (v: string) => void,
  format: (s: string) => string,
): string {
  const el = e.target;
  const caret = el.selectionStart ?? el.value.length;
  let depan = el.value.slice(0, caret);
  let belakang = el.value.slice(caret);

  // Saat mengetik atau menghapus, semua titik adalah titik ribuan buatan kita,
  // kecuali titik yang baru saja diketik: itu koma desimal.
  const jenis = (e.nativeEvent as InputEvent | undefined)?.inputType ?? "";
  if (/^(insertText|insertCompositionText|delete)/.test(jenis)) {
    const titikBaru = jenis.startsWith("insert") && depan.endsWith(".") && !el.value.includes(",");
    depan = depan.replace(/\./g, "") + (titikBaru ? "," : "");
    belakang = belakang.replace(/\./g, "");
  }

  const sigBefore = depan.replace(/[^\d,]/g, "").length;
  const formatted = format(depan + belakang);
  set(formatted);

  requestAnimationFrame(() => {
    if (!el.isConnected) return;
    let pos = 0;
    let seen = 0;
    while (pos < formatted.length && seen < sigBefore) {
      if (/[\d,]/.test(formatted[pos])) seen++;
      pos++;
    }
    try {
      el.setSelectionRange(pos, pos);
    } catch {
      /* not all input types support selection */
    }
  });
  return formatted;
}

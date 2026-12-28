import type { ClipboardEvent } from "react";
import { toast } from "sonner";
import { formatNumberInput } from "./format";

export function handleRupiahPaste(event: ClipboardEvent<HTMLInputElement>, set: (value: string) => void) {
  event.preventDefault();
  const text = event.clipboardData.getData("text").trim();
  const match = text.match(/^(?:Rp\s*)?(\d+|\d{1,3}(?:\.\d{3})+)(?:,0{1,2})?$/i);
  const digits = match?.[1].replace(/\./g, "") ?? "";
  const amount = Number(digits);

  if (!match || !Number.isSafeInteger(amount)) {
    toast.error("Nominal Rupiah tidak valid");
    return;
  }

  set(formatNumberInput(digits));
}

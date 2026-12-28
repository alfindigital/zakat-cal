import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import ZakatPenghasilan from "./ZakatPenghasilan";
import ZakatPerniagaan from "./ZakatPerniagaan";
import ZakatPertanian from "./ZakatPertanian";
import ZakatPeternakan from "./ZakatPeternakan";
import ZakatRikaz from "./ZakatRikaz";
import ZakatMadin from "./ZakatMadin";
import ZakatFitrah from "./ZakatFitrah";
import ZakatFidyah from "./ZakatFidyah";

const props = { isActive: true, onCalculated: () => {} };
const forms = [
  { name: "Penghasilan", form: <ZakatPenghasilan {...props} goldPrice={2_000_000} />, money: 3 },
  { name: "Perniagaan", form: <ZakatPerniagaan {...props} goldPrice={2_000_000} />, money: 4 },
  { name: "Pertanian", form: <ZakatPertanian {...props} />, money: 1 },
  { name: "Peternakan", form: <ZakatPeternakan {...props} prefill={{ jumlah: "40" }} />, money: 1 },
  { name: "Rikaz", form: <ZakatRikaz {...props} />, money: 1 },
  { name: "Madin", form: <ZakatMadin {...props} goldPrice={2_000_000} />, money: 1 },
  { name: "Fitrah uang", form: <ZakatFitrah {...props} prefill={{ mode: "uang" }} />, money: 1 },
  { name: "Fitrah beras", form: <ZakatFitrah {...props} />, money: 1 },
  { name: "Fidyah", form: <ZakatFidyah {...props} />, money: 1 },
];

it.each(forms)("$name validates pasted Rupiah only in money fields", ({ form, money }) => {
  render(form);
  const amounts = screen.getAllByRole("textbox", { name: /\(Rp\)|Harga beras/ });
  expect(amounts).toHaveLength(money);
  for (const input of screen.getAllByRole("textbox")) {
    const paste = (text: string) => fireEvent.paste(input, { clipboardData: { getData: () => text } });
    if (!amounts.includes(input)) {
      expect(paste("25")).toBe(true);
      continue;
    }
    paste("Rp 2.000.000,00");
    expect(input).toHaveValue("2.000.000");
    expect(paste("Rp -5")).toBe(false);
    expect(input).toHaveValue("2.000.000");
    fireEvent.change(input, { target: { value: "1234" } });
    expect(input).toHaveValue("1.234");
  }
});

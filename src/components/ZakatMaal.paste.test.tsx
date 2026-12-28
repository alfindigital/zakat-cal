import { fireEvent, render, screen } from "@testing-library/react";
import { Toaster } from "sonner";
import { expect, it } from "vitest";
import ZakatMaal from "./ZakatMaal";

function openMaal() {
  render(<ZakatMaal goldPrice={2_000_000} silverPrice={20_000} nisabType="gold" isActive onCalculated={() => {}} />);
}

function paste(input: HTMLElement, text: string) {
  return fireEvent.paste(input, { clipboardData: { getData: () => text } });
}

it("keeps the correct amount and threshold when pasting bank-formatted Rupiah", () => {
  openMaal();
  const savings = screen.getByLabelText("Tabungan (Rp)");
  paste(savings, "Rp 2.000.000,00");
  expect(savings).toHaveValue("2.000.000");
  expect(screen.getByText("Belum Wajib")).toBeInTheDocument();
  paste(savings, "170000000");
  expect(savings).toHaveValue("170.000.000");
  expect(screen.getByText("Wajib Zakat")).toBeInTheDocument();
  paste(screen.getByLabelText("Hutang (Rp)"), "1,0");
  expect(screen.getByText("Belum Wajib")).toBeInTheDocument();
});

it("rejects malformed pastes without overwriting the four Rupiah inputs", () => {
  openMaal();
  for (const label of ["Tabungan (Rp)", "Investasi / Saham / Kripto (Rp)", "Properti Investasi (Rp)", "Hutang (Rp)"]) {
    const input = screen.getByLabelText(label);
    fireEvent.change(input, { target: { value: "12345" } });
    for (const text of ["-500", "1.000,50", "1.23.000", "Rp 10 atau 20", "9007199254740992"]) {
      expect(paste(input, text)).toBe(false);
      expect(input).toHaveValue("12.345");
    }
    paste(input, "Rp 1.500,00");
    expect(input).toHaveValue("1.500");
  }
});

it("leaves decimal quantities to the gram inputs", () => {
  openMaal();
  for (const label of ["Emas (gram)", "Perak (gram)"]) {
    const input = screen.getByLabelText(label);
    expect(paste(input, "1,5")).toBe(true);
    fireEvent.change(input, { target: { value: "1,5" } });
    expect(input).toHaveValue("1,5");
  }
});

it("shows a warning for a nonzero fraction instead of changing the saved input", async () => {
  openMaal();
  render(<Toaster />);
  const savings = screen.getByLabelText("Tabungan (Rp)");
  paste(savings, "Rp 25.000,00");
  paste(savings, "Rp 25.000,50");
  expect(await screen.findByText(/nominal rupiah tidak valid/i)).toBeVisible();
  expect(savings).toHaveValue("25.000");
});

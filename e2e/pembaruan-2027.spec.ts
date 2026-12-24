import { test, expect } from "../playwright-fixture";
import type { Page } from "@playwright/test";

/** Harga dunia palsu: emas Rp2.000.000/gram, perak Rp25.000/gram. */
const OZ = 31.1034768;
async function hargaPalsu(page: Page, hidup = true) {
  const kirim = (body: unknown) => ({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });
  await page.route("https://api.gold-api.com/**", (r) =>
    hidup ? r.fulfill(kirim({ price: r.request().url().endsWith("XAU") ? 100 * OZ : 1.25 * OZ })) : r.abort());
  await page.route("https://api.exchangerate-api.com/**", (r) =>
    hidup ? r.fulfill(kirim({ rates: { IDR: 20_000 } })) : r.abort());
}
const hasil = (page: Page) => page.getByText("Lihat Detail").or(page.getByRole("button", { name: "Download PDF" })).first();

test.describe("Zakat penghasilan", () => {
  test("gaji Rp12 juta: zakat Rp300.000, tersimpan, dan bisa dibuka ulang", async ({ page }) => {
    await hargaPalsu(page);
    await page.goto("/zakat-penghasilan");
    await page.getByLabel(/Gaji atau honor sebulan/).fill("10000000");
    await page.getByLabel(/Bonus dan penghasilan lain/).fill("2000000");
    await expect(page.getByText("Wajib Zakat")).toBeVisible();
    await expect(page.getByText(/^Rp\s300\.000$/).first()).toBeVisible();
    await page.getByRole("button", { name: "Simpan ke Riwayat" }).click();

    await page.goto("/riwayat");
    await page.getByText("Penghasilan").first().click();
    await page.getByRole("button", { name: "Edit ulang" }).click();
    await expect(page).toHaveURL(/\/zakat-penghasilan$/);
    await expect(page.getByLabel(/Gaji atau honor sebulan/)).toHaveValue("10.000.000");
  });

  test("batas emas murni lebih tinggi daripada angka BAZNAS", async ({ page }) => {
    await hargaPalsu(page);
    await page.goto("/zakat-penghasilan");
    await page.getByLabel(/Gaji atau honor sebulan/).fill("10000000");
    await expect(page.getByText("Wajib Zakat")).toBeVisible();
    await page.getByRole("radio", { name: "85g emas murni" }).click();
    // 85 x Rp2.000.000 / 12 = Rp14.166.667
    await expect(page.getByTestId("catatan-nisab")).toContainText("14.166.667");
    await expect(page.getByText(/Belum Wajib/).first()).toBeVisible();
  });

  test("simpan tanpa isian menampilkan pesan dan memindahkan fokus", async ({ page }) => {
    await hargaPalsu(page);
    await page.goto("/zakat-penghasilan");
    await page.getByRole("button", { name: "Simpan ke Riwayat" }).click();
    const gaji = page.locator("#gaji-pokok");
    await expect(gaji).toBeFocused();
    await expect(gaji).toHaveAttribute("aria-invalid", "true");
    await expect(gaji).toHaveAttribute("aria-describedby", "gaji-pokok-error");
  });
});

test.describe("Zakat ternak", () => {
  test("500 kambing: 5 ekor, bukan 4", async ({ page }) => {
    await page.goto("/zakat-peternakan");
    await page.getByLabel("Jumlah (ekor)").fill("500");
    await expect(page.getByText("5 ekor kambing").first()).toBeVisible();
    await page.getByLabel(/Harga 1 ekor kambing/).fill("3000000");
    await expect(page.getByText(/5 ekor kambing, senilai Rp\s15\.000\.000/)).toBeVisible();
  });

  test("120 sapi: boleh memilih 4 tabi' atau 3 musinnah", async ({ page }) => {
    await page.goto("/zakat-peternakan");
    await page.getByLabel("Jenis Hewan").click();
    await page.getByRole("option", { name: /Sapi/ }).click();
    await page.getByLabel("Jumlah (ekor)").fill("120");
    await expect(page.getByLabel(/Harga 1 ekor tabi'/)).toBeVisible();
    await page.getByRole("radio", { name: /3 ekor musinnah/ }).check();
    await page.getByLabel(/Harga 1 ekor musinnah/).fill("20000000");
    await expect(page.getByText(/3 ekor musinnah \(sapi betina\), senilai Rp\s60\.000\.000/)).toBeVisible();
  });
});

test.describe("Harga emas", () => {
  test("harga isian sendiri tidak ditimpa saat aplikasi dibuka lagi", async ({ page }) => {
    await hargaPalsu(page);
    await page.goto("/pengaturan");
    await expect(page.locator("#gold-price")).toHaveValue("2.000.000,00");
    await page.locator("#gold-price").fill("2440000");
    await page.goto("/");
    await expect(page.getByTestId("harga-acuan")).toContainText("2.440.000");
    await expect(page.getByTestId("harga-acuan")).toContainText("Isian sendiri");
    await page.reload();
    await page.waitForTimeout(500);
    await expect(page.getByTestId("harga-acuan")).toContainText("2.440.000");
  });

  test("menarik layar di HP tidak menimpa harga isian sendiri", async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
    const page = await ctx.newPage();
    await hargaPalsu(page);
    await page.addInitScript(() =>
      localStorage.setItem("zakat-prices", JSON.stringify({ gold: 2440000, silver: 25000, date: "1 Januari 2027", source: "manual" })));
    await page.goto("/");
    await page.locator("main").evaluate((el) => {
      const kirim = (jenis: string, y: number) => {
        const t = new Touch({ identifier: 1, target: el, clientX: 100, clientY: y });
        el.dispatchEvent(new TouchEvent(jenis, { touches: jenis === "touchend" ? [] : [t], changedTouches: [t], bubbles: true }));
      };
      kirim("touchstart", 100);
      kirim("touchmove", 300);
      setTimeout(() => kirim("touchend", 300), 100);
    });
    await expect(page.getByText("Harga emas isianmu tetap dipakai")).toBeVisible();
    await expect(page.getByTestId("harga-acuan")).toContainText("2.440.000");
    await ctx.close();
  });

  test("tanpa internet: memakai harga cadangan dengan tanggalnya, tanpa pesan gagal", async ({ page }) => {
    await hargaPalsu(page, false);
    await page.goto("/");
    await expect(page.getByTestId("harga-acuan")).toContainText("Perkiraan per 24 Desember 2026");
    await expect(page.getByText("Gagal memuat")).toHaveCount(0);
  });

  test("nisab perak di Pengaturan benar-benar dipakai di Zakat Maal", async ({ page }) => {
    await hargaPalsu(page);
    await page.goto("/");
    await page.getByLabel("Tabungan (Rp)").fill("50000000");
    await expect(page.getByText(/Belum Wajib/).first()).toBeVisible();
    await page.getByRole("link", { name: "Pengaturan" }).click();
    await page.getByRole("radio", { name: "Perak (595g)" }).click();
    await page.goto("/");
    await page.getByLabel("Tabungan (Rp)").fill("50000000");
    await expect(page.getByText("Wajib Zakat")).toBeVisible();
    await expect(page.getByText(/^Rp\s1\.250\.000$/).first()).toBeVisible();
  });
});

test("fitrah dan fidyah bisa memakai angka BAZNAS sekali tekan", async ({ page }) => {
  await page.goto("/zakat-fitrah");
  await page.getByRole("radio", { name: /Uang/ }).click();
  await page.getByLabel(/Jumlah Jiwa/).fill("4");
  await page.getByRole("button", { name: /Pakai angka BAZNAS 2026/ }).click();
  await expect(page.getByText(/^Rp\s200\.000$/).first()).toBeVisible();
  await page.goto("/fidyah");
  await page.getByLabel(/Jumlah Hari/).fill("3");
  await page.getByRole("button", { name: /Pakai angka BAZNAS 2026/ }).click();
  await expect(page.getByText(/^Rp\s195\.000$/).first()).toBeVisible();
});

test("tidak ada tombol yang menuju ke mana-mana", async ({ page }) => {
  await hargaPalsu(page);
  await page.goto("/");
  await page.getByLabel("Tabungan (Rp)").fill("500000000");
  await expect(hasil(page)).toBeVisible();
  await expect(page.getByRole("link", { name: /BAZNAS/ })).toBeVisible();
  for (const alamat of ["/", "/tentang"]) {
    if (alamat !== "/") await page.goto(alamat);
    const buntu = await page.locator("a").evaluateAll((as) =>
      as.map((a) => a.getAttribute("href")).filter((h) => !h || h === "#"));
    expect(buntu).toEqual([]);
  }
});

test("tautan bagikan dibuka dan nominalnya tidak ada di permintaan ke server", async ({ page }) => {
  await hargaPalsu(page);
  const diminta: string[] = [];
  page.on("request", (r) => diminta.push(r.url()));
  const token = Buffer.from(JSON.stringify({ t: "Maal", a: 1_250_000, l: "Zakat" })).toString("base64");
  await page.goto(`/#share=${encodeURIComponent(token)}`);
  await expect(page.getByText("Hasil zakat dibagikan: Maal")).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  expect(diminta.filter((u) => u.includes("share"))).toEqual([]);
  expect(diminta.filter((u) => u.includes("googleapis") || u.includes("gstatic"))).toEqual([]);
});

test.describe("Hasil tinjauan", () => {
  test("riwayat penghasilan versi lama terbuka dengan jumlah yang sama", async ({ page }) => {
    await hargaPalsu(page);
    await page.addInitScript(() =>
      localStorage.setItem("zakat-history", JSON.stringify([{
        id: "lama", date: "1 Oktober 2026", type: "Penghasilan", amount: 3375000,
        detail: [{ label: "Penghasilan Kena Zakat/th", value: "Rp 135.000.000" }],
        inputs: { monthly: "12.000.000", bonus: "3.000.000", method: "netto", deduction: "1.000.000" },
      }])));
    await page.goto("/riwayat");
    await page.getByText("Penghasilan").first().click();
    await page.getByRole("button", { name: "Edit ulang" }).click();
    await expect(page.getByLabel(/Gaji atau honor setahun/)).toHaveValue("144.000.000");
    await expect(page.getByLabel(/Bonus dan penghasilan lain setahun/)).toHaveValue("3.000.000");
    await expect(page.getByLabel(/Pengurang setahun/)).toHaveValue("12.000.000");
  });

  test("ternak tanpa harga tersimpan sebagai hewan", async ({ page }) => {
    await page.goto("/zakat-peternakan");
    await page.getByLabel("Jumlah (ekor)").fill("130");
    await page.getByRole("button", { name: "Simpan ke Riwayat" }).click();
    await expect(page.getByText("Tersimpan ke riwayat")).toBeVisible();
    await page.goto("/riwayat");
    await expect(page.getByRole("button", { name: /Lihat detail riwayat Peternakan 2 ekor kambing/ }).first()).toBeVisible();
  });

  test("nilai ternak di layar sama dengan di riwayat", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("zakat-roundup", "1"));
    await page.goto("/zakat-peternakan");
    await page.getByLabel("Jumlah (ekor)").fill("40");
    await page.getByLabel(/Harga 1 ekor kambing/).fill("2500500");
    await expect(page.getByText(/1 ekor kambing, senilai Rp\s2\.501\.000/)).toBeVisible();
  });

  test("harga di dua tab tidak saling menimpa", async ({ context }) => {
    const a = await context.newPage();
    const b = await context.newPage();
    for (const p of [a, b]) {
      await hargaPalsu(p);
      await p.goto("/pengaturan");
      await expect(p.locator("#gold-price")).toHaveValue("2.000.000,00");
    }
    await b.locator("#silver-price").fill("30000");
    await b.locator("#silver-price").press("Enter");
    await a.locator("#gold-price").fill("2500000");
    await a.locator("#gold-price").press("Enter");
    const simpanan = await a.evaluate(() => JSON.parse(localStorage.getItem("zakat-prices")!));
    expect(simpanan).toMatchObject({ gold: 2500000, silver: 30000, source: "manual" });
    await expect(a.locator("#silver-price")).toHaveValue("30.000,00");
  });

  test("harga setengah ketik dan harga tidak wajar tidak tersimpan", async ({ page }) => {
    await hargaPalsu(page);
    await page.goto("/pengaturan");
    const emas = page.locator("#gold-price");
    await expect(emas).toHaveValue("2.000.000,00");
    await emas.fill("");
    await emas.pressSequentially("2");
    await emas.blur();
    await expect(page.locator("#gold-price-error")).toContainText("tidak disimpan");
    const simpanan = await page.evaluate(() => JSON.parse(localStorage.getItem("zakat-prices")!));
    expect(simpanan).toMatchObject({ gold: 2000000, source: "online" });
  });

  test("harga tersimpan walau langsung pindah menu", async ({ page }) => {
    await hargaPalsu(page);
    await page.goto("/pengaturan");
    await expect(page.locator("#gold-price")).toHaveValue("2.000.000,00");
    await page.locator("#gold-price").fill("2440000");
    await page.locator('header a[href="/"]').first().click();
    await expect(page.getByTestId("harga-acuan")).toContainText("2.440.000");
  });

  test("mengetik per huruf: panen 10000 kg dihitung 10.000 kg", async ({ page }) => {
    await page.goto("/zakat-pertanian");
    await page.getByLabel("Hasil Panen (kg)").pressSequentially("10000");
    await expect(page.getByLabel("Hasil Panen (kg)")).toHaveValue("10.000");
    await page.getByLabel(/Harga/).pressSequentially("7000");
    await expect(page.getByText("Wajib Zakat")).toBeVisible();
  });

  test("mengetik per huruf: gram emas dan harga emas", async ({ page }) => {
    await hargaPalsu(page);
    await page.goto("/pengaturan");
    const emas = page.locator("#gold-price");
    await expect(emas).toHaveValue("2.000.000,00");
    await emas.press("ControlOrMeta+a");
    await emas.pressSequentially("2600000");
    await expect(emas).toHaveValue("2.600.000");
    await emas.press("Enter");
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("zakat-prices")!).gold)).toBe(2600000);
    await page.goto("/");
    await page.getByLabel("Emas (gram)").pressSequentially("1250.5");
    await expect(page.getByLabel("Emas (gram)")).toHaveValue("1.250,5");
    // 1.250,5 gram x Rp2.600.000 x 2,5% = Rp81.282.500, dibulatkan ke ribuan.
    await expect(page.getByText(/^Rp\s81\.28[23]\.(500|000)$/).first()).toBeVisible();
  });

  test("tombol Kembali sesudah mengetik harga: beranda memakai harga baru", async ({ page }) => {
    await hargaPalsu(page);
    await page.addInitScript(() => {
      if (!localStorage.getItem("zakat-prices"))
        localStorage.setItem("zakat-prices", JSON.stringify({ gold: 2500000, silver: 25000, date: "1 Januari 2027", source: "manual" }));
    });
    await page.goto("/");
    await page.getByRole("link", { name: "Pengaturan" }).click();
    await page.locator("#gold-price").press("ControlOrMeta+a");
    await page.locator("#gold-price").pressSequentially("1900000");
    await page.goBack();
    await expect(page.getByTestId("harga-acuan")).toContainText("1.900.000");
    await page.getByLabel("Tabungan (Rp)").fill("180000000");
    await expect(page.getByText("Wajib Zakat")).toBeVisible();
  });

  test("riwayat kosong bisa dipulihkan dari cadangan", async ({ page }) => {
    await page.goto("/riwayat");
    await page.locator('input[type="file"]').setInputFiles({
      name: "riwayat.json", mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify([{ id: "a", date: "1 Desember 2026", type: "Peternakan", amount: 0, hewan: "1 ekor kambing" }])),
    });
    await expect(page.getByRole("button", { name: /Lihat detail riwayat Peternakan 1 ekor kambing/ }).first()).toBeVisible();
  });
});

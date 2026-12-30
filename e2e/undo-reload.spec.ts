import { test, expect } from "../playwright-fixture";

/**
 * E2E: rapid repeated deletes → multiple Urungkan → reload
 *
 * Verifies the riwayat order is restored and persists across a full
 * page reload, on both mobile and desktop viewports.
 */

const STORAGE_KEY = "zakat-history";

type SeedItem = { id: string; date: string; type: "Penghasilan" | "Maal" | "Fitrah"; amount: number };

const SEED: SeedItem[] = [
  { id: "e2e-1", date: "1 Januari 2026", type: "Penghasilan", amount: 1_000_000 },
  { id: "e2e-2", date: "2 Januari 2026", type: "Maal", amount: 2_000_000 },
  { id: "e2e-3", date: "3 Januari 2026", type: "Fitrah", amount: 3_000_000 },
  { id: "e2e-4", date: "4 Januari 2026", type: "Penghasilan", amount: 4_000_000 },
  { id: "e2e-5", date: "5 Januari 2026", type: "Maal", amount: 5_000_000 },
];

async function seedHistory(page: import("@playwright/test").Page, items: SeedItem[]) {
  await page.goto("/");
  await page.evaluate(
    ({ key, data }) => localStorage.setItem(key, JSON.stringify(data)),
    { key: STORAGE_KEY, data: items },
  );
}

async function readHistoryIds(page: import("@playwright/test").Page): Promise<string[]> {
  return page.evaluate((key) => {
    try {
      return (JSON.parse(localStorage.getItem(key) || "[]") as Array<{ id: string }>).map((h) => h.id);
    } catch {
      return [];
    }
  }, STORAGE_KEY);
}

function runUndoSuite(label: string, viewport: { width: number; height: number }) {
  test.describe(`${label} — Undo rapid delete + reload`, () => {
    test.use({ viewport });

    test("rapid deletes, multiple Urungkan clicks, then reload keeps order intact", async ({ page }) => {
      await seedHistory(page, SEED);
      await page.goto("/");

      await expect(page.getByRole("heading", { name: "Riwayat Perhitungan" })).toBeVisible();

      // Initial sanity check
      expect(await readHistoryIds(page)).toEqual(SEED.map((s) => s.id));

      const targets = ["e2e-2", "e2e-3", "e2e-4"];
      for (const id of targets) {
        const row = page.locator(`[data-history-id="${id}"]`);
        if (viewport.width < 768) {
          await row.evaluate((el) => el.scrollIntoView({ block: "center" }));
          const box = (await row.boundingBox())!;
          // Start on the trailing chevron, outside the detail button.
          const x = box.x + box.width - 20;
          const y = box.y + box.height / 2;
          await page.mouse.move(x, y);
          await page.mouse.down();
          await page.mouse.move(x - 100, y, { steps: 8 });
          await page.mouse.up();
        }
        await row.getByRole("button", { name: /Hapus riwayat/ }).click();
        await expect(row).toHaveCount(0);
      }
      await expect.poll(() => readHistoryIds(page)).toEqual(["e2e-1", "e2e-5"]);

      // Sonner keeps dismissed notifications mounted during the exit animation.
      for (const id of targets.reverse()) {
        const toast = page.locator('[data-sonner-toast]:not([data-removed="true"])')
          .filter({ has: page.getByRole("button", { name: "Urungkan" }) }).first();
        await toast.getByRole("button", { name: "Urungkan" }).dblclick();
        await expect(page.locator(`[data-history-id="${id}"]`)).toHaveCount(1);
      }

      // --- Verify order in storage before reload ---
      await expect
        .poll(() => readHistoryIds(page), { timeout: 5_000 })
        .toEqual(SEED.map((s) => s.id));

      // --- Reload the page ---
      await page.reload();
      await expect(page.getByRole("heading", { name: "Riwayat Perhitungan" })).toBeVisible();

      // Order must still match the original seed, with no duplicates.
      const afterReload = await readHistoryIds(page);
      expect(afterReload).toEqual(SEED.map((s) => s.id));
      expect(new Set(afterReload).size).toBe(afterReload.length);
    });
  });
}

runUndoSuite("Mobile (iPhone 12)", { width: 390, height: 844 });
runUndoSuite("Desktop (1280x800)", { width: 1280, height: 800 });

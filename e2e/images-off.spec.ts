/** Con GAME_IMAGES_ENABLED = false no se pide ninguna imagen del juego (LICENSE-IMAGES.md). */
import { expect, test } from "@playwright/test";
import { seed, t } from "./helpers";

test("no se pide ninguna imagen del juego", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (request) => request.url().includes("/media/game/") && asked.push(request.url()));
  await seed(page);
  for (const route of ["map", "weapons/antspur-rapier", "weapons", "spells", "ashes", "bosses", "builds"]) {
    await page.goto(`#/${route}`);
    await expect(page.getByRole("main").getByRole("heading", { level: 2 }).first()).toBeVisible();
    await expect(page.getByRole("main").getByText(t("common.loading"))).toHaveCount(0);
    await page.waitForLoadState("networkidle");
    expect.soft(asked, route).toEqual([]);
  }
});

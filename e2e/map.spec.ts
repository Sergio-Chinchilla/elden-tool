/** El mapa como lista de tareas: lo recogido queda hecho en todas partes. */
import { expect, test } from "@playwright/test";
import { name, seed, stored, t } from "./helpers";

const SEED = "golden-seed-1046360100";

test("una semilla recogida en el mapa sale hecha en «Progreso» y se puede esconder", async ({ page }) => {
  await seed(page);
  await page.goto("#/map");
  // Los filtros viven en la URL y la casilla cambia un instante después: `click` y esperar, no `check`.
  const layer = page.getByRole("checkbox", { name: t("map.layer.upgrade") });
  await layer.click();
  await expect(layer).toBeChecked();
  await page.getByRole("searchbox", { name: t("map.search") }).fill(name(SEED));
  const point = page
    .getByRole("main")
    .getByRole("listitem")
    .getByRole("button")
    .filter({ hasText: name(SEED) });
  await point.click();
  await page.getByRole("checkbox", { name: t("map.collected") }).check();
  await expect.poll(async () => (await stored(page)).completed).toContain(SEED);

  await page.goto("#/progress?tab=collectible");
  await page.getByRole("button", { name: t("progress.expandAll") }).click();
  await expect(page.getByRole("checkbox", { name: name(SEED), exact: true })).toBeChecked();

  await page.goto(`#/map?layers=upgrade&q=${encodeURIComponent(name(SEED))}`);
  await expect(point).toBeVisible();
  await page.getByRole("checkbox", { name: t("map.hideDone") }).click();
  await expect(point).toHaveCount(0);
});

/** Marcar, el aviso de requisitos, guardar y la ruta. */
import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { SAVE_SCHEMA_VERSION } from "../src/model";
import { name, save, seed, stored, t } from "./helpers";

const checkbox = (page: Page, id: string) => page.getByRole("checkbox", { name: name(id), exact: true });
const boss = (page: Page, id: string) =>
  page.getByRole("checkbox", { name: t("bosses.markDefeated", { name: name(id) }), exact: true });

/** Abre una pestaña de «Progreso» con todos los grupos desplegados. */
async function openTab(page: Page, tab: string) {
  await page.goto(`#/progress?tab=${tab}`);
  await page.getByRole("button", { name: t("progress.expandAll") }).click();
}

test("aviso de requisitos: elegir una opción y cancelar no cambia nada", async ({ page }) => {
  await seed(page);
  await openTab(page, "event");
  await checkbox(page, "roundtable-hold-reached").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("checkbox", { name: name("margit") }).check();
  await expect(dialog.getByText(name("stormhill"))).toBeVisible();
  await dialog.getByRole("button", { name: t("mark.cancel") }).click();
  await expect(dialog).toBeHidden();
  await expect(checkbox(page, "roundtable-hold-reached")).not.toBeChecked();
  expect((await stored(page)).completed).toEqual([]);
});

test("aviso de requisitos: lo obligatorio se marca todo junto", async ({ page }) => {
  await seed(page);
  await openTab(page, "zone");
  await checkbox(page, "stormveil-castle").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("listitem").filter({ hasText: name("margit") })).toBeVisible();
  await dialog.getByRole("button", { name: t("mark.acceptAll") }).click();
  await expect(checkbox(page, "stormveil-castle")).toBeChecked();
  await openTab(page, "boss");
  await expect(checkbox(page, "margit")).toBeChecked();
});

test("marcar Rykard avisa de lo que se pierde y cancelar no cambia nada", async ({ page }) => {
  await seed(page);
  await page.goto(`#/bosses?q=rykard`);
  await boss(page, "rykard").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText(t("mark.loses"))).toBeVisible();
  await dialog.getByRole("button", { name: t("mark.cancel") }).click();
  await expect(boss(page, "rykard")).not.toBeChecked();
  expect((await stored(page)).completed).toEqual([]);
});

test("lo marcado sigue ahí al recargar", async ({ page }) => {
  await seed(page);
  await page.goto("#/bosses?q=margit");
  await boss(page, "margit").check();
  await expect.poll(async () => (await stored(page)).completed).toEqual(["margit"]);
  await page.reload();
  await expect(boss(page, "margit")).toBeChecked();
});

test("exportar la partida e importarla en otro navegador", async ({ page, browser, baseURL }) => {
  await seed(page, save({ completed: ["margit"] }));
  await page.goto("#/settings");
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: t("settings.export") }).click();
  const file = await (await downloading).path();
  expect(JSON.parse(await readFile(file, "utf8"))).toMatchObject({ completed: ["margit"] });

  const context = await browser.newContext({ baseURL });
  const other = await context.newPage();
  await other.goto("#/settings");
  await other.getByLabel(t("settings.import")).setInputFiles(file);
  await expect(other.getByText(t("settings.importOk"))).toBeVisible();
  await expect.poll(async () => (await stored(other)).completed).toEqual(["margit"]);
  await context.close();
});

test("una partida de la versión 1 se migra sin perder nada", async ({ page }) => {
  const current = save({ completed: ["margit"] });
  await seed(page, { ...current, schemaVersion: 1, build: { items: [], affinities: {} } });
  await page.goto("#/bosses?q=margit");
  await expect(boss(page, "margit")).toBeChecked();
  // Se guarda con el formato nuevo al primer cambio.
  await boss(page, "margit").uncheck();
  await expect.poll(async () => (await stored(page)).schemaVersion).toBe(SAVE_SCHEMA_VERSION);
  expect((await stored(page)).build).toMatchObject({ name: "", ashes: {}, twoHanded: false });
});

test("con la partida vacía la ruta empieza en Necrolimbo Oeste", async ({ page }) => {
  await seed(page);
  await page.goto("#/route");
  const next = page.getByRole("region", { name: name("limgrave-west") });
  await expect(next.getByText(t("route.next"))).toBeVisible();
});

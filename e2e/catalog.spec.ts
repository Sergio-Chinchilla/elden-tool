/** Filtros en la URL, «Dónde está», el mapa y las builds compartidas. */
import { expect, test } from "@playwright/test";
import { find, items, name, nameOf, save, seed, t } from "./helpers";

const ITEM = "antspur-rapier";

test("los filtros quedan en la URL y sobreviven a una recarga", async ({ page }) => {
  await seed(page);
  await page.goto("#/bosses");
  const search = page.getByRole("searchbox", { name: t("bosses.search") });
  await search.fill("margit");
  await expect(page).toHaveURL(/q=margit/);
  await page.reload();
  await expect(search).toHaveValue("margit");
  await expect(page.getByRole("listitem").filter({ hasText: name("margit") })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: name("rykard") })).toHaveCount(0);
});

test("la ficha de un arma dice dónde está y lleva al mapa", async ({ page }) => {
  await seed(page);
  await page.goto(`#/weapons/${ITEM}`);
  const item = nameOf(find("items", ITEM));
  await expect(page.getByRole("heading", { level: 3, name: t("place.title") })).toBeVisible();
  await expect(page.getByRole("img", { name: new RegExp(item) })).toBeVisible();
  await page.getByRole("link", { name: t("place.openMap") }).click();
  await expect(page).toHaveURL(new RegExp(`#/map\\?.*pin=${ITEM}`));
  await expect(page.getByRole("heading", { level: 3, name: item })).toBeVisible();
});

test("el mapa carga sus teselas y enseña el punto elegido", async ({ page }) => {
  await seed(page);
  const tile = page.waitForResponse((r) => r.url().includes("/media/game/map/") && r.ok());
  await page.goto("#/map");
  await tile;
  const first = page.getByRole("main").getByRole("listitem").getByRole("button").first();
  await first.click();
  await expect(first).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(/pin=/);
});

test("el enlace de una build conserva la ceniza", async ({ page, context, browser, baseURL }) => {
  const all = items();
  const weapon = all.find((i) => i.id === ITEM)!;
  const ash = all.find((i) => i.mountsOn?.includes(weapon.subtype!))!;
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await seed(page, save({ build: { items: [ITEM], ashes: { [ITEM]: ash.id } } }));
  await page.goto("#/builds");
  await page.getByRole("button", { name: t("builds.share") }).click();
  await expect(page.getByText(t("builds.copied"))).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());

  const other = await browser.newContext({ baseURL });
  const shared = await other.newPage();
  await shared.goto(link);
  await expect(shared.getByText(t("builds.sharedNotice"))).toBeVisible();
  await expect(
    shared.getByRole("combobox", { name: t("builds.ashOf", { name: nameOf(weapon) }) }),
  ).toHaveValue(ash.id);
  await other.close();
});

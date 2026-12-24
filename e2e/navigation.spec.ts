/** El menú no se mueve al cambiar de sección. */
import { expect, test } from "@playwright/test";
import { SECTIONS } from "../src/sections";
import { seed, t } from "./helpers";

test("el menú se queda quieto entre secciones", async ({ page, isMobile }) => {
  await seed(page);
  await page.goto("#/");
  const menu = page.getByRole("navigation", { name: t("nav.label") });
  const position = async () => {
    const box = (await menu.boundingBox())!;
    return { x: Math.round(box.x), y: Math.round(box.y), width: Math.round(box.width) };
  };
  await expect(menu).toBeVisible();
  const first = await position();

  for (const { path, titleKey } of SECTIONS) {
    await menu.getByRole("link", { name: t(titleKey), exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`#/${path}$`));
    await expect(page.getByRole("heading", { level: 2, name: t(titleKey), exact: true })).toBeVisible();
    // En el móvil la lista se desplaza por dentro, pero la barra no se mueve.
    expect(await position(), `${path}${isMobile ? " (móvil)" : ""}`).toEqual(first);
  }
});

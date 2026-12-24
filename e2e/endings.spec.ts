/** Finales y modo sin spoilers. */
import { expect, test } from "@playwright/test";
import { find, name, nameOf, save, seed, stored, t } from "./helpers";

const ENDING = "age-of-the-stars";

test("elegir un final sobrevive a una recarga y enseña el siguiente paso", async ({ page }) => {
  await seed(page);
  await page.goto("#/endings");
  await expect(page.getByText(t("endings.none"))).toBeVisible();
  const option = page.getByRole("radio", { name: new RegExp(`^${nameOf(find("endings", ENDING))}`) });
  await option.check();
  await expect(page.getByRole("heading", { name: t("endings.next") })).toBeVisible();
  await expect.poll(async () => (await stored(page)).targetEnding).toBe(ENDING);
  await page.reload();
  await expect(option).toBeChecked();
  await expect(page.getByRole("heading", { name: t("endings.next") })).toBeVisible();
});

test("sin spoilers, los finales y los bosses lejanos no se nombran hasta pedirlo", async ({ page }) => {
  await seed(page, save({ spoilerMode: true }));
  await page.goto("#/endings");
  const ending = nameOf(find("endings", ENDING));
  await expect(page.getByRole("radio", { name: /\?\?\?/ }).first()).toBeVisible();
  await expect(page.getByRole("main").getByText(ending)).toHaveCount(0);
  await page
    .getByRole("button", { name: t("spoiler.show"), exact: true })
    .nth(1)
    .click();
  await expect(page.getByRole("main").getByText(ending)).toBeVisible();

  await page.goto("#/bosses?q=morgott");
  await expect(page.getByText(t("bosses.empty"))).toBeVisible();
  await expect(page.getByRole("main").getByText(name("morgott"))).toHaveCount(0);
});

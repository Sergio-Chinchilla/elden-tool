/** Cada página: carga sin errores, sin desbordes y con lo básico de accesibilidad. */
import { expect, test } from "@playwright/test";
import { SECTIONS } from "../src/sections";
import { consoleErrors, items, save, seed, t } from "./helpers";

const detail = (category: string) => items().find((i) => i.category === category)!.id;

function routes(): [string, string][] {
  return [
    ["portada", ""],
    ...SECTIONS.map(({ path }): [string, string] => [path, path]),
    ["settings", "settings"],
    ["ficha de arma", `weapons/${detail("weapon")}`],
    ["ficha de hechizo", `spells/${detail("sorcery")}`],
    ["ficha de ceniza", `ashes/${detail("ash-of-war")}`],
  ];
}

/** Lo que falla en el documento: desborde, jerarquía de títulos y controles sin nombre. */
function audit() {
  const visible = (e: Element) => e.checkVisibility({ visibilityProperty: true });
  const problems: string[] = [];
  const { scrollWidth, clientWidth } = document.documentElement;
  if (scrollWidth > clientWidth) problems.push(`desborde horizontal: ${scrollWidth} > ${clientWidth}`);

  const levels = [...document.querySelectorAll("h1, h2, h3, h4, h5, h6")]
    .filter(visible)
    .map((h) => Number(h.tagName[1]));
  if (levels.filter((l) => l === 1).length !== 1) problems.push("tiene que haber un solo h1");
  levels.forEach((level, i) => {
    if (level > (levels[i - 1] ?? 0) + 1) problems.push(`salto de título: h${levels[i - 1]} → h${level}`);
  });

  for (const control of document.querySelectorAll("a[href], button, input, select, textarea, summary")) {
    if (!visible(control)) continue;
    const labelled = (control.getAttribute("aria-labelledby") ?? "")
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent ?? "");
    const labels = [...((control as HTMLInputElement).labels ?? [])].map((l) => l.textContent);
    const text = control.matches("input, select, textarea") ? "" : control.textContent;
    const name = [
      control.getAttribute("aria-label"),
      control.getAttribute("title"),
      control.getAttribute("placeholder"),
      ...labelled,
      ...labels,
      text,
      ...[...control.querySelectorAll("img")].map((img) => img.alt),
    ].join("");
    if (!name.trim()) problems.push(`control sin nombre: ${control.outerHTML.slice(0, 120)}`);
  }
  return problems;
}

test("todas las páginas cargan limpias", async ({ page }) => {
  test.slow();
  const errors = consoleErrors(page);
  // Con algo marcado salen también el resumen de la portada y las listas de «Es perden».
  await seed(page, save({ completed: ["margit"] }));
  for (const [label, route] of routes()) {
    await test.step(label, async () => {
      await page.goto(`#/${route}`);
      await expect(page.getByRole("main").getByRole("heading", { level: 2 }).first()).toBeVisible();
      // Lo que llega después (mapa y «Dónde está») ha terminado de cargar.
      await expect(page.getByRole("main").getByText(t("common.loading"))).toHaveCount(0);
      await expect
        .soft(async () => expect(await page.evaluate(audit), label).toEqual([]))
        .toPass({
          timeout: 2000,
        });
      expect.soft(errors, label).toEqual([]);
    });
  }
});

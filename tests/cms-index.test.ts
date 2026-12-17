import { describe, expect, it } from "vitest";
import { buildCatalogIndex } from "../scripts/lib/cms-index";
import type { GeneratedItem } from "../src/model";

const item = (
  id: string,
  category: GeneratedItem["category"],
  en: string,
  es?: string,
  dlc = false,
): GeneratedItem => ({
  id,
  category,
  name: es ? { en, es } : { en },
  dlc: dlc ? "sote" : "base",
  requirements: {},
});

describe("buildCatalogIndex", () => {
  it("una entrada por objeto con nombre en español e inglés, tipo y DLC, ordenada por etiqueta", () => {
    expect(
      buildCatalogIndex([
        item("moonveil", "weapon", "Moonveil", "Velo de luna"),
        item("crystal-staff", "catalyst", "Crystal Staff", "Bastón de cristal"),
        item("golden-arcs", "incantation", "Golden Arcs", undefined, true),
        item("torch", "weapon", "Torch", "Torch"),
      ]),
    ).toEqual([
      { id: "crystal-staff", label: "Bastón de cristal · Crystal Staff (catalizador)" },
      { id: "golden-arcs", label: "Golden Arcs (encantamiento, DLC)" },
      { id: "torch", label: "Torch (arma)" },
      { id: "moonveil", label: "Velo de luna · Moonveil (arma)" },
    ]);
  });
});

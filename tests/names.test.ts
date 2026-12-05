import { describe, expect, it } from "vitest";
import { addSpanishNames, type Fmg } from "../scripts/lib/names";
import type { GeneratedItem } from "../src/model";

const item = (en: string): GeneratedItem => ({
  id: en.toLowerCase().replace(/\s+/g, "-"),
  category: "weapon",
  name: { en },
  dlc: "base",
  requirements: {},
});

describe("addSpanishNames", () => {
  it("cruza por el nombre inglés, usa el id más bajo y deja en inglés lo que no encuentra", () => {
    const en: Fmg = { "2000000": "Longsword", "2000100": "Longsword", "2010000": "Moonveil", "9": null };
    const es: Fmg = { "2000000": " Espada larga ", "2000100": "Otra", "2010000": null };
    const items = [item("Longsword"), item("Moonveil"), item("Milady")];

    expect(addSpanishNames(items, en, es)).toBe(1);
    expect(items.map((i) => i.name)).toEqual([
      { en: "Longsword", es: "Espada larga" },
      { en: "Moonveil" },
      { en: "Milady" },
    ]);
  });
});

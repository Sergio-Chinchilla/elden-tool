import { describe, expect, it } from "vitest";
import {
  DEFAULT_FILTERS,
  applyFilters,
  activeFilters,
  clearAllFilters,
  clearFilter,
  filtersToParams,
  gradeAtLeast,
  gradeBetween,
  normalizeText,
  parseFilters,
  scalingRange,
  subtypesOf,
  type CatalogFilters,
} from "../src/catalog/filter";
import type { CatalogItem } from "../src/model";

const longsword: CatalogItem = {
  id: "longsword",
  category: "weapon",
  name: { en: "Longsword", es: "Espada larga" },
  dlc: "base",
  subtype: "straight-sword",
  requirements: { str: 10, dex: 10 },
  scaling: { str: "D", dex: "D" },
  scalingByAffinity: { standard: { str: "D", dex: "D" }, magic: { str: "E", dex: "E", int: "D" } },
  canInfuse: true,
  upgrade: "smithing",
  baseDamage: { physical: 110 },
  tags: [],
};

const moonveil: CatalogItem = {
  id: "moonveil",
  category: "weapon",
  name: { en: "Moonveil" },
  dlc: "base",
  subtype: "katana",
  requirements: { str: 12, dex: 18, int: 23 },
  scaling: { str: "E", dex: "D", int: "C" },
  canInfuse: false,
  upgrade: "somber",
  baseDamage: { physical: 73, magic: 87 },
  statusBuildup: { bleed: 50 },
  tags: [],
};

const epee: CatalogItem = {
  id: "great-epee",
  category: "weapon",
  name: { en: "Great Épée" },
  dlc: "sote",
  subtype: "heavy-thrusting-sword",
  requirements: { str: 15, dex: 16 },
  scaling: { str: "D", dex: "D" },
  canInfuse: true,
  upgrade: "smithing",
  baseDamage: { physical: 124 },
  tags: [],
};

const staff: CatalogItem = {
  id: "meteorite-staff",
  category: "catalyst",
  name: { en: "Meteorite Staff" },
  dlc: "base",
  subtype: "glintstone-staff",
  requirements: { str: 6, int: 18 },
  scaling: { str: "D", int: "S" },
  canInfuse: false,
  baseDamage: { physical: 39 },
  tags: [],
};

const items = [longsword, moonveil, epee, staff];
const ids = (f: Partial<CatalogFilters>, language: "ca" | "es" | "en" = "en") =>
  applyFilters(items, { ...DEFAULT_FILTERS, ...f }, language).map((i) => i.id);

describe("utilidades", () => {
  it("normalizeText quita acentos y mayúsculas", () => {
    expect(normalizeText("  Great Épée ")).toBe("great epee");
  });

  it("gradeAtLeast compara letras (S es la mejor)", () => {
    expect(gradeAtLeast("C", "C")).toBe(true);
    expect(gradeAtLeast("S", "C")).toBe(true);
    expect(gradeAtLeast("D", "C")).toBe(false);
    expect(gradeAtLeast(undefined, "E")).toBe(false);
    expect(gradeAtLeast("-", "E")).toBe(false);
  });

  it("gradeBetween acepta el rango en cualquier orden, con los extremos incluidos", () => {
    expect(gradeBetween("C", "C", "A")).toBe(true);
    expect(gradeBetween("A", "C", "A")).toBe(true);
    expect(gradeBetween("B", "A", "C")).toBe(true);
    expect(gradeBetween("S", "C", "A")).toBe(false);
    expect(gradeBetween("D", "C", "A")).toBe(false);
    expect(gradeBetween(undefined, "E", "S")).toBe(false);
  });

  it("scalingRange resume el rango para el chip", () => {
    expect(scalingRange({ ...DEFAULT_FILTERS, minGrade: "C" })).toEqual({ kind: "atLeast", grade: "C" });
    expect(scalingRange({ ...DEFAULT_FILTERS, minGrade: "B", maxGrade: "B" })).toEqual({
      kind: "exact",
      grade: "B",
    });
    expect(scalingRange({ ...DEFAULT_FILTERS, minGrade: "C", maxGrade: "A" })).toEqual({
      kind: "range",
      min: "C",
      max: "A",
    });
    expect(scalingRange({ ...DEFAULT_FILTERS, minGrade: "A", maxGrade: "C" })).toEqual({
      kind: "range",
      min: "C",
      max: "A",
    });
  });

  it("subtypesOf lista los subtipos sin repetir y ordenados", () => {
    expect(subtypesOf(items)).toEqual([
      "glintstone-staff",
      "heavy-thrusting-sword",
      "katana",
      "straight-sword",
    ]);
  });
});

describe("applyFilters", () => {
  it("sin filtros devuelve todo ordenado por nombre", () => {
    expect(ids({})).toEqual(["great-epee", "longsword", "meteorite-staff", "moonveil"]);
  });

  it("busca sin acentos, en el nombre traducido, en inglés y en el id", () => {
    expect(ids({ q: "epee" })).toEqual(["great-epee"]);
    expect(ids({ q: "espada larga" }, "es")).toEqual(["longsword"]);
    expect(ids({ q: "longsword" }, "es")).toEqual(["longsword"]);
    expect(ids({ q: "meteorite-staff" })).toEqual(["meteorite-staff"]);
  });

  it("filtra por categoría y subtipo", () => {
    expect(ids({ category: "catalyst" })).toEqual(["meteorite-staff"]);
    expect(ids({ subtype: "katana" })).toEqual(["moonveil"]);
  });

  it("filtra por escalado mínimo, con o sin afinidades", () => {
    expect(ids({ stat: "int", minGrade: "C" })).toEqual(["meteorite-staff", "moonveil"]);
    expect(ids({ stat: "int", minGrade: "D" })).toEqual(["meteorite-staff", "moonveil"]);
    expect(ids({ stat: "int", minGrade: "D", anyAffinity: true })).toEqual([
      "longsword",
      "meteorite-staff",
      "moonveil",
    ]);
  });

  it("filtra por escalado máximo (INT entre D y C deja fuera la S del bastón)", () => {
    expect(ids({ stat: "int", minGrade: "D", maxGrade: "C" })).toEqual(["moonveil"]);
    expect(ids({ stat: "int", minGrade: "S", maxGrade: "S" })).toEqual(["meteorite-staff"]);
  });

  it("filtra por daño, estado, mejora, cenizas y DLC", () => {
    expect(ids({ damage: "magic" })).toEqual(["moonveil"]);
    expect(ids({ status: "bleed" })).toEqual(["moonveil"]);
    expect(ids({ upgrade: "somber" })).toEqual(["moonveil"]);
    expect(ids({ upgrade: "none" })).toEqual(["meteorite-staff"]);
    expect(ids({ infusable: true })).toEqual(["great-epee", "longsword"]);
    expect(ids({ dlc: "sote" })).toEqual(["great-epee"]);
  });

  it("ordena por daño (de más a menos) y por requisitos (de menos a más)", () => {
    expect(ids({ sort: "damage" })).toEqual(["moonveil", "great-epee", "longsword", "meteorite-staff"]);
    expect(ids({ sort: "requirements" })).toEqual(["longsword", "meteorite-staff", "great-epee", "moonveil"]);
  });
});

describe("filtros en la URL", () => {
  it("solo escribe lo que no es por defecto y se puede leer de vuelta", () => {
    const filters: CatalogFilters = {
      ...DEFAULT_FILTERS,
      q: "moon",
      stat: "int",
      minGrade: "C",
      anyAffinity: true,
    };
    const params = filtersToParams(filters);
    expect(params.toString()).toBe("q=moon&stat=int&minGrade=C&anyAffinity=1");
    expect(parseFilters(params)).toEqual(filters);
  });

  it("sin atributo, las letras y «cualquier afinidad» vuelven al valor por defecto", () => {
    const f = parseFilters(new URLSearchParams("minGrade=A&maxGrade=B&anyAffinity=1"));
    expect(f.minGrade).toBe("E");
    expect(f.maxGrade).toBe("S");
    expect(f.anyAffinity).toBe(false);
    expect(filtersToParams(f).toString()).toBe("");
    // Al quitar el atributo desde la interfaz, las letras anteriores tampoco se quedan en la URL.
    expect(
      filtersToParams({ ...DEFAULT_FILTERS, minGrade: "A", maxGrade: "B", anyAffinity: true }).toString(),
    ).toBe("");
  });

  it("lee y escribe la letra máxima", () => {
    const f = parseFilters(new URLSearchParams("stat=int&minGrade=C&maxGrade=A"));
    expect(f.maxGrade).toBe("A");
    expect(filtersToParams(f).toString()).toBe("stat=int&minGrade=C&maxGrade=A");
  });

  it("sin atributo, las letras y «cualquier afinidad» vuelven al valor por defecto", () => {
    const f = parseFilters(new URLSearchParams("minGrade=A&maxGrade=B&anyAffinity=1"));
    expect(f.minGrade).toBe("E");
    expect(f.maxGrade).toBe("S");
    expect(f.anyAffinity).toBe(false);
    expect(filtersToParams(f).toString()).toBe("");
    // Al quitar el atributo desde la interfaz, las letras anteriores tampoco se quedan en la URL.
    expect(
      filtersToParams({ ...DEFAULT_FILTERS, minGrade: "A", maxGrade: "B", anyAffinity: true }).toString(),
    ).toBe("");
  });

  it("lee y escribe la letra máxima", () => {
    const f = parseFilters(new URLSearchParams("stat=int&minGrade=C&maxGrade=A"));
    expect(f.maxGrade).toBe("A");
    expect(filtersToParams(f).toString()).toBe("stat=int&minGrade=C&maxGrade=A");
  });

  it("ignora valores desconocidos", () => {
    const f = parseFilters(new URLSearchParams("category=potato&stat=luck&sort=x&subtype=<b>&maxGrade=Z"));
    expect(f).toEqual(DEFAULT_FILTERS);
  });
});

describe("filtros activos", () => {
  it("lista los filtros del panel que no son por defecto, sin búsqueda ni orden", () => {
    expect(activeFilters(DEFAULT_FILTERS)).toEqual([]);
    expect(activeFilters({ ...DEFAULT_FILTERS, q: "moon", sort: "damage" })).toEqual([]);
    expect(
      activeFilters({ ...DEFAULT_FILTERS, infusable: true, category: "weapon", stat: "int", minGrade: "B" }),
    ).toEqual(["category", "stat", "infusable"]);
  });

  it("quitar el escalado quita también las letras y las afinidades", () => {
    const f: CatalogFilters = {
      ...DEFAULT_FILTERS,
      stat: "int",
      minGrade: "B",
      maxGrade: "A",
      anyAffinity: true,
      damage: "magic",
    };
    expect(clearFilter(f, "stat")).toEqual({ ...DEFAULT_FILTERS, damage: "magic" });
    expect(clearFilter(f, "damage")).toEqual({ ...f, damage: "" });
  });

  it("quitar todos conserva la búsqueda y el orden", () => {
    const f: CatalogFilters = { ...DEFAULT_FILTERS, q: "moon", sort: "damage", dlc: "sote", stat: "dex" };
    expect(clearAllFilters(f)).toEqual({ ...DEFAULT_FILTERS, q: "moon", sort: "damage" });
  });
});

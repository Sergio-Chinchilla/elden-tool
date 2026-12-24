import { describe, expect, it } from "vitest";
import { autoTags } from "../scripts/lib/auto-tags";
import { loadCurated, loadGenerated } from "../scripts/lib/data";
import {
  CLASS_STATS,
  EMPTY_BUILD,
  decodeBuild,
  encodeBuild,
  matchesTags,
  memorySlots,
  minimumStats,
  missingStats,
  rankClasses,
  withClass,
} from "../src/builds";
import type { CatalogItem, GeneratedItem, Tag } from "../src/model";

const item = (extra: object): CatalogItem =>
  ({
    id: "x",
    category: "weapon",
    name: { en: "X" },
    dlc: "base",
    requirements: {},
    tags: [],
    ...extra,
  }) as CatalogItem;

describe("requisitos", () => {
  const sword = item({ requirements: { str: 40, dex: 10 } });
  const claws = item({ requirements: { str: 40 }, paired: true });
  const spell = item({ category: "sorcery", requirements: { int: 60 }, slots: 2 });

  it("el mayor de cada atributo", () => {
    expect(minimumStats([sword, spell], false)).toEqual({ str: 40, dex: 10, int: 60 });
  });
  it("a dos manos basta con 27 de FUE para 40 (27 × 1,5 = 40,5); las armas en pareja no se benefician", () => {
    expect(minimumStats([sword], true).str).toBe(27);
    expect(minimumStats([sword, claws], true).str).toBe(40);
  });
  it("huecos de memoria", () => {
    expect(memorySlots([sword, spell, spell])).toBe(4);
  });
  it("lo que falta, solo de los atributos que el usuario ha escrito", () => {
    expect(missingStats({ str: 40, int: 60 }, { str: 30 })).toEqual({ str: 10 });
  });
});

describe("clases", () => {
  it("los atributos de cada clase cuadran con su nivel (suma − 79)", () => {
    for (const { level, stats } of Object.values(CLASS_STATS))
      expect(Object.values(stats).reduce((a, b) => a + b, 0) - 79).toBe(level);
  });
  it("sube solo lo que falta", () => {
    expect(withClass("astrologer", { int: 60, str: 8 })).toMatchObject({
      level: 50,
      stats: { int: 60, str: 8 },
    });
  });
  it("la mejor clase para un hechicero es el Astrólogo", () => {
    expect(rankClasses({ int: 60 })[0]?.startingClass).toBe("astrologer");
  });
});

it("etiquetas: O dentro de un tipo, Y entre tipos", () => {
  const tag = (id: string, kind: Tag["kind"]) => ({ id, kind, name: { es: id, en: id } });
  const frostInt = item({ tags: ["frost", "stat-int"] });
  expect(matchesTags(frostInt, [tag("fire", "mechanic"), tag("frost", "mechanic")])).toBe(true);
  expect(matchesTags(frostInt, [tag("frost", "mechanic"), tag("stat-fai", "stat")])).toBe(false);
  expect(matchesTags(frostInt, [])).toBe(true);
});

describe("compartir", () => {
  const build = {
    ...EMPTY_BUILD,
    name: "Niebla ñ ❄",
    items: ["moonveil"],
    affinities: {},
    twoHanded: true,
    startingClass: "samurai" as const,
  };
  it("ida y vuelta, con acentos y símbolos, y sin caracteres raros en la URL", () => {
    const code = encodeBuild(build);
    expect(code).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodeBuild(code, new Set(["moonveil"]))).toEqual(build);
  });
  it("lleva las cenizas de guerra y descarta las de armas que no van en la build", () => {
    const withAsh = { ...build, ashes: { moonveil: "kick", claymore: "kick" } };
    const decoded = decodeBuild(encodeBuild(withAsh), new Set(["moonveil", "claymore", "kick"]));
    expect(decoded?.ashes).toEqual({ moonveil: "kick" });
  });
  it("sigue abriendo un enlace anterior a las cenizas", () => {
    // {"v":1,"n":"Vieja","i":["moonveil"],"a":{},"t":false}: tal como lo generaba la web antes.
    const old = btoa('{"v":1,"n":"Vieja","i":["moonveil"],"a":{},"t":false}').replace(/=+$/, "");
    expect(decodeBuild(old, new Set(["moonveil"]))).toEqual({
      name: "Vieja",
      items: ["moonveil"],
      affinities: {},
      ashes: {},
      twoHanded: false,
    });
  });
  it("descarta objetos desconocidos y rechaza basura", () => {
    expect(decodeBuild(encodeBuild(build), new Set())?.items).toEqual([]);
    expect(decodeBuild("%%%", new Set())).toBeNull();
    expect(decodeBuild(btoa("{}"), new Set())).toBeNull();
  });
});

describe("etiquetas automáticas", () => {
  const items = new Map(
    Object.values(loadGenerated().data)
      .flat()
      .map((i): [string, GeneratedItem] => [i.id, i]),
  );
  it.each([
    ["moonveil", ["magic", "bleed", "stat-int", "stat-dex"]],
    ["lightning-spear", ["lightning", "stat-fai"]],
  ])("%s", (id, expected) => {
    expect(autoTags(items.get(id)!)).toEqual(expect.arrayContaining(expected));
  });
  it("todas existen en tags.yaml", () => {
    const known = new Set(loadCurated().data.tags.map((t) => t.id));
    const used = new Set([...items.values()].flatMap(autoTags));
    expect([...used].filter((t) => !known.has(t))).toEqual([]);
  });
});

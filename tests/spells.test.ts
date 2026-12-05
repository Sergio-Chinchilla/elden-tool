import { describe, expect, it } from "vitest";
import { parseCsv } from "../scripts/lib/csv";
import { convertSpells } from "../scripts/lib/spells";
import { boostersOf, filterSpells, parseSpellFilters, spellsInGroup } from "../src/catalog/spells";
import type { CatalogItem } from "../src/model";

describe("parseCsv", () => {
  it("respeta las comas dentro de comillas y las comillas dobladas", () => {
    expect(parseCsv('ID,Name\r\n6020,"[Incantation] Flame, Fall Upon Them"\n1,"Say ""hi"""\n')).toEqual([
      { ID: "6020", Name: "[Incantation] Flame, Fall Upon Them" },
      { ID: "1", Name: 'Say "hi"' },
    ]);
  });
});

describe("convertSpells", () => {
  const goods = [
    "ID,Name",
    "6210,[Incantation] Black Flame",
    '6020,"[Incantation] Flame, Fall Upon Them"',
    "4000,[Sorcery] Glintstone Pebble",
    "2006800,[Incantation] Beast Claw",
    "53250,[NPC: Sorcery] Glintstone Pebble",
    "8000,Stonesword Key",
  ].join("\n");
  const magic = [
    "ID,Name,mp,slotLength,requirementIntellect,requirementFaith,requirementLuck,ezStateBehaviorType,subCategory1,subCategory2",
    "6210,[Incantation] Black Flame,18,1,0,20,0,1,20,0",
    '6020,"[Incantation] Flame, Fall Upon Them",30,1,0,30,0,1,21,0',
    "4000,[Sorcery] Glintstone Pebble,7,1,10,0,0,0,0,0",
    "2006800,[Incantation] Beast Claw,20,1,0,22,0,1,23,0",
    "53250,[NPC: Sorcery] Glintstone Pebble,1,0,0,0,0,0,0,0",
    "8000,[Incantation] Briars of Sin,1,0,0,0,0,1,0,0",
  ].join("\n");
  const en = { "6210": "Black Flame", "6020": "Flame, Fall Upon Them", "4000": "Glintstone Pebble" };
  const es = { "6210": "Llama negra", "4000": null };

  const { sorceries, incantations } = convertSpells(goods, magic, en, es, new Set(["beast-claw"]));

  it("separa hechicerías y encantamientos y deja fuera los de NPC y los objetos que no son hechizos", () => {
    expect(sorceries.map((s) => s.id)).toEqual(["glintstone-pebble"]);
    expect(incantations.map((s) => s.id)).toEqual([
      "beast-claw-incantation",
      "black-flame",
      "flame-fall-upon-them",
    ]);
  });

  it("toma requisitos, PF, huecos, familia, DLC y el nombre en español si lo hay", () => {
    expect(incantations.find((s) => s.id === "black-flame")).toEqual({
      id: "black-flame",
      category: "incantation",
      name: { en: "Black Flame", es: "Llama negra" },
      dlc: "base",
      requirements: { fai: 20 },
      fpCost: 18,
      slots: 1,
      groups: ["godslayer-incantations"],
    });
    const claw = incantations.find((s) => s.id === "beast-claw-incantation");
    expect(claw?.name).toEqual({ en: "Beast Claw" });
    expect(claw?.dlc).toBe("sote");
  });
});

describe("hechizos en la web", () => {
  const item = (id: string, extra: Partial<CatalogItem>): CatalogItem => ({
    id,
    category: "weapon",
    name: { en: id },
    dlc: "base",
    requirements: {},
    tags: [],
    ...extra,
  });
  const items = [
    item("godslayers-seal", { category: "catalyst", boosts: ["godslayer-incantations"] }),
    item("finger-seal", { category: "catalyst" }),
    item("black-flame", {
      category: "incantation",
      groups: ["godslayer-incantations"],
      name: { en: "Black Flame", es: "Llama negra" },
    }),
    item("heal", { category: "incantation" }),
    item("comet", { category: "sorcery" }),
  ];

  it("filtra por tipo y busca en el nombre traducido y en inglés", () => {
    expect(filterSpells(items, { q: "", kind: "sorcery" }, "es").map((s) => s.id)).toEqual(["comet"]);
    expect(filterSpells(items, { q: "llama", kind: "all" }, "es").map((s) => s.id)).toEqual(["black-flame"]);
    expect(filterSpells(items, { q: "black flame", kind: "all" }, "es").map((s) => s.id)).toEqual([
      "black-flame",
    ]);
  });

  it("relaciona el sello con sus hechizos en los dos sentidos", () => {
    expect(spellsInGroup(items, "godslayer-incantations", "es").map((s) => s.id)).toEqual(["black-flame"]);
    expect(boostersOf(items[2]!, items).map((w) => w.id)).toEqual(["godslayers-seal"]);
    expect(boostersOf(items[3]!, items)).toEqual([]);
  });

  it("ignora un tipo desconocido en la URL", () => {
    expect(parseSpellFilters(new URLSearchParams("kind=potato&q=x"))).toEqual({ q: "x", kind: "all" });
  });
});

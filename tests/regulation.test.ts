import { describe, expect, it } from "vitest";
import { convertRegulation, toGrade, toId, type RegulationJson } from "../scripts/lib/regulation";

const TIERS: [number, string][] = [
  [1.75, "S"],
  [1.4, "A"],
  [0.9, "B"],
  [0.6, "C"],
  [0.25, "D"],
  [0.01, "E"],
];

const level = { attack: { "0": 1, "1": 1, "2": 1, "3": 1, "4": 1 } };

/** Datos mínimos con la misma forma que regulation-vanilla-v1.17.js. */
const sample: RegulationJson = {
  scalingTiers: TIERS,
  reinforceTypes: {
    "0": Array.from({ length: 26 }, () => level),
    "100": Array.from({ length: 26 }, () => level),
    "2200": Array.from({ length: 11 }, () => level),
    "3000": [level],
  },
  statusSpEffectParams: { "6401": { "7": 50 } },
  weapons: [
    {
      weaponName: "Longsword",
      affinityId: 0,
      weaponType: 3,
      requirements: { str: 10, dex: 10 },
      attack: [[0, 110]],
      attributeScaling: [
        ["str", 0.5],
        ["dex", 0.33],
      ],
      reinforceTypeId: 0,
    },
    {
      weaponName: "Longsword",
      affinityId: 1,
      weaponType: 3,
      requirements: { str: 10, dex: 10 },
      attack: [[0, 105]],
      attributeScaling: [["str", 0.48]],
      reinforceTypeId: 100,
    },
    {
      weaponName: "Moonveil",
      affinityId: -1,
      weaponType: 13,
      requirements: { str: 12, dex: 18, int: 23 },
      attack: [
        [0, 73],
        [1, 87],
      ],
      attributeScaling: [
        ["str", 0.12],
        ["dex", 0.5],
        ["int", 0.6],
      ],
      statusSpEffectParamIds: [6401, 0, 0],
      reinforceTypeId: 2200,
    },
    {
      weaponName: "Meteorite Staff",
      affinityId: -1,
      weaponType: 57,
      requirements: { str: 6, int: 18 },
      attack: [[0, 39]],
      attributeScaling: [
        ["str", 0.25],
        ["int", 1.92],
      ],
      reinforceTypeId: 3000,
      sorceryTool: true,
    },
    {
      weaponName: "Brass Shield",
      affinityId: -1,
      weaponType: 67,
      requirements: { str: 16 },
      attack: [[0, 84]],
      attributeScaling: [["str", 0.4]],
      reinforceTypeId: 0,
      dlc: true,
    },
    {
      weaponName: "Unarmed",
      affinityId: -1,
      weaponType: 35,
      requirements: {},
      attack: [[0, 20]],
      attributeScaling: [],
      reinforceTypeId: 0,
    },
  ],
};

describe("toId", () => {
  it("pasa a kebab-case sin acentos ni apóstrofos", () => {
    expect(toId("Varré's Bouquet")).toBe("varres-bouquet");
    expect(toId("Great Épée")).toBe("great-epee");
    expect(toId("Greatsword of Radahn (Lord)")).toBe("greatsword-of-radahn-lord");
  });
});

describe("toGrade", () => {
  it("usa la primera franja alcanzada", () => {
    expect(toGrade(1.92, TIERS)).toBe("S");
    expect(toGrade(0.6, TIERS)).toBe("C");
    expect(toGrade(0.33, TIERS)).toBe("D");
    expect(toGrade(0.12, TIERS)).toBe("E");
    expect(toGrade(0, TIERS)).toBeUndefined();
  });
});

describe("convertRegulation", () => {
  const { weapons, shields } = convertRegulation(sample);
  const byId = (id: string) => [...weapons, ...shields].find((i) => i.id === id);

  it("separa armas y escudos, ordena por id y descarta Unarmed", () => {
    expect(weapons.map((w) => w.id)).toEqual(["longsword", "meteorite-staff", "moonveil"]);
    expect(shields.map((s) => s.id)).toEqual(["brass-shield"]);
  });

  it("un arma infusionable tiene escalado por afinidad", () => {
    expect(byId("longsword")).toEqual({
      id: "longsword",
      category: "weapon",
      name: { en: "Longsword" },
      dlc: "base",
      subtype: "straight-sword",
      requirements: { str: 10, dex: 10 },
      scaling: { str: "D", dex: "D" },
      canInfuse: true,
      scalingByAffinity: { standard: { str: "D", dex: "D" }, heavy: { str: "D" } },
      upgrade: "smithing",
      baseDamage: { physical: 110 },
    });
  });

  it("un arma única: piedras sombrías, daño mixto y sangrado", () => {
    expect(byId("moonveil")).toMatchObject({
      canInfuse: false,
      upgrade: "somber",
      scaling: { str: "E", dex: "D", int: "C" },
      baseDamage: { physical: 73, magic: 87 },
      statusBuildup: { bleed: 50 },
    });
    expect(byId("moonveil")).not.toHaveProperty("scalingByAffinity");
  });

  it("catalizador sin mejora y escudo del DLC", () => {
    expect(byId("meteorite-staff")).toMatchObject({ category: "catalyst", scaling: { int: "S" } });
    expect(byId("meteorite-staff")).not.toHaveProperty("upgrade");
    expect(byId("brass-shield")).toMatchObject({ category: "shield", dlc: "sote" });
  });
});

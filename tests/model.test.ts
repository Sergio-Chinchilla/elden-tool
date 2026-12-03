import { describe, expect, it } from "vitest";
import {
  BossSchema,
  ConditionSchema,
  IdSchema,
  ProgressNodeSchema,
  ZoneSchema,
  collectConditionRefs,
} from "../src/model";

describe("IdSchema", () => {
  it.each(["maliketh", "leyndell-royal-capital", "great-rune-2"])("acepta %s", (id) => {
    expect(IdSchema.safeParse(id).success).toBe(true);
  });
  it.each(["Maliketh", "leyndell_royal", "-x", "x-", "a--b", ""])("rechaza %s", (id) => {
    expect(IdSchema.safeParse(id).success).toBe(false);
  });
});

describe("ConditionSchema", () => {
  it("acepta condiciones anidadas", () => {
    const condition = {
      all: [{ count: { tag: "great-rune", gte: 2 } }, "margit", { not: { npc: "ranni", state: "dead" } }],
    };
    expect(ConditionSchema.safeParse(condition).success).toBe(true);
  });

  it("rechaza claves desconocidas y listas vacías", () => {
    expect(ConditionSchema.safeParse({ every: ["margit"] }).success).toBe(false);
    expect(ConditionSchema.safeParse({ all: [] }).success).toBe(false);
    expect(ConditionSchema.safeParse({ npc: "ranni", state: "sleeping" }).success).toBe(false);
  });

  it("recoge las referencias", () => {
    const refs = collectConditionRefs({
      any: ["a", { not: "b" }, { count: { tag: "t", gte: 1 } }, { npc: "n", state: "alive" }],
    });
    expect(refs).toEqual({ nodes: ["a", "b"], tags: ["t"], npcs: ["n"] });
  });
});

describe("nodos de progresión", () => {
  const zone = {
    id: "leyndell-royal-capital",
    kind: "zone",
    name: { es: "Leyndell, Capital Real", en: "Leyndell, Royal Capital" },
    dlc: "base",
    region: "altus-plateau",
    recommendedLevel: [70, 90],
    requires: { count: { tag: "great-rune", gte: 2 } },
    lostIf: "erdtree-burned",
    spoilerTier: 2,
  };

  it("valida una zona y la discrimina por kind", () => {
    expect(ZoneSchema.safeParse(zone).success).toBe(true);
    const parsed = ProgressNodeSchema.parse(zone);
    expect(parsed.kind).toBe("zone");
  });

  it("exige ambas traducciones", () => {
    expect(ZoneSchema.safeParse({ ...zone, name: { es: "Leyndell", en: "" } }).success).toBe(false);
  });

  it("rechaza rangos de nivel invertidos y campos desconocidos", () => {
    expect(ZoneSchema.safeParse({ ...zone, recommendedLevel: [90, 70] }).success).toBe(false);
    expect(ZoneSchema.safeParse({ ...zone, recomendedLevel: [70, 90] }).success).toBe(false);
  });

  it("un boss necesita zona", () => {
    const boss = {
      id: "maliketh",
      kind: "boss",
      name: { es: "Maliketh", en: "Maliketh" },
      dlc: "base",
      mandatory: true,
      remembrance: true,
      recommendedLevel: [110, 130],
      spoilerTier: 3,
    };
    expect(BossSchema.safeParse(boss).success).toBe(false);
    expect(BossSchema.safeParse({ ...boss, zone: "crumbling-farum-azula" }).success).toBe(true);
  });
});

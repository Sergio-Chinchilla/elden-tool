import { describe, expect, it } from "vitest";
import { checkIntegrity, findCycles, type CuratedData, type GeneratedData } from "../src/model";

const name = { es: "x", en: "x" };

function emptyCurated(): CuratedData {
  return {
    regions: [],
    zones: [],
    bosses: [],
    events: [],
    "key-items": [],
    collectibles: [],
    "quest-steps": [],
    npcs: [],
    endings: [],
    tags: [],
    "item-extras": [],
    builds: [],
  };
}

const emptyGenerated: GeneratedData = {
  weapons: [],
  shields: [],
  sorceries: [],
  incantations: [],
  "ashes-of-war": [],
};

const happened = (event: string) => ({
  mode: "all" as const,
  conditions: [{ type: "event" as const, event, state: "happened" as const }],
});

function baseData(): CuratedData {
  const data = emptyCurated();
  data.regions.push({ id: "limgrave", name, dlc: "base", order: 1, spoilerTier: 0 });
  data.zones.push({
    id: "stormveil",
    kind: "zone",
    name,
    dlc: "base",
    region: "limgrave",
    recommendedLevel: [20, 30],
    spoilerTier: 0,
  });
  data.tags.push({ id: "great-rune", name, kind: "progress" });
  return data;
}

describe("checkIntegrity", () => {
  it("no encuentra problemas en datos correctos", () => {
    expect(checkIntegrity(baseData(), emptyGenerated)).toEqual([]);
  });

  it("detecta referencias rotas en condiciones", () => {
    const data = baseData();
    data.events.push({
      id: "erdtree-burned",
      kind: "event",
      name,
      dlc: "base",
      requires: {
        mode: "all",
        conditions: [
          { type: "boss", boss: "fire-giant", state: "defeated" },
          { type: "count", tag: "nope", gte: 1 },
        ],
      },
      spoilerTier: 3,
    });
    const messages = checkIntegrity(data, emptyGenerated).map((i) => i.message);
    expect(messages).toContain('requires: el boss "fire-giant" no existe');
    expect(messages).toContain('requires: la etiqueta "nope" no existe');
  });

  it("detecta ids duplicados entre colecciones", () => {
    const data = baseData();
    data.events.push({ id: "stormveil", kind: "event", name, dlc: "base", spoilerTier: 0 });
    expect(checkIntegrity(data, emptyGenerated).some((i) => i.message.startsWith("id duplicado"))).toBe(true);
  });

  it("detecta ciclos en requires", () => {
    const data = baseData();
    data.events.push(
      { id: "a", kind: "event", name, dlc: "base", requires: happened("b"), spoilerTier: 0 },
      {
        id: "b",
        kind: "event",
        name,
        dlc: "base",
        requires: { mode: "any", conditions: [{ type: "event", event: "a", state: "happened" }] },
        spoilerTier: 0,
      },
    );
    expect(checkIntegrity(data, emptyGenerated).some((i) => i.message.startsWith("ciclo en requires"))).toBe(
      true,
    );
  });

  it("permite implies en sentido contrario a requires", () => {
    const data = baseData();
    data.bosses.push({
      id: "godrick",
      kind: "boss",
      name,
      dlc: "base",
      zone: "stormveil",
      mandatory: false,
      remembrance: true,
      recommendedLevel: [25, 40],
      implies: ["godricks-great-rune"],
      spoilerTier: 1,
    });
    data["key-items"].push({
      id: "godricks-great-rune",
      kind: "key-item",
      name,
      dlc: "base",
      requires: { mode: "all", conditions: [{ type: "boss", boss: "godrick", state: "defeated" }] },
      tags: ["great-rune"],
      spoilerTier: 1,
    });
    expect(checkIntegrity(data, emptyGenerated)).toEqual([]);
  });

  it("comprueba que los pasos de misión pertenecen a su NPC", () => {
    const data = baseData();
    data.npcs.push({ id: "ranni", name, dlc: "base", questSteps: ["step-1"], spoilerTier: 1 });
    data.npcs.push({ id: "blaidd", name, dlc: "base", questSteps: [], spoilerTier: 1 });
    data["quest-steps"].push({
      id: "step-1",
      kind: "quest-step",
      name,
      dlc: "base",
      npc: "blaidd",
      spoilerTier: 1,
    });
    const messages = checkIntegrity(data, emptyGenerated).map((i) => i.message);
    expect(messages).toContain('el paso "step-1" pertenece a "blaidd"');
    expect(messages).toContain('no aparece en questSteps de "blaidd"');
  });

  it("solo admite etiquetas de progresión en nodos", () => {
    const data = baseData();
    data.tags.push({ id: "fire", name, kind: "mechanic" });
    data.events.push({ id: "e", kind: "event", name, dlc: "base", tags: ["fire"], spoilerTier: 0 });
    expect(checkIntegrity(data, emptyGenerated)[0]?.message).toMatch(/es de tipo "mechanic"/);
  });
});

describe("referencias de las condiciones", () => {
  it("exige que cada id sea del tipo que indica la comprobación", () => {
    const data = baseData();
    data.events.push({
      id: "e",
      kind: "event",
      name,
      dlc: "base",
      // "stormveil" es una zona, no un boss
      requires: { mode: "all", conditions: [{ type: "boss", boss: "stormveil", state: "defeated" }] },
      spoilerTier: 0,
    });
    expect(checkIntegrity(data, emptyGenerated)[0]?.message).toBe(
      'requires: el boss "stormveil" es un nodo de tipo "zone"',
    );
  });

  it("no cuenta las comprobaciones negativas como dependencias (no hay ciclo)", () => {
    const data = baseData();
    data.events.push(
      { id: "a", kind: "event", name, dlc: "base", requires: happened("b"), spoilerTier: 0 },
      {
        id: "b",
        kind: "event",
        name,
        dlc: "base",
        requires: { mode: "all", conditions: [{ type: "event", event: "a", state: "not-happened" }] },
        spoilerTier: 0,
      },
    );
    expect(checkIntegrity(data, emptyGenerated)).toEqual([]);
  });

  it("comprueba que los NPC de las condiciones existen", () => {
    const data = baseData();
    data.events.push({
      id: "e",
      kind: "event",
      name,
      dlc: "base",
      lostIf: { mode: "any", conditions: [{ type: "npc", npc: "ghost", state: "dead" }] },
      spoilerTier: 0,
    });
    expect(checkIntegrity(data, emptyGenerated)[0]?.message).toBe('lostIf: el NPC "ghost" no existe');
  });
});

describe("findCycles", () => {
  it("encuentra un ciclo y no da falsos positivos en un DAG", () => {
    expect(
      findCycles(
        new Map([
          ["a", ["b"]],
          ["b", ["c"]],
          ["c", []],
        ]),
      ),
    ).toEqual([]);
    expect(
      findCycles(
        new Map([
          ["a", ["b"]],
          ["b", ["a"]],
        ]),
      ),
    ).toEqual([["a", "b", "a"]]);
  });
});

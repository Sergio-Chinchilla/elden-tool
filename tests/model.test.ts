import { describe, expect, it } from "vitest";
import {
  BossSchema,
  ConditionSchema,
  GameImageSchema,
  IdSchema,
  ItemExtraSchema,
  ProgressNodeSchema,
  ZoneSchema,
  collectConditionRefs,
  requiredIds,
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
  it("acepta un grupo con comprobaciones de varios tipos y un subgrupo", () => {
    const condition = {
      mode: "all",
      conditions: [
        { type: "count", tag: "great-rune", gte: 2 },
        { type: "boss", boss: "margit", state: "defeated" },
        {
          type: "group",
          mode: "any",
          conditions: [
            { type: "npc", npc: "ranni", state: "alive" },
            { type: "level", gte: 40 },
          ],
        },
      ],
    };
    expect(ConditionSchema.safeParse(condition).success).toBe(true);
  });

  it("rechaza tipos y estados que no existen, campos que no tocan y grupos vacíos", () => {
    const one = (check: object) => ({ mode: "all", conditions: [check] });
    expect(ConditionSchema.safeParse(one({ type: "weapon", weapon: "x" })).success).toBe(false);
    expect(ConditionSchema.safeParse(one({ type: "npc", npc: "ranni", state: "sleeping" })).success).toBe(
      false,
    );
    expect(ConditionSchema.safeParse(one({ type: "boss", boss: "margit", state: "dead" })).success).toBe(
      false,
    );
    expect(ConditionSchema.safeParse(one({ type: "boss", npc: "margit", state: "defeated" })).success).toBe(
      false,
    );
    expect(ConditionSchema.safeParse({ mode: "all", conditions: [] }).success).toBe(false);
    expect(ConditionSchema.safeParse({ mode: "some", conditions: [{ type: "level", gte: 5 }] }).success).toBe(
      false,
    );
  });

  it("acepta el estado hostil de un NPC", () => {
    const c = { mode: "any", conditions: [{ type: "npc", npc: "boc", state: "hostile" }] };
    expect(ConditionSchema.safeParse(c).success).toBe(true);
  });

  it("recoge las referencias, con su tipo y si son positivas", () => {
    const refs = collectConditionRefs({
      mode: "any",
      conditions: [
        { type: "boss", boss: "radahn", state: "defeated" },
        { type: "zone", zone: "altus-plateau", state: "not-reached" },
        { type: "group", mode: "all", conditions: [{ type: "npc", npc: "ranni", state: "dead" }] },
        { type: "count", tag: "great-rune", gte: 2 },
        { type: "level", gte: 10 },
      ],
    });
    expect(refs).toEqual([
      { kind: "boss", id: "radahn", positive: true },
      { kind: "zone", id: "altus-plateau", positive: false },
      { kind: "npc", id: "ranni", positive: false },
      { kind: "tag", id: "great-rune", positive: false },
    ]);
  });
});

describe("requiredIds", () => {
  const boss = { type: "boss", boss: "godrick", state: "defeated" } as const;
  const zone = { type: "zone", zone: "castle", state: "reached" } as const;
  const event = { type: "event", event: "burned", state: "happened" } as const;

  it("modo all: uno o varios", () => {
    expect(requiredIds({ mode: "all", conditions: [boss] })).toEqual(["godrick"]);
    expect(requiredIds({ mode: "all", conditions: [boss, zone] })).toEqual(["godrick", "castle"]);
  });

  it("subgrupos: los all se recorren; los any solo si tienen un elemento", () => {
    const group = { type: "group", mode: "all", conditions: [zone, event] } as const;
    expect(requiredIds({ mode: "all", conditions: [boss, { ...group, conditions: [zone, event] }] })).toEqual(
      ["godrick", "castle", "burned"],
    );
    expect(
      requiredIds({
        mode: "all",
        conditions: [boss, { type: "group", mode: "any", conditions: [zone, event] }],
      }),
    ).toEqual(["godrick"]);
    expect(requiredIds({ mode: "any", conditions: [boss] })).toEqual(["godrick"]);
    expect(requiredIds({ mode: "any", conditions: [boss, zone] })).toEqual([]);
  });

  it("no cuenta las negativas, los NPC ni el nivel", () => {
    expect(
      requiredIds({
        mode: "all",
        conditions: [
          { ...boss, state: "alive" },
          { type: "npc", npc: "irina", state: "dead" },
          { type: "level", gte: 5 },
          zone,
        ],
      }),
    ).toEqual(["castle"]);
    expect(requiredIds(undefined)).toEqual([]);
  });
});

describe("nodos de progresión", () => {
  const zone = {
    id: "leyndell-royal-capital",
    kind: "zone",
    name: { es: "Leyndell, capital del Reino", en: "Leyndell, Royal Capital" },
    dlc: "base",
    region: "altus-plateau",
    recommendedLevel: [70, 90],
    requires: { mode: "all", conditions: [{ type: "count", tag: "great-rune", gte: 2 }] },
    lostIf: { mode: "any", conditions: [{ type: "event", event: "erdtree-burned", state: "happened" }] },
    spoilerTier: 2,
  };

  it("valida una zona y la discrimina por kind", () => {
    expect(ZoneSchema.safeParse(zone).success).toBe(true);
    const parsed = ProgressNodeSchema.parse(zone);
    expect(parsed.kind).toBe("zone");
  });

  it("acepta la zona con y sin imagen", () => {
    const image = {
      src: "/elden-tool/media/game/leyndell.webp",
      source: "https://eldenring.wiki.gg/wiki/Leyndell",
    };
    expect(ZoneSchema.safeParse({ ...zone, image }).success).toBe(true);
    expect(ZoneSchema.safeParse(zone).success).toBe(true);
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

describe("ItemExtraSchema", () => {
  it("acepta etiquetas sin «cómo conseguirlo»", () => {
    expect(ItemExtraSchema.safeParse({ id: "moonveil", tags: ["magic"] }).success).toBe(true);
  });
});

describe("GameImageSchema", () => {
  const source = "https://eldenring.wiki.gg/wiki/Margit";
  it("acepta una imagen en public/media/game", () => {
    expect(GameImageSchema.safeParse({ src: "/elden-tool/media/game/margit.webp", source }).success).toBe(
      true,
    );
  });
  it.each([
    "/elden-tool/media/margit.webp",
    "/elden-tool/media/game/Margit.webp",
    "/elden-tool/media/game/margit.gif",
  ])("rechaza %s", (src) => {
    expect(GameImageSchema.safeParse({ src, source }).success).toBe(false);
  });
  it("exige source", () => {
    expect(GameImageSchema.safeParse({ src: "/elden-tool/media/game/margit.webp" }).success).toBe(false);
  });
});

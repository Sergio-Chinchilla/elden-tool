import { describe, expect, it } from "vitest";
import { computeProgress } from "../src/engine";
import {
  DEFAULT_BOSS_FILTERS,
  bossFiltersToParams,
  bossProgress,
  groupBosses,
  isRegionHidden,
  parseBossFilters,
  type BossFilters,
} from "../src/progress/bosses";
import type { Boss, ProgressNode, Region, Zone } from "../src/model";

const region = (id: string, order: number): Region => ({
  id,
  name: { es: id, en: id },
  dlc: "base",
  order,
  spoilerTier: 0,
});
const zone = (id: string, regionId: string, min: number): Zone => ({
  id,
  kind: "zone",
  name: { es: id, en: id },
  dlc: "base",
  region: regionId,
  recommendedLevel: [min, min + 10],
  spoilerTier: 0,
});
const boss = (id: string, zoneId: string, min: number, extra: Partial<Boss> = {}): Boss => ({
  id,
  kind: "boss",
  name: { es: id, en: id },
  dlc: "base",
  zone: zoneId,
  mandatory: false,
  remembrance: false,
  recommendedLevel: [min, min + 10],
  spoilerTier: 0,
  ...extra,
});

const regions = [region("liurnia", 3), region("limgrave", 1)];
const nodes: ProgressNode[] = [
  zone("stormveil-castle", "limgrave", 30),
  zone("stormhill", "limgrave", 10),
  zone("liurnia-south", "liurnia", 40),
  boss("godrick", "stormveil-castle", 25, { remembrance: true }),
  boss("margit", "stormhill", 20, { mandatory: true }),
  boss("crucible-knight", "stormhill", 15),
  boss("rennala", "liurnia-south", 50, { remembrance: true, region: "liurnia" }),
];
const progress = (completed: string[] = [], list: ProgressNode[] = nodes) =>
  computeProgress(list, [], { completed, npcStates: {}, level: 1 });
const ids = (groups: ReturnType<typeof groupBosses>) =>
  groups.map((g) => [g.region?.id, g.zones.map((z) => [z.zone?.id, z.bosses.map((b) => b.id)])]);

describe("groupBosses", () => {
  it("ordena regiones por orden del mapa, y zonas y bosses por nivel", () => {
    expect(ids(groupBosses(nodes, regions, DEFAULT_BOSS_FILTERS, progress(), "es"))).toEqual([
      [
        "limgrave",
        [
          ["stormhill", ["crucible-knight", "margit"]],
          ["stormveil-castle", ["godrick"]],
        ],
      ],
      ["liurnia", [["liurnia-south", ["rennala"]]]],
    ]);
  });

  it("filtra por obligatorios, con recuerdo, texto y derrotados", () => {
    const f = DEFAULT_BOSS_FILTERS;
    const run = (over: Partial<typeof f>, done: string[] = []) =>
      ids(groupBosses(nodes, regions, { ...f, ...over }, progress(done), "es"));
    expect(run({ scope: "mandatory" })).toEqual([["limgrave", [["stormhill", ["margit"]]]]]);
    expect(run({ scope: "remembrance", status: "pending" }, ["godrick"])).toEqual([
      ["liurnia", [["liurnia-south", ["rennala"]]]],
    ]);
    expect(run({ q: "MARG" })).toEqual([["limgrave", [["stormhill", ["margit"]]]]]);
  });
});

/** Ids de los bosses que pasan los filtros. */
const found = (over: Partial<BossFilters>, completed: string[] = [], list: ProgressNode[] = nodes) =>
  groupBosses(list, regions, { ...DEFAULT_BOSS_FILTERS, ...over }, progress(completed, list), "es")
    .flatMap((g) => g.zones.flatMap((z) => z.bosses.map((b) => b.id)))
    .sort();

describe("filtros de región, nivel y estado", () => {
  // Niveles: crucible 15-25, margit 20-30, godrick 25-35, rennala 50-60.
  it("el rango del boss tiene que cruzarse con el pedido", () => {
    expect(found({ min: 26 })).toEqual(["godrick", "margit", "rennala"]);
    expect(found({ max: 20 })).toEqual(["crucible-knight", "margit"]);
    expect(found({ min: 30, max: 50 })).toEqual(["godrick", "margit", "rennala"]);
    expect(found({ min: 36, max: 49 })).toEqual([]);
  });

  it("cada estado", () => {
    const list = nodes.map((n) =>
      n.id === "godrick"
        ? { ...n, requires: { mode: "all" as const, conditions: [{ type: "level" as const, gte: 99 }] } }
        : n.id === "rennala"
          ? {
              ...n,
              lostIf: {
                mode: "all" as const,
                conditions: [{ type: "boss" as const, boss: "margit", state: "defeated" as const }],
              },
            }
          : n,
    );
    const done = ["margit"];
    expect(found({ status: "completed" }, done, list)).toEqual(["margit"]);
    expect(found({ status: "locked" }, done, list)).toEqual(["godrick"]);
    expect(found({ status: "lost" }, done, list)).toEqual(["rennala"]);
    expect(found({ status: "available" }, done, list)).toEqual(["crucible-knight"]);
    expect(found({ status: "pending" }, done, list)).toEqual(["crucible-knight", "godrick", "rennala"]);
  });

  it("región y combinación; el recuento de la región no cambia al filtrar", () => {
    expect(found({ region: "liurnia" })).toEqual(["rennala"]);
    expect(found({ region: "limgrave", scope: "remembrance", min: 20 })).toEqual(["godrick"]);
    const [group] = groupBosses(
      nodes,
      regions,
      { ...DEFAULT_BOSS_FILTERS, scope: "mandatory" },
      progress(["godrick"]),
      "es",
    );
    expect(group!.count).toMatchObject({ done: 1, total: 3 });
  });

  it("una región solo se oculta si todo lo que tiene está oculto", () => {
    expect(isRegionHidden("liurnia", nodes, (id) => id === "rennala")).toBe(false);
    expect(isRegionHidden("liurnia", nodes, (id) => ["rennala", "liurnia-south"].includes(id))).toBe(true);
  });
});

describe("filtros en la URL", () => {
  it("lee una URL antigua con hideDefeated=1 como «pendientes»", () => {
    expect(parseBossFilters(new URLSearchParams("hideDefeated=1")).status).toBe("pending");
    expect(parseBossFilters(new URLSearchParams("hideDefeated=1&status=lost")).status).toBe("lost");
  });

  it("ida y vuelta, ignorando valores desconocidos", () => {
    const filters: BossFilters = {
      q: "x",
      scope: "mandatory",
      region: "liurnia",
      min: 10,
      max: 20,
      status: "locked",
    };
    expect(parseBossFilters(bossFiltersToParams(filters))).toEqual(filters);
    expect(parseBossFilters(new URLSearchParams("scope=x&status=y&min=abc&max=9999"))).toEqual({
      ...DEFAULT_BOSS_FILTERS,
      max: 713,
    });
    expect(bossFiltersToParams(DEFAULT_BOSS_FILTERS).toString()).toBe("");
  });
});

describe("bossProgress", () => {
  it("cuenta bosses y derrotados", () => {
    expect(bossProgress(nodes, new Set(["margit", "stormhill"]))).toEqual({ total: 4, defeated: 1 });
  });
});

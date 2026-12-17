import { describe, expect, it } from "vitest";
import { DEFAULT_BOSS_FILTERS, bossProgress, groupBosses } from "../src/progress/bosses";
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
const ids = (groups: ReturnType<typeof groupBosses>) =>
  groups.map((g) => [g.region?.id, g.zones.map((z) => [z.zone?.id, z.bosses.map((b) => b.id)])]);

describe("groupBosses", () => {
  it("ordena regiones por orden del mapa, y zonas y bosses por nivel", () => {
    expect(ids(groupBosses(nodes, regions, DEFAULT_BOSS_FILTERS, new Set(), "es"))).toEqual([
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
      ids(groupBosses(nodes, regions, { ...f, ...over }, new Set(done), "es"));
    expect(run({ scope: "mandatory" })).toEqual([["limgrave", [["stormhill", ["margit"]]]]]);
    expect(run({ scope: "remembrance", hideDefeated: true }, ["godrick"])).toEqual([
      ["liurnia", [["liurnia-south", ["rennala"]]]],
    ]);
    expect(run({ q: "MARG" })).toEqual([["limgrave", [["stormhill", ["margit"]]]]]);
  });
});

describe("bossProgress", () => {
  it("cuenta bosses y derrotados", () => {
    expect(bossProgress(nodes, new Set(["margit", "stormhill"]))).toEqual({ total: 4, defeated: 1 });
  });
});

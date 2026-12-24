import { describe, expect, it } from "vitest";
import { loadMap, loadProgress } from "../scripts/lib/data";
import { computeProgress } from "../src/engine";
import { DEFAULT_MAP_FILTERS, buildPins, matchesPin } from "../src/map/pins";
import { checkIntegrity, progressNodes, type Collectible } from "../src/model";
import { loadGenerated } from "../scripts/lib/data";

const { data, errors } = loadProgress();
const nodes = progressNodes(data);
const map = loadMap().data;
const byId = new Map(data.collectibles.map((c) => [c.id, c]));
const graceOf = (c: Collectible) => map.graces.find((g) => g.id === c.place!.grace)!.name.en;
const statusOf = (id: string, completed: string[] = []) =>
  computeProgress(nodes, data.npcs, { completed, npcStates: {}, level: 1 }).nodes.get(id)!.status;

describe("semillas doradas y lágrimas sagradas", () => {
  it("son nodos válidos, con ids y nombres que no se repiten", () => {
    expect(errors).toEqual([]);
    expect(checkIntegrity(data, loadGenerated().data)).toEqual([]);
    const names = data.collectibles.map((c) => c.name.es);
    expect(new Set(names).size).toBe(names.length);
  });

  it("recuento: 41 semillas y 12 lágrimas", () => {
    const count = (tag: string) => data.collectibles.filter((c) => c.tags?.includes(tag)).length;
    expect(count("golden-seed")).toBe(41);
    expect(count("sacred-tear")).toBe(12);
  });

  it.each([
    // Lugares conocidos del juego: semillas…
    ["golden-seed-1046360100", "Fort Haight West", "limgrave-east"],
    ["golden-seed-10000730", "Secluded Cell", "stormveil-castle"],
    ["golden-seed-14000990", "Schoolhouse Classroom", "raya-lucaria-academy"],
    // …y lágrimas.
    ["sacred-tear-1046380100", "Third Church of Marika", "limgrave-east"],
    ["sacred-tear-1043350100", "Church of Pilgrimage", "weeping-peninsula-overworld"],
    ["sacred-tear-1054550800", "First Church of Marika", "mountaintops-of-the-giants"],
  ])("%s está en %s", (id, grace, zone) => {
    const node = byId.get(id)!;
    expect(graceOf(node)).toBe(grace);
    expect(node.zone).toBe(zone);
  });

  it("la recompensa de un boss pide derrotarlo", () => {
    const id = "golden-seed-10280";
    expect(statusOf(id)).toBe("locked");
    expect(statusOf(id, ["ulcerated-tree-spirit-fringefolk"])).toBe("available");
  });

  it("la de la capital sin quemar se pierde; la que sigue en la cinérea, no", () => {
    expect(statusOf("golden-seed-11001193", ["leyndell-turned-to-ash"])).toBe("lost");
    expect(statusOf("golden-seed-11000990", ["leyndell-turned-to-ash"])).not.toBe("lost");
  });

  it("salen en el mapa en la capa «upgrade», marcadas si están recogidas", () => {
    const done = new Set(["sacred-tear-1046380100"]);
    const pins = buildPins(map, [], [], done, data.collectibles).filter((p) => p.layer === "upgrade");
    expect(pins).toHaveLength(data.collectibles.length);
    expect(pins.filter((p) => p.collected).map((p) => p.id)).toEqual([...done]);

    // «Amaga el que ja tinc fet» también quita las recogidas.
    const filters = { ...DEFAULT_MAP_FILTERS, layers: ["upgrade" as const], hideDefeated: true };
    const shown = pins.filter((p) => matchesPin(p, { ...filters, map: p.map }));
    expect(shown).toHaveLength(pins.length - 1);
  });
});

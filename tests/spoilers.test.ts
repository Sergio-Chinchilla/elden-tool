import { describe, expect, it } from "vitest";
import { computeProgress } from "../src/engine";
import { maskPins, matchesPin, DEFAULT_MAP_FILTERS, type Pin } from "../src/map/pins";
import type { Npc, ProgressNode, Region } from "../src/model";
import { DEFAULT_BOSS_FILTERS, groupBosses } from "../src/progress/bosses";
import { hiddenByName, hiddenIds } from "../src/progress/spoilers";

const named = (text: string) => ({ es: text, en: text });
const node = (id: string, kind: ProgressNode["kind"], extra: object = {}): ProgressNode =>
  ({
    id,
    kind,
    name: named(id),
    dlc: "base",
    spoilerTier: 0,
    ...(kind === "boss" ? { zone: "start", recommendedLevel: [1, 2], mandatory: false } : {}),
    ...extra,
  }) as ProgressNode;

const locked = { mode: "all", conditions: [{ type: "level", gte: 99 }] };
const nodes = [
  node("start", "zone", { recommendedLevel: [1, 2] }),
  node("godrick", "boss", { spoilerTier: 1, requires: locked }),
  node("step", "quest-step", { npc: "ranni" }),
];
const npcs: Npc[] = [
  { id: "ranni", name: named("Ranni"), dlc: "base", questSteps: ["step"], spoilerTier: 2 },
];
const progress = (completed: string[] = []) =>
  computeProgress(nodes, npcs, { completed, npcStates: {}, level: 1 });
const hidden = (completed: string[] = [], revealed: string[] = [], enabled = true) =>
  [...hiddenIds(nodes, npcs, progress(completed), new Set(revealed), enabled)].sort();

describe("hiddenIds", () => {
  it("oculta nodos bloqueados de más nivel y NPC sin ningún paso hecho, con sus pasos", () => {
    expect(hidden()).toEqual(["godrick", "ranni", "step"]);
    expect(hidden(["step"])).toEqual(["godrick"]);
  });

  it("lo revelado y el modo apagado no ocultan", () => {
    expect(hidden([], ["godrick", "ranni"])).toEqual(["step"]);
    expect(hidden([], [], false)).toEqual([]);
  });

  it("reconoce los nombres sueltos del mapa", () => {
    const records = [...nodes, ...npcs];
    const set = new Set(hidden());
    expect(hiddenByName("godrick", records, set)).toBe("godrick");
    expect(hiddenByName("Ranni, the Witch", records, set)).toBe("ranni");
    expect(hiddenByName("start", records, set)).toBeUndefined();
  });
});

describe("la búsqueda no filtra spoilers", () => {
  it("Bosses: un boss oculto no sale al buscar su nombre", () => {
    const search = (isHidden: (id: string) => boolean) =>
      groupBosses(
        nodes,
        [] as Region[],
        { ...DEFAULT_BOSS_FILTERS, q: "godrick" },
        progress(),
        "es",
        isHidden,
      );
    expect(search(() => false)).toHaveLength(1);
    expect(search((id) => id === "godrick")).toEqual([]);
  });

  it("Mapa: el pin oculto sale como «???» y no se encuentra", () => {
    const pin: Pin = {
      key: "m",
      layer: "boss",
      id: "godrick",
      name: { en: "Godrick" },
      map: "surface",
      x: 0,
      y: 0,
    };
    const [masked] = maskPins([pin], () => "godrick");
    expect(masked!.name).toEqual({ en: "???" });
    expect(maskPins([{ ...pin, layer: "grace" }], () => "godrick")[0]!.name).toEqual({ en: "???" });
    expect(maskPins([{ ...pin, layer: "weapon" }], () => "godrick")[0]!.name).toEqual(pin.name);
    expect(matchesPin(masked!, { ...DEFAULT_MAP_FILTERS, q: "godrick" })).toBe(false);
    expect(matchesPin(pin, { ...DEFAULT_MAP_FILTERS, q: "godrick" })).toBe(true);
  });
});

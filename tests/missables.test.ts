import { describe, expect, it } from "vitest";
import { planMark } from "../src/engine/mark";
import type { Npc, ProgressNode } from "../src/model";
import { findMissables, mergeLosses, type Loss } from "../src/progress/missables";

const node = (id: string, kind: ProgressNode["kind"], extra: object = {}): ProgressNode =>
  ({ id, kind, name: { es: id, en: id }, dlc: "base", spoilerTier: 0, ...extra }) as ProgressNode;
const boss = (id: string) => ({ type: "boss", boss: id, state: "defeated" }) as const;

const npcs = [
  { id: "ana", questSteps: ["meet-ana", "help-ana"], failsIf: { mode: "any", conditions: [boss("b")] } },
] as unknown as Npc[];
const nodes = [
  node("a", "boss"),
  node("b", "boss", {
    requires: { mode: "all", conditions: [{ type: "boss", boss: "a", state: "defeated" }] },
  }),
  node("c", "boss"),
  node("meet-ana", "quest-step", { npc: "ana", lostIf: { mode: "any", conditions: [boss("a")] } }),
  node("help-ana", "quest-step", { npc: "ana" }),
  node("pair", "event", {
    lostIf: { mode: "any", conditions: [{ type: "group", mode: "all", conditions: [boss("a"), boss("c")] }] },
  }),
];
const player = { completed: [] as string[], npcStates: {}, level: 1 };
const short = (list: Loss[]) =>
  list.map((l) => [l.checks.map((c) => (c.type === "boss" ? c.boss : c.type)).join("+"), l.ids]);
const run = (completed: string[] = [], npcStates = {}) =>
  findMissables(nodes, npcs, { ...player, completed, npcStates });

describe("findMissables", () => {
  it("separa lo que está en riesgo de lo de más adelante y junta los grupos «all»", () => {
    const result = run();
    expect(short(result.atRisk)).toEqual([
      ["a", ["meet-ana"]],
      ["a+c", ["pair"]],
    ]);
    expect(short(result.later)).toEqual([["b", ["meet-ana", "help-ana"]]]);
    expect(result.lost).toEqual([]);
  });

  it("lo perdido va con lo que lo ha causado", () => {
    expect(short(run(["a"]).lost)).toEqual([["a", ["meet-ana"]]]);
    expect(short(run(["b"]).lost)).toEqual([
      ["a", ["meet-ana"]],
      ["b", ["help-ana"]],
    ]);
  });

  it("un NPC muerto según el usuario pierde sus pasos", () => {
    expect(short(run([], { ana: "dead" }).lost)).toEqual([["npc", ["meet-ana", "help-ana"]]]);
  });
});

describe("mergeLosses", () => {
  it("junta los desencadenantes que pierden exactamente lo mismo", () => {
    const loss = (id: string, ids: string[]): Loss => ({ key: id, checks: [boss(id)], ids });
    const merged = mergeLosses([loss("a", ["x", "y"]), loss("b", ["y", "x"]), loss("c", ["x"])]);
    expect(merged.map((m) => [m.triggers.length, m.ids])).toEqual([
      [2, ["x", "y"]],
      [1, ["x"]],
    ]);
  });
});

describe("planMark: loses", () => {
  it("avisa de lo que dejaría de poder hacerse, aunque no arrastre nada", () => {
    const plan = planMark("a", [], nodes, npcs, player);
    expect(plan.loses).toEqual(["meet-ana"]);
    expect(plan).toMatchObject({ added: [], needsConfirm: true });
  });

  it("no repite lo que ya estaba perdido", () => {
    expect(planMark("c", [], nodes, npcs, { ...player, completed: ["a"] }).loses).toEqual(["pair"]);
    expect(planMark("c", [], nodes, npcs, player).loses).toEqual([]);
  });
});

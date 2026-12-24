import { describe, expect, it } from "vitest";
import { loadProgress } from "../scripts/lib/data";
import { planMark } from "../src/engine/mark";
import { checkReachability, simulate } from "../src/engine/reachability";
import { progressNodes, type Ending, type ProgressNode } from "../src/model";
import { MAX_NEXT, endingRisks, endingStatuses } from "../src/progress/endings";
import { findMissables } from "../src/progress/missables";
import { hiddenIds } from "../src/progress/spoilers";
import { computeProgress } from "../src/engine";

const node = (id: string, kind: ProgressNode["kind"], extra: object = {}): ProgressNode =>
  ({ id, kind, name: { es: id, en: id }, dlc: "base", spoilerTier: 0, ...extra }) as ProgressNode;
const happened = (event: string) => ({ type: "event", event, state: "happened" }) as const;
const all = (...events: string[]) => ({ mode: "all" as const, conditions: events.map(happened) });
const ending = (id: string, steps: string[], extra: Partial<Ending> = {}): Ending => ({
  id,
  name: { es: id, en: id },
  dlc: "base",
  steps,
  avoid: [],
  blockedIf: all("never"),
  spoilerTier: 3,
  ...extra,
});

const nodes = [
  node("never", "event", { requires: all("never-2") }),
  node("never-2", "event"),
  node("flame", "event"),
  node("rune", "event", { lostIf: all("flame") }),
  node("boss", "event"),
];
const plain = ending("plain", ["boss"], {
  blockedIf: all("flame"),
  avoid: [{ condition: all("flame"), reason: { es: "no", en: "no" } }],
});
const own = ending("own", ["rune", "boss"]);
const player = (...completed: string[]) => ({ completed, npcStates: {}, level: 1 });
const states = (completed: string[], target?: string) =>
  endingStatuses([plain, own], nodes, [], player(...completed), target).map((s) => s.state);

describe("endingStatuses", () => {
  it("el final sin pasos propios solo sale hecho si es el elegido", () => {
    expect(states(["boss"])).toEqual(["open", "open"]);
    expect(states(["boss"], "plain")).toEqual(["done", "open"]);
    expect(states(["boss", "rune"])).toEqual(["open", "done"]);
  });

  it("bloqueado por blockedIf o porque se ha perdido un paso, con el motivo", () => {
    const [a, b] = endingStatuses([plain, own], nodes, [], player("flame"));
    expect(a!.block?.because).toEqual(all("flame"));
    expect(b!.block).toEqual({ lost: ["rune"] });
  });

  it("separa pasos hechos, pendientes y próximos", () => {
    const [, b] = endingStatuses([plain, own], nodes, [], player("rune"));
    expect(b).toMatchObject({ done: ["rune"], pending: ["boss"], next: [{ id: "boss" }] });
  });

  it("si un paso está bloqueado, propone lo que lo desbloquea, sin caer en ciclos", () => {
    const list = [
      node("key", "event"),
      node("door", "event", { requires: all("key") }),
      node("goal", "event", { requires: all("door") }),
      node("loop", "event", { requires: all("loop-2") }),
      node("loop-2", "event", { requires: all("loop") }),
    ];
    const [s] = endingStatuses([ending("e", ["goal", "loop"])], list, [], player());
    expect(s!.next).toEqual([{ id: "key", for: "goal" }]);
  });

  it("si hay varias vías, lo dice; con una sola, no", () => {
    const either = { ...all("a", "b"), mode: "any" as const };
    const next = (...events: string[]) =>
      endingStatuses(
        [ending("e", ["goal"])],
        [...events.map((id) => node(id, "event")), node("goal", "event", { requires: either })],
        [],
        player(),
      )[0]!.next;
    expect(next("a", "b")).toEqual([
      { id: "a", for: "goal", option: true },
      { id: "b", for: "goal", option: true },
    ]);
    expect(next("a")).toEqual([{ id: "a", for: "goal" }]);
  });

  it("con los datos reales siempre hay un próximo paso hasta completar cada final", () => {
    const data = loadProgress().data;
    const list = progressNodes(data);
    for (const end of data.endings) {
      const check = (completed: readonly string[], level: number) => {
        const s = endingStatuses(
          data.endings,
          list,
          data.npcs,
          { completed, npcStates: {}, level },
          end.id,
        ).find((x) => x.ending.id === end.id)!;
        expect(s.next.length).toBeLessThanOrEqual(MAX_NEXT);
        if (s.pending.length > 0) expect(s.next.length, `${end.id}: ${s.pending[0]}`).toBeGreaterThan(0);
      };
      check([], 1);
      expect(simulate(end, list, data.npcs, (marked) => check(marked, 713))).toBeUndefined();
    }
  }, 60000);
});

describe("endingRisks", () => {
  it("avisa de las reglas avoid que ya se pueden incumplir y de lo que pierde un paso", () => {
    expect(endingRisks(plain, nodes, [], player()).avoid).toHaveLength(1);
    expect(endingRisks(own, nodes, [], player()).losses.map((l) => l.ids)).toEqual([["rune"]]);
    expect(endingRisks(own, nodes, [], player("rune")).losses).toEqual([]);
  });
});

describe("riesgos imposibles", () => {
  const list = [
    node("city", "event", { lostIf: all("ash") }),
    node("king", "event", { requires: all("city") }),
    node("ash", "event", { requires: all("king") }),
  ];

  it("no se avisa de perder algo que hay que haber hecho para que pase", () => {
    const trap = ending("trap", ["city"], {
      avoid: [{ condition: all("ash"), before: "city", reason: { es: "no", en: "no" } }],
    });
    expect(endingRisks(trap, list, [], player())).toEqual({ avoid: [], losses: [] });
    expect(findMissables(list, [], player()).later).toEqual([]);
  });
});

describe("planMark: final elegido", () => {
  it("avisa si marcar lo bloquea", () => {
    const plan = planMark("flame", [], nodes, [], player(), plain);
    expect(plan).toMatchObject({ blocksEnding: true, needsConfirm: true });
    expect(planMark("boss", [], nodes, [], player(), plain).blocksEnding).toBe(false);
  });
});

describe("finales y spoilers", () => {
  it("se ocultan con el modo activado hasta que se revelan", () => {
    const progress = computeProgress(nodes, [], player());
    const hidden = (revealed: string[]) =>
      hiddenIds(nodes, [], progress, new Set(revealed), true, [plain]).has("plain");
    expect([hidden([]), hidden(["plain"])]).toEqual([true, false]);
  });
});

describe("checkReachability", () => {
  it("da por buenos los datos reales: a todo se llega y los seis finales se completan", () => {
    const data = loadProgress().data;
    expect(data.endings).toHaveLength(6);
    expect(checkReachability(progressNodes(data), data.npcs, data.endings)).toEqual([]);
  });

  it("señala lo inalcanzable y el final que se bloquea", () => {
    const list = [node("a", "event", { requires: all("b") }), node("b", "event", { requires: all("a") })];
    expect(checkReachability(list, [], []).map((i) => i.id)).toEqual(["a", "b"]);
    const broken = ending("broken", ["flame", "rune"]);
    expect(checkReachability(nodes, [], [broken])).toContainEqual({
      collection: "endings",
      id: "broken",
      message: 'queda bloqueado después del paso "flame"',
    });
  });
});

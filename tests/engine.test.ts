import { describe, expect, it } from "vitest";
import { loadProgress } from "../scripts/lib/data";
import { computeProgress, isSpoiler, reachedTier, type PlayerState } from "../src/engine";
import { progressNodes, type Condition, type Npc, type ProgressNode } from "../src/model";

const name = { es: "x", en: "x" };
const node = (id: string, kind: ProgressNode["kind"], extra: object = {}): ProgressNode =>
  ({
    id,
    kind,
    name,
    dlc: "base",
    spoilerTier: 0,
    ...(kind === "boss" ? { zone: "stormhill", mandatory: false, remembrance: false } : {}),
    ...extra,
  }) as ProgressNode;
const all = (...conditions: Condition["conditions"]): Condition => ({ mode: "all", conditions });
const any = (...conditions: Condition["conditions"]): Condition => ({ mode: "any", conditions });

const nodes = [
  node("stormhill", "zone"),
  node("castle", "zone", { requires: all({ type: "boss", boss: "margit", state: "defeated" }) }),
  node("margit", "boss"),
  node("godrick", "boss", { zone: "castle", implies: ["shortcut"], spoilerTier: 1 }),
  node("shortcut", "event"),
  node("rune", "key-item", {
    requires: all({ type: "boss", boss: "godrick", state: "defeated" }),
    tags: ["great-rune"],
  }),
  node("rune-2", "key-item", { tags: ["great-rune"] }),
  node("burned", "event", { spoilerTier: 3, requires: all({ type: "level", gte: 90 }) }),
  node("capital", "zone", {
    spoilerTier: 2,
    requires: all({ type: "count", tag: "great-rune", gte: 2 }),
    lostIf: any({ type: "event", event: "burned", state: "happened" }),
  }),
  node("step-1", "quest-step", { npc: "irina" }),
  node("step-2", "quest-step", {
    npc: "irina",
    requires: all({ type: "quest-step", step: "step-1", state: "done" }),
  }),
];
const npcs: Npc[] = [
  { id: "irina", name, dlc: "base", questSteps: ["step-1", "step-2"], spoilerTier: 0 },
  {
    id: "edgar",
    name,
    dlc: "base",
    questSteps: [],
    failsIf: any({ type: "npc", npc: "irina", state: "dead" }),
    spoilerTier: 0,
  },
];
const run = (state: Partial<PlayerState> = {}) =>
  computeProgress(nodes, npcs, { completed: [], npcStates: {}, level: 1, ...state });
const status = (id: string, state?: Partial<PlayerState>) => run(state).nodes.get(id)?.status;

describe("computeProgress", () => {
  it("deduce en cadena: requisito simple, implies y zona", () => {
    const { nodes: r } = run({ completed: ["rune"] });
    expect(r.get("rune")).toEqual({ status: "completed" });
    expect(r.get("godrick")).toEqual({ status: "completed", deducedFrom: "rune" });
    expect(r.get("shortcut")).toEqual({ status: "completed", deducedFrom: "godrick" });
    expect(r.get("castle")).toEqual({ status: "completed", deducedFrom: "godrick" });
    expect(r.get("margit")).toEqual({ status: "completed", deducedFrom: "castle" });
    expect(r.get("stormhill")).toEqual({ status: "completed", deducedFrom: "margit" });
  });

  it("bloqueado: explica solo lo que falta", () => {
    const requires = all({ type: "count", tag: "great-rune", gte: 2 });
    expect(run({ completed: ["rune"] }).nodes.get("capital")).toEqual({
      status: "locked",
      because: requires,
    });
    expect(status("capital", { completed: ["rune", "rune-2"] })).toBe("available");
  });

  it("perdido gana a disponible, y explica qué lo provocó", () => {
    const { nodes: r } = run({ completed: ["rune", "rune-2", "burned"] });
    expect(r.get("capital")).toEqual({
      status: "lost",
      because: any({ type: "event", event: "burned", state: "happened" }),
    });
  });

  it("lo completado nunca pasa a perdido", () => {
    expect(status("capital", { completed: ["capital", "burned"] })).toBe("completed");
  });

  it("nivel del personaje", () => {
    expect(status("burned")).toBe("locked");
    expect(status("burned", { level: 90 })).toBe("available");
  });

  it("NPC muerto: sus pasos pendientes se pierden y falla la misión que depende de él", () => {
    const r = run({ completed: ["step-1"], npcStates: { irina: "dead" } });
    expect(r.nodes.get("step-1")?.status).toBe("completed");
    expect(r.nodes.get("step-2")).toEqual({ status: "lost", lostNpc: "irina" });
    expect(r.npcs.get("edgar")).toBe("quest-failed");
  });

  it("misión completada cuando están todos los pasos", () => {
    expect(run({ completed: ["step-2"] }).npcs.get("irina")).toBe("quest-completed");
  });

  it("ignora ids que no existen", () => {
    expect(status("margit", { completed: ["no-existe"] })).toBe("available");
  });
});

describe("zona bloqueada", () => {
  const closed = all({ type: "level", gte: 50 });
  const list = [
    node("castle", "zone", { requires: closed }),
    node("tower", "zone", { parent: "castle" }),
    node("king", "boss", { zone: "castle" }),
    node("ghost", "boss", {
      zone: "tower",
      requires: any({ type: "level", gte: 60 }, { type: "level", gte: 70 }),
    }),
  ];
  const at = (level: number, completed: string[] = []) =>
    computeProgress(list, [], { completed, npcStates: {}, level }).nodes;

  it("lo que hay dentro también está bloqueado, y el motivo es la zona", () => {
    expect(at(1).get("king")).toEqual({
      status: "locked",
      because: all({ type: "zone", zone: "castle", state: "reached" }),
    });
    expect(at(1).get("tower")?.status).toBe("locked");
  });

  it("suma los requisitos propios sin perder que basta con uno", () => {
    expect(at(1).get("ghost")?.because?.conditions).toEqual([
      { type: "zone", zone: "tower", state: "reached" },
      { type: "group", ...any({ type: "level", gte: 60 }, { type: "level", gte: 70 }) },
    ]);
  });

  it("se abre cuando se puede entrar en la zona, aunque no se haya marcado", () => {
    expect(at(50).get("king")?.status).toBe("available");
    expect(at(50).get("ghost")?.status).toBe("locked");
    expect(at(1, ["castle"]).get("king")?.status).toBe("available");
  });
});

describe("modo sin spoilers", () => {
  it("oculta lo bloqueado de un nivel mayor que el alcanzado", () => {
    const start = run();
    expect(reachedTier(nodes, start)).toBe(0);
    const capital = nodes.find((n) => n.id === "capital")!;
    expect(isSpoiler(capital, start, 0)).toBe(true);
    expect(isSpoiler(capital, start, 2)).toBe(false);
    expect(isSpoiler(nodes[0]!, start, 0)).toBe(false);
  });
});

describe("datos reales", () => {
  const { data } = loadProgress();
  it("la Gran Runa de Godrick deduce a Godrick, el castillo y a Margit", () => {
    const { nodes: r } = computeProgress(progressNodes(data), data.npcs, {
      completed: ["godricks-great-rune"],
      npcStates: {},
      level: 1,
    });
    for (const id of ["godrick", "stormveil-castle", "margit"]) expect(r.get(id)?.status).toBe("completed");
  });

  it("desmarcar la Gran Runa hace desaparecer las cuatro deducciones", () => {
    const deduced = ["godrick", "stormveil-castle", "margit", "stormhill"];
    const run = (completed: string[]) =>
      computeProgress(progressNodes(data), data.npcs, { completed, npcStates: {}, level: 1 }).nodes;
    const marked = run(["godricks-great-rune"]);
    for (const id of deduced) expect(marked.get(id)?.deducedFrom).toBeDefined();
    const unmarked = run([]);
    for (const id of deduced) expect(unmarked.get(id)?.status).not.toBe("completed");
  });
});

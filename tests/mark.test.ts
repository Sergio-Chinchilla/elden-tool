import { describe, expect, it } from "vitest";
import { loadProgress } from "../scripts/lib/data";
import { closeImplications, computeProgress, type PlayerState } from "../src/engine";
import { planMark } from "../src/engine/mark";
import { progressNodes, type Condition, type ProgressNode } from "../src/model";
import { groupByRegion } from "../src/progress/groups";

const data = loadProgress().data;
const nodes = progressNodes(data);
const player: PlayerState = { completed: [], npcStates: {}, level: 1 };
const plan = (id: string, chosen: string[] = [], completed: string[] = []) =>
  planMark(id, chosen, nodes, data.npcs, { ...player, completed });

const node = (id: string, kind: ProgressNode["kind"], extra: object = {}): ProgressNode =>
  ({ id, kind, name: { es: id, en: id }, dlc: "base", spoilerTier: 0, ...extra }) as ProgressNode;
const reached = (zone: string) => ({ type: "zone", zone, state: "reached" }) as const;
const happened = (event: string) => ({ type: "event", event, state: "happened" }) as const;
const all = (...conditions: Condition["conditions"]): Condition => ({ mode: "all", conditions });
const any = (...conditions: Condition["conditions"]): Condition => ({ mode: "any", conditions });

describe("closeImplications", () => {
  const list = [
    node("a", "zone"),
    node("b", "event"),
    node("both", "event", { requires: all(reached("a"), happened("b")) }),
    node("either", "event", { requires: any(reached("a"), happened("b")) }),
  ];
  const close = (id: string) => [...closeImplications(new Map(list.map((n) => [n.id, n])), [id]).keys()];

  it("deduce todos los requisitos obligatorios y ninguno de un «basta con uno»", () => {
    expect(close("both")).toEqual(["both", "a", "b"]);
    expect(close("either")).toEqual(["either"]);
  });
});

describe("planMark: Mesa Redonda", () => {
  const id = "roundtable-hold-reached";
  const keys = plan(id).choices[0]!.options.map((o) => o.key);

  it("pregunta por las tres opciones y sin elegir nada marca solo la mesa", () => {
    const result = plan(id);
    expect(result.choices).toHaveLength(1);
    expect(result.choices[0]!.options.map((o) => o.ids)).toEqual([
      ["margit"],
      ["liurnia-south"],
      ["caelid-south"],
    ]);
    expect(result).toMatchObject({ needsConfirm: true, mark: [id], added: [] });
  });

  it("elegir un boss marca el boss y arrastra su zona; el grupo sigue a la vista", () => {
    const result = plan(id, [keys[0]!]);
    expect(result.mark).toEqual([id, "margit"]);
    expect(result.added).toContain("stormhill");
    expect(result.added).not.toContain("margit");
    expect(result.choices.map((c) => c.node)).toContain(id);
  });

  it("se pueden elegir dos, y una zona arrastra lo suyo", () => {
    const result = plan(id, [keys[0]!, keys[1]!]);
    expect(result.mark).toEqual([id, "margit", "liurnia-south"]);
    const done = computeProgress(nodes, data.npcs, { ...player, completed: result.mark });
    for (const added of result.added) expect(done.nodes.get(added)?.status).toBe("completed");
  });

  it("ignora lo elegido que no es una opción y no pregunta si ya se cumple", () => {
    expect(plan(id, ["nope"]).mark).toEqual([id]);
    expect(plan(id, [], ["margit"]).choices).toEqual([]);
    expect(plan(id, [], ["margit"]).needsConfirm).toBe(false);
  });
});

describe("planMark: otros casos", () => {
  it("«any» dentro de «all»: arrastra lo obligatorio y pregunta por el resto", () => {
    const result = plan("roderika-arrive-roundtable");
    expect(result.added).toContain("roundtable-hold-reached");
    expect(result.choices.map((c) => c.node)).toContain("roderika-arrive-roundtable");
    // La Mesa Redonda, que se marca de rebote, también tiene su «basta con uno».
    expect(result.choices.map((c) => c.node)).toContain("roundtable-hold-reached");
  });

  const synthetic = [
    node("zone", "zone"),
    node("boss", "boss", { zone: "zone" }),
    node("a", "event"),
    node("b", "event"),
    node("both", "event", { requires: all(happened("a"), happened("b")) }),
    node("chain", "event", { requires: all(happened("both")) }),
    node("x", "event", { requires: all(happened("y")) }),
    node("y", "event", { requires: all(happened("x")) }),
    node("m", "event", { requires: any(happened("n"), happened("a")) }),
    node("n", "event", { requires: all(happened("m")) }),
  ];
  const run = (id: string, chosen: string[] = []) => planMark(id, chosen, synthetic, [], player);

  it("todos obligatorios y requisitos encadenados", () => {
    expect(run("both")).toMatchObject({ added: ["a", "b"], choices: [], needsConfirm: true });
    expect(run("chain").added).toEqual(["both", "a", "b"]);
  });

  it("deducir solo la zona no pregunta", () => {
    expect(run("boss")).toMatchObject({ added: ["zone"], needsConfirm: false });
  });

  it("termina aunque haya ciclos", () => {
    expect(run("x").added).toEqual(["y"]);
    const first = run("m");
    const second = run("m", [first.choices[0]!.options[0]!.key]);
    expect(second.mark).toEqual(["m", "n"]);
  });
});

describe("recuento por grupo", () => {
  it("no depende del filtro de estado", () => {
    const progress = computeProgress(nodes, data.npcs, { ...player, completed: ["margit"] });
    const all = groupByRegion(nodes, data.regions, progress, "boss", "all");
    const done = groupByRegion(nodes, data.regions, progress, "boss", "completed");
    expect(done).toHaveLength(1);
    expect(done[0]!.count).toEqual(all.find((g) => g.region?.id === done[0]!.region?.id)!.count);
    expect(done[0]!.count.total).toBeGreaterThan(done[0]!.nodes.length);
  });
});

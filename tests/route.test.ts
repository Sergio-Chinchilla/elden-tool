import { describe, expect, it } from "vitest";
import { loadProgress } from "../scripts/lib/data";
import { computeProgress } from "../src/engine";
import { progressNodes, type ProgressNode } from "../src/model";
import { MAX_LOCKED, levelGap, suggestRoute } from "../src/progress/route";

const node = (id: string, kind: ProgressNode["kind"], extra: object = {}): ProgressNode =>
  ({ id, kind, name: { es: id, en: id }, dlc: "base", spoilerTier: 0, ...extra }) as ProgressNode;
const zone = (id: string, min: number, extra: object = {}) =>
  node(id, "zone", { recommendedLevel: [min, min + 10], ...extra });
const needs = (event: string) => ({
  mode: "all",
  conditions: [{ type: "event", event, state: "happened" }],
});

const nodes = [
  zone("low", 1),
  zone("mid", 30),
  zone("mid-main", 35),
  zone("high", 80),
  zone("empty", 1),
  ...[100, 90, 95, 120, 110, 130].map((min) => zone(`shut-${min}`, min, { requires: needs("key") })),
  node("key", "event"),
  node("b-low", "boss", { zone: "low" }),
  node("b-mid", "boss", { zone: "mid" }),
  node("b-main", "boss", { zone: "mid-main", mandatory: true }),
  node("b-high", "boss", { zone: "high" }),
];
const route = (level: number, completed: string[] = []) =>
  suggestRoute(nodes, computeProgress(nodes, [], { completed, npcStates: {}, level }), level);
const order = (level: number, completed: string[] = []) =>
  route(level, completed).zones.map((z) => z.zone.id);

describe("suggestRoute", () => {
  it("ordena por distancia al rango, después lo obligatorio y después el nivel mínimo", () => {
    expect(order(1)).toEqual(["low", "empty", "mid", "mid-main", "high"]);
    expect(order(38)).toEqual(["mid-main", "mid", "low", "empty", "high"]);
    expect(order(85)[0]).toBe("high");
  });

  it("una zona alcanzada sin nada pendiente no sale; con algo pendiente, sí", () => {
    expect(order(1, ["empty"])).not.toContain("empty");
    expect(order(1, ["low"])).toContain("low");
    expect(order(1, ["b-low"])).not.toContain("low");
  });

  it("lista las 5 próximas bloqueadas por nivel", () => {
    expect(route(1).locked.map((z) => z.id)).toEqual([
      "shut-90",
      "shut-95",
      "shut-100",
      "shut-110",
      "shut-120",
    ]);
    expect(MAX_LOCKED).toBe(5);
  });

  it("dice cuántos niveles faltan o sobran", () => {
    expect([levelGap(18, [30, 40]), levelGap(35, [30, 40]), levelGap(45, [30, 40])]).toEqual([-12, 0, 5]);
  });

  it("partida vacía empieza por limgrave-west", () => {
    const data = loadProgress().data;
    const all = progressNodes(data);
    const progress = computeProgress(all, data.npcs, { completed: [], npcStates: {}, level: 1 });
    expect(suggestRoute(all, progress, 1).zones[0]!.zone.id).toBe("limgrave-west");
  });
});

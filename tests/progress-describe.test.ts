import { describe, expect, it } from "vitest";
import { describeCondition } from "../src/progress/describe";

const names: Record<string, string> = {
  margit: "Margit",
  "stormveil-castle": "Velo Tormentoso",
  "great-rune": "Gran Runa",
};
const nameOf = (id: string) => names[id] ?? id;

describe("describeCondition", () => {
  it("convierte cada comprobación en una clave de texto con el nombre", () => {
    expect(
      describeCondition(
        {
          mode: "all",
          conditions: [
            { type: "boss", boss: "margit", state: "defeated" },
            { type: "zone", zone: "stormveil-castle", state: "reached" },
            { type: "level", gte: 40 },
          ],
        },
        nameOf,
      ),
    ).toEqual({
      mode: "all",
      items: [
        { key: "condition.boss.defeated", params: { name: "Margit" } },
        { key: "condition.zone.reached", params: { name: "Velo Tormentoso" } },
        { key: "condition.level", params: { level: 40 } },
      ],
    });
  });

  it("anida los subgrupos y usa el id si no encuentra el nombre", () => {
    expect(
      describeCondition(
        {
          mode: "any",
          conditions: [
            { type: "count", tag: "great-rune", gte: 2 },
            { type: "group", mode: "all", conditions: [{ type: "npc", npc: "ranni", state: "dead" }] },
          ],
        },
        nameOf,
      ),
    ).toEqual({
      mode: "any",
      items: [
        { key: "condition.count", params: { name: "Gran Runa", count: 2 } },
        { mode: "all", items: [{ key: "condition.npc.dead", params: { name: "ranni" } }] },
      ],
    });
  });
});

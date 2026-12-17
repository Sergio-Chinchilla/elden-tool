import { describe, expect, it } from "vitest";
import { loadCurated } from "../scripts/lib/data";
import { collectImageUses } from "../scripts/lib/game-images";

describe("collectImageUses", () => {
  const base = loadCurated().data;

  it("devuelve [] si nadie tiene imagen", () => {
    expect(collectImageUses(base)).toEqual([]);
  });

  it("encuentra el boss con imagen", () => {
    const bosses = base.bosses.map((b) =>
      b.id === "margit"
        ? {
            ...b,
            image: {
              src: "/elden-tool/media/game/margit.webp",
              source: "https://eldenring.wiki.gg/wiki/Margit",
            },
          }
        : b,
    );
    expect(collectImageUses({ ...base, bosses })).toEqual([
      { collection: "bosses", id: "margit", file: "margit.webp" },
    ]);
  });
});

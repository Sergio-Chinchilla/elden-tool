import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadCurated, ROOT } from "../scripts/lib/data";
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

describe("imágenes del juego", () => {
  /** Rutas (desde la raíz) de las imágenes que hay en una carpeta, sin contar public/media/game. */
  const imagesIn = (dir: string): string[] =>
    readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
      const path = `${dir}/${entry.name}`;
      if (entry.isDirectory()) return path === "public/media/game" ? [] : imagesIn(path);
      return /\.(webp|png|jpe?g|gif|avif|bmp)$/i.test(entry.name) ? [path] : [];
    });

  it("no hay ninguna fuera de public/media/game/ (así se pueden retirar de golpe)", () => {
    expect([...imagesIn("public"), ...imagesIn("src")]).toEqual([]);
  });
});

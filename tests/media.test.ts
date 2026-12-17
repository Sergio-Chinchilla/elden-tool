import { describe, expect, it } from "vitest";
import { gameImageSrc } from "../src/media";

const img = { src: "/elden-tool/media/game/margit.webp", source: "https://eldenring.wiki.gg/wiki/Margit" };

describe("gameImageSrc", () => {
  it("devuelve la ruta si están activadas", () => expect(gameImageSrc(img, true)).toBe(img.src));
  it("devuelve undefined si están desactivadas", () => expect(gameImageSrc(img, false)).toBeUndefined());
  it("devuelve undefined si no hay imagen", () => expect(gameImageSrc(undefined, true)).toBeUndefined());
});

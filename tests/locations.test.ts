import { describe, expect, it } from "vitest";
import { createProject, directionOf, parseCompassList, plain } from "../scripts/lib/locations";
import { loadMap } from "../scripts/lib/data";

describe("parseCompassList", () => {
  it("lee las dos formas del fichero: lista directa y JSON.parse", () => {
    const direct = `export const A: readonly T[] = [\n  {"id":1},\n  {"id":2},\n];`;
    const packed = `export const A: readonly T[] =\n  JSON.parse(${JSON.stringify('[{"id":1},{"id":2}]')}) as readonly T[];`;
    expect(parseCompassList(direct)).toEqual([{ id: 1 }, { id: 2 }]);
    expect(parseCompassList(packed)).toEqual([{ id: 1 }, { id: 2 }]);
  });
});

describe("createProject", () => {
  const project = createProject([
    { srcMapId: "m10_00_00", master: "M00", srcX: 0, srcZ: 0, addX: 10499, addZ: 9830 },
  ]);

  it("mundo abierto: casillas de 256, 512 y 1024 m", () => {
    expect(project("m60_43_31_00", 0, 0)).toEqual({ map: "surface", x: 3968, y: 8576 });
    expect(project("m60_10_08_02", 0, 0)).toEqual({ map: "surface", x: 3584, y: 7936 });
  });

  it("mazmorras: se trasladan con su punto de referencia; sin él no hay posición", () => {
    expect(project("m10_00_00_00", -234, 350)).toEqual({ map: "surface", x: 3097, y: 6460 });
    expect(project("m99_00_00_00", 0, 0)).toBeUndefined();
  });
});

describe("directionOf", () => {
  const from = { x: 100, y: 100 };
  it("la y crece hacia el sur", () => {
    expect(directionOf(from, { x: 100, y: 0 })).toBe("n");
    expect(directionOf(from, { x: 200, y: 200 })).toBe("se");
    expect(directionOf(from, { x: 0, y: 100 })).toBe("w");
  });
});

it("plain ignora acentos, apóstrofos y mayúsculas", () => {
  expect(plain("Varré’s Bouquet")).toBe("varres bouquet");
});

describe("datos importados", () => {
  const { data } = loadMap();
  const graceName = (id: string) => data.graces.find((g) => g.id === id)?.name.en;
  const first = (id: string) => data.itemLocations.find((i) => i.id === id)?.places[0];

  // Sitios conocidos del juego: si cambia la proyección o el cruce de datos, fallan.
  it.each([
    ["uchigatana", "pickup", "Deathtouched Catacombs"],
    ["moonveil", "reward", "Rear Gael Tunnel Entrance"],
    ["claymore", "pickup", "Behind the Castle"],
    ["torch", "shop", "Church of Elleh"],
    ["axe-of-godrick", "remembrance", "Godrick the Grafted"],
    ["dark-moon-greatsword", "reward", "Cathedral of Manus Celes"],
  ])("%s: %s cerca de %s", (id, source, grace) => {
    const place = first(id);
    expect(place?.source).toBe(source);
    expect(graceName(place!.grace)).toBe(grace);
  });
});

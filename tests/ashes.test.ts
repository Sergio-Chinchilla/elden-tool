import { describe, expect, it } from "vitest";
import { addTakesAsh, convertAshes, SUBTYPE_BY_MOUNT } from "../scripts/lib/ashes";
import { loadGenerated, loadMap } from "../scripts/lib/data";
import { SUBTYPE_BY_WEAPON_TYPE } from "../scripts/lib/regulation";
import { ashesFor, canMount, filterAshes, parseAshFilters } from "../src/catalog/ashes";
import type { CatalogItem, GeneratedItem } from "../src/model";

const mounts = Object.keys(SUBTYPE_BY_MOUNT).map((c) => `canMountWep_${c}`);
const gem = (id: number, name: string, art: number, affinity: number, ...on: string[]) =>
  [id, name, art, affinity, ...mounts.map((c) => (on.includes(c.slice(12)) ? 1 : 0))].join(",");
const gems = [
  ["ID", "Name", "swordArtsParamId", "defaultWepAttr", ...mounts].join(","),
  gem(10, "test gem 1", 100, 0, "katana"),
  gem(100, "Ash of War: Lion's Claw", 100, 0, "katana"),
  gem(10000, "Ash of War: Lion's Claw", 100, 1, "SwordLarge", "katana"),
  gem(40000, "Ash of War: Through and Through", 400, 0, "BowLarge"),
  gem(200000, "Ash of War: Dryleaf Whirlwind", 100, 0, "HandToHand"),
].join("\n");
const arts = [
  "ID,useMagicPoint_L2,useMagicPoint_R1",
  "100,20,-1",
  // Postura o disparo: L2 no cuesta y el PF lo gasta el ataque.
  "400,0,9",
].join("\n");

describe("convertAshes", () => {
  const ashes = convertAshes(
    gems,
    arts,
    { 10000: "Ash of War: Lion's Claw" },
    { 10000: "Ceniza de Guerra: Garra de león" },
    new Set(["through-and-through"]),
  );

  it("quita filas de prueba, el prefijo del nombre y añade sufijo si el id ya existe", () => {
    expect(ashes.map((a) => a.id)).toEqual([
      "dryleaf-whirlwind",
      "lions-claw",
      "through-and-through-ash-of-war",
    ]);
  });

  it("lee afinidad, PF, tipos de arma y DLC", () => {
    expect(ashes[1]).toEqual({
      id: "lions-claw",
      category: "ash-of-war",
      name: { en: "Lion's Claw", es: "Garra de león" },
      dlc: "base",
      requirements: {},
      fpCost: 20,
      affinity: "heavy",
      mountsOn: ["greatsword", "katana"],
    });
    expect(ashes[0]).toMatchObject({ dlc: "sote", name: { en: "Dryleaf Whirlwind" } });
    expect(ashes[2]).toMatchObject({ fpCost: 9, mountsOn: ["greatbow"] });
  });
});

it("addTakesAsh marca solo las armas con gemMountType 2", () => {
  const items = [{ name: { en: "Great Épée" } }, { name: { en: "Torchpole" } }] as GeneratedItem[];
  expect(addTakesAsh(items, "Name,gemMountType\nGreat Epee,2\nTorchpole,0")).toBe(1);
  expect(items.map((i) => i.takesAsh)).toEqual([true, undefined]);
});

describe("datos importados", () => {
  const all = Object.values(loadGenerated().data).flat() as unknown as CatalogItem[];
  const byId = (id: string) => all.find((i) => i.id === id)!;

  it.each([
    ["lions-claw", "heavy", 20],
    ["hoarfrost-stomp", "cold", 10],
    ["bloodhounds-step", "keen", 5],
  ])("%s", (id, affinity, fpCost) => {
    expect(byId(id)).toMatchObject({ category: "ash-of-war", affinity, fpCost });
  });

  it("los tipos de arma existen en el catálogo", () => {
    const known = new Set(Object.values(SUBTYPE_BY_WEAPON_TYPE));
    expect(Object.values(SUBTYPE_BY_MOUNT).filter((s) => !known.has(s))).toEqual([]);
  });

  it("compatibilidad: por tipo y solo en armas que admiten cenizas", () => {
    expect(canMount(byId("uchigatana"), byId("unsheathe"))).toBe(true);
    expect(canMount(byId("claymore"), byId("unsheathe"))).toBe(false);
    // Somber: no se le puede cambiar la habilidad.
    expect(ashesFor(byId("moonveil"), all, "ca")).toEqual([]);
    // De forja normal, pero con la habilidad fija.
    expect(ashesFor(byId("great-club"), all, "ca")).toEqual([]);
    // Los arcos no cambian de afinidad, pero sí de ceniza.
    expect(canMount(byId("longbow"), byId("mighty-shot"))).toBe(true);
  });

  it("filtra por afinidad y tipo desde la URL", () => {
    const filters = parseAshFilters(new URLSearchParams("affinity=keen&type=katana&q=sabueso"));
    expect(filterAshes(all, filters, "es").map((i) => i.id)).toEqual(["bloodhounds-step"]);
    expect(parseAshFilters(new URLSearchParams("affinity=x&type=%3C"))).toEqual({
      q: "",
      affinity: "",
      type: "",
    });
  });

  it.each([
    ["storm-stomp", "grace-76111", "pickup"],
    ["kick", "grace-76118", "shop"],
    ["spinning-weapon", "grace-71006", "shop"],
  ])("ubicación conocida: %s", (id, grace, source) => {
    const places = loadMap().data.itemLocations.find((l) => l.id === id)?.places;
    expect(places?.[0]).toMatchObject({ grace, source });
  });
});

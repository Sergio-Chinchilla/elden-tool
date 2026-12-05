import { describe, expect, it } from "vitest";
import ca from "../data/i18n/ca.json";
import es from "../data/i18n/es.json";
import en from "../data/i18n/en.json";
import { localize, localizeName, translate } from "../src/i18n/translate";

describe("textos de la interfaz", () => {
  it("los tres idiomas tienen exactamente las mismas claves", () => {
    const keys = Object.keys(ca).sort();
    expect(Object.keys(es).sort()).toEqual(keys);
    expect(Object.keys(en).sort()).toEqual(keys);
  });

  it("sustituye parámetros", () => {
    expect(translate("ca", "home.summary", { nodes: 5, items: 0 })).toBe(
      "Dades carregades: 5 nodes de progrés, 0 objectes.",
    );
  });
});

describe("nombres del juego", () => {
  const name = { es: "Margit, el Augurio Caído", en: "Margit, the Fell Omen" };

  it("en catalán usa el nombre oficial en español si no hay traducción", () => {
    expect(localize(name, "ca")).toBe(name.es);
  });

  it("usa la traducción al catalán cuando existe", () => {
    expect(localize({ ...name, ca: "Necrolimbo" }, "ca")).toBe("Necrolimbo");
    expect(localize(name, "en")).toBe(name.en);
  });
});

describe("localizeName", () => {
  it("cae al español y luego al inglés", () => {
    expect(localizeName({ en: "Longsword" }, "ca")).toBe("Longsword");
    expect(localizeName({ en: "Longsword", es: "Espada larga" }, "ca")).toBe("Espada larga");
    expect(localizeName({ en: "Longsword", es: "Espada larga", ca: "Espasa llarga" }, "ca")).toBe(
      "Espasa llarga",
    );
    expect(localizeName({ en: "Longsword", es: "Espada larga" }, "en")).toBe("Longsword");
    expect(localizeName({ en: "Longsword" }, "es")).toBe("Longsword");
  });
});

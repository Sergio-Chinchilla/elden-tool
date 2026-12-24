import { describe, expect, it } from "vitest";
import { createEmptySave, exportFileName, parseSave } from "../src/storage/save";

describe("partida guardada", () => {
  it("una partida vacía es válida", () => {
    const result = parseSave(createEmptySave("0.1.0"));
    expect(result.ok).toBe(true);
  });

  it("migra la versión 1: la build gana nombre y «a dos manos» sin perder nada", () => {
    const v1 = {
      ...createEmptySave("0.1.0"),
      schemaVersion: 1,
      completed: ["margit"],
      build: { items: ["moonveil"], affinities: {} },
    };
    const result = parseSave(v1);
    expect(result).toMatchObject({
      ok: true,
      save: {
        schemaVersion: 3,
        completed: ["margit"],
        build: { name: "", items: ["moonveil"], twoHanded: false, ashes: {} },
      },
    });
  });

  it("migra la versión 2: la build gana las cenizas sin perder nada", () => {
    const current = createEmptySave("0.1.0");
    const build = {
      name: "Katana",
      items: ["uchigatana"],
      affinities: { uchigatana: "keen" },
      twoHanded: true,
      startingClass: "samurai",
    };
    const result = parseSave({ ...current, schemaVersion: 2, completed: ["margit"], build });
    expect(result.ok && result.save.build).toEqual({ ...build, ashes: {} });
    expect(result.ok && result.save.completed).toEqual(["margit"]);
  });

  it("descarta la ceniza si ella o su arma ya no existen", () => {
    const save = createEmptySave("0.1.0");
    save.build = { ...save.build, items: ["uchigatana"], ashes: { uchigatana: "kick", claymore: "removed" } };
    const result = parseSave(save, new Set(["uchigatana", "claymore", "kick"]));
    expect(result.ok && result.save.build.ashes).toEqual({ uchigatana: "kick" });
    expect(result.ok && result.discardedIds).toEqual(["removed"]);
  });

  it("acepta el ejemplo de la documentación", () => {
    const example = {
      schemaVersion: 1,
      app: "elden-tool",
      dataVersion: "1.0.0",
      updatedAt: "2026-11-19T15:00:00+01:00",
      player: {
        name: "Mi partida",
        level: 72,
        startingClass: "astrologer",
        stats: { vig: 30, min: 20, end: 15, str: 12, dex: 14, int: 40, fai: 7, arc: 9 },
      },
      completed: ["margit", "godrick", "rennala", "erdtree-burned"],
      npcStates: { ranni: "alive", fia: "quest-failed" },
      targetEnding: "age-of-stars",
      build: { items: ["meteorite-staff", "rock-sling"], affinities: {} },
      settings: { spoilerMode: true, language: "es" },
    };
    expect(parseSave(example).ok).toBe(true);
  });

  it("descarta ids desconocidos y los informa", () => {
    const save = { ...createEmptySave("0.1.0"), completed: ["margit", "removed-boss"] };
    const result = parseSave(save, new Set(["margit"]));
    expect(result.ok && result.save.completed).toEqual(["margit"]);
    expect(result.ok && result.discardedIds).toEqual(["removed-boss"]);
  });

  it("rechaza ficheros de otra aplicación", () => {
    expect(parseSave({ ...createEmptySave("0.1.0"), app: "otra" }).ok).toBe(false);
    expect(parseSave(null).ok).toBe(false);
  });

  it("nombra el fichero exportado con la fecha", () => {
    expect(exportFileName(new Date("2026-12-03T10:00:00Z"))).toBe("elden-tool-2026-12-03.json");
  });
});

describe("idiomas", () => {
  it("una partida nueva empieza en catalán", () => {
    expect(createEmptySave("0.1.0").settings.language).toBe("ca");
  });

  it("las partidas guardadas en español o inglés siguen siendo válidas", () => {
    for (const language of ["es", "en"] as const) {
      const save = createEmptySave("0.1.0");
      expect(parseSave({ ...save, settings: { ...save.settings, language } }).ok).toBe(true);
    }
  });
});

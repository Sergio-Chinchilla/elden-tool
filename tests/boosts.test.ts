import { describe, expect, it } from "vitest";
import { addBoosts } from "../scripts/lib/boosts";
import type { GeneratedItem } from "../src/model";

const item = (en: string): GeneratedItem => ({
  id: en.toLowerCase().replace(/\s+/g, "-"),
  category: "catalyst",
  name: { en },
  dlc: "base",
  requirements: {},
});

const csv = [
  "ID,Name,spEffectMsgId0,spEffectMsgId1,spEffectMsgId2",
  "33090000,Carian Regal Scepter,1104,-1,-1",
  "33090100,Carian Regal Scepter,1101,-1,-1",
  "34070000,Frenzied Flame Seal,1116,6700,-1",
  "6020000,Great Epee,-1,-1,-1",
  "1,Mystery Staff,1999,-1,-1",
].join("\r\n");

describe("addBoosts", () => {
  it("usa la primera fila del nombre, ignora alteraciones y compara sin acentos", () => {
    const items = [item("Carian Regal Scepter"), item("Frenzied Flame Seal"), item("Great Épée")];

    expect(addBoosts(items, csv)).toBe(2);
    expect(items.map((i) => i.boosts)).toEqual([
      ["full-moon-sorcery"],
      ["frenzied-flame-incantations"],
      undefined,
    ]);
  });

  it("falla con un efecto que no conoce, para no perderlo sin avisar", () => {
    expect(() => addBoosts([item("Mystery Staff")], csv)).toThrow("1999");
  });
});

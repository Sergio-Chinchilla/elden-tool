import { describe, expect, it } from "vitest";
import ca from "../data/i18n/ca.json";
import { CATEGORY_FILTERS, DLC_FILTERS, SORTS, UPGRADE_FILTERS } from "../src/catalog/filter";
import { labelKey, type LabelGroup } from "../src/catalog/labels";
import { SPELL_KINDS } from "../src/catalog/spells";
import { AFFINITIES, BOOSTED_SPELLS, DamageTypeSchema, STATS, StatusEffectSchema } from "../src/model";
import { SUBTYPE_BY_WEAPON_TYPE } from "../scripts/lib/regulation";

const groups: [LabelGroup, readonly string[]][] = [
  ["subtype", Object.values(SUBTYPE_BY_WEAPON_TYPE)],
  ["stat", STATS],
  ["affinity", AFFINITIES],
  ["damage", DamageTypeSchema.options],
  ["status", StatusEffectSchema.options],
  ["boost", BOOSTED_SPELLS],
  ["family", BOOSTED_SPELLS],
  ["spellKind", SPELL_KINDS],
  ["category", ["sorcery", "incantation"]],
  ["category", CATEGORY_FILTERS],
  ["upgrade", UPGRADE_FILTERS],
  ["dlc", DLC_FILTERS],
  ["sort", SORTS],
];

describe("textos del catálogo", () => {
  it.each(groups)("hay traducción para cada valor de %s", (group, values) => {
    const missing = values.filter((v) => !(labelKey(group, v) in ca));
    expect(missing).toEqual([]);
  });
});

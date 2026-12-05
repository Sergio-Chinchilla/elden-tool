import {
  CATEGORY_FILTERS,
  DLC_FILTERS,
  UPGRADE_FILTERS,
  WEAPON_STATS,
  type CatalogFilters,
} from "../../catalog/filter";
import { labelKey } from "../../catalog/labels";
import { useI18n } from "../../i18n";
import { DamageTypeSchema, StatusEffectSchema, type Grade } from "../../model";
import { ChoiceChips } from "../ChoiceChips";

const GRADES: readonly Grade[] = ["S", "A", "B", "C", "D", "E"];

interface Props {
  filters: CatalogFilters;
  subtypes: string[];
  set: <K extends keyof CatalogFilters>(key: K, value: CatalogFilters[K]) => void;
}

/**
 * Todos los filtros, agrupados de arriba abajo de lo más general a lo más concreto.
 * El mismo componente se pinta en la barra lateral (pantalla ancha) o en la ventana de filtros (móvil).
 */
export function WeaponFilters({ filters, subtypes, set }: Props) {
  const { t } = useI18n();
  const any = t("catalog.any");

  return (
    <div className="filter-groups">
      <ChoiceChips
        legend={t("catalog.filter.category")}
        value={filters.category}
        onChange={(v) => set("category", v)}
        options={CATEGORY_FILTERS.map((c) => ({ value: c, label: t(labelKey("category", c)) }))}
      />

      <label className="filter-group">
        <span className="filter-label">{t("catalog.filter.subtype")}</span>
        <select value={filters.subtype} onChange={(e) => set("subtype", e.target.value)}>
          <option value="">{any}</option>
          {subtypes.map((s) => (
            <option key={s} value={s}>
              {t(labelKey("subtype", s))}
            </option>
          ))}
        </select>
      </label>

      <ChoiceChips
        legend={t("catalog.filter.scaling")}
        value={filters.stat}
        onChange={(v) => set("stat", v)}
        options={[
          { value: "" as const, label: any },
          ...WEAPON_STATS.map((s) => ({ value: s, label: t(labelKey("stat", s)) })),
        ]}
      />
      {filters.stat && (
        <div className="filter-subgroup">
          <ChoiceChips
            legend={t("catalog.filter.minGrade")}
            value={filters.minGrade}
            onChange={(v) => set("minGrade", v)}
            options={GRADES.map((g) => ({ value: g, label: g, className: "chip-grade" }))}
          />
          <ChoiceChips
            legend={t("catalog.filter.maxGrade")}
            value={filters.maxGrade}
            onChange={(v) => set("maxGrade", v)}
            options={GRADES.map((g) => ({ value: g, label: g, className: "chip-grade" }))}
          />
          <p className="filter-hint">{t("catalog.filter.gradeHint")}</p>
          <label className="switch">
            <input
              type="checkbox"
              checked={filters.anyAffinity}
              onChange={(e) => set("anyAffinity", e.target.checked)}
            />
            <span>{t("catalog.filter.anyAffinity")}</span>
          </label>
        </div>
      )}

      <ChoiceChips
        legend={t("catalog.filter.damage")}
        value={filters.damage}
        onChange={(v) => set("damage", v)}
        options={[
          { value: "" as const, label: any },
          ...DamageTypeSchema.options.map((d) => ({
            value: d,
            label: t(labelKey("damage", d)),
            className: `chip-dot pill-${d}`,
          })),
        ]}
      />

      <ChoiceChips
        legend={t("catalog.filter.status")}
        value={filters.status}
        onChange={(v) => set("status", v)}
        options={[
          { value: "" as const, label: any },
          ...StatusEffectSchema.options.map((s) => ({
            value: s,
            label: t(labelKey("status", s)),
            className: `chip-dot pill-${s}`,
          })),
        ]}
      />

      <ChoiceChips
        legend={t("catalog.filter.upgrade")}
        value={filters.upgrade}
        onChange={(v) => set("upgrade", v)}
        options={UPGRADE_FILTERS.map((u) => ({ value: u, label: t(labelKey("upgrade", u)) }))}
      />

      <ChoiceChips
        legend={t("catalog.filter.dlc")}
        value={filters.dlc}
        onChange={(v) => set("dlc", v)}
        options={DLC_FILTERS.map((d) => ({ value: d, label: t(labelKey("dlc", d)) }))}
      />

      <label className="switch">
        <input
          type="checkbox"
          checked={filters.infusable}
          onChange={(e) => set("infusable", e.target.checked)}
        />
        <span>{t("catalog.filter.infusable")}</span>
      </label>
    </div>
  );
}

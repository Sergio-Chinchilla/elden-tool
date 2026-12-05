import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  CATEGORY_FILTERS,
  DEFAULT_FILTERS,
  DLC_FILTERS,
  SORTS,
  UPGRADE_FILTERS,
  WEAPON_STATS,
  applyFilters,
  countAdvancedFilters,
  filtersToParams,
  parseFilters,
  subtypesOf,
  type CatalogFilters,
} from "../catalog/filter";
import { labelKey } from "../catalog/labels";
import { isSpell } from "../catalog/spells";
import { useI18n } from "../i18n";
import { DamageTypeSchema, StatusEffectSchema, type CatalogItem, type Grade } from "../model";
import { useGameData } from "../state/GameDataContext";

const GRADES: readonly Grade[] = ["S", "A", "B", "C", "D", "E"];

export function WeaponsPage() {
  const { t, n, language } = useI18n();
  const { items: allItems } = useGameData();
  // Esta sección es solo de armas, escudos y catalizadores: los hechizos tienen la suya.
  const items = useMemo(() => allItems.filter((i) => !isSpell(i)), [allItems]);
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => parseFilters(params), [params]);
  const results = useMemo(() => applyFilters(items, filters, language), [items, filters, language]);
  const subtypes = useMemo(() => subtypesOf(items), [items]);
  const advanced = countAdvancedFilters(filters);
  // La sección «Más filtros» empieza abierta si la URL ya trae alguno.
  const [showMore, setShowMore] = useState(advanced > 0);

  /** Cambia un filtro y actualiza la URL (sin añadir una entrada al historial por cada tecla). */
  const set = <K extends keyof CatalogFilters>(key: K, value: CatalogFilters[K]) =>
    setParams(filtersToParams({ ...filters, [key]: value }), { replace: true });

  return (
    <section className="stack catalog">
      <h2 className="page-title">{t("nav.weapons")}</h2>

      <form className="catalog-filters" onSubmit={(e) => e.preventDefault()} role="search">
        <label className="field catalog-search">
          {t("catalog.search")}
          <input type="search" value={filters.q} onChange={(e) => set("q", e.target.value)} />
        </label>

        <label className="field">
          {t("catalog.filter.category")}
          <select
            value={filters.category}
            onChange={(e) => set("category", e.target.value as CatalogFilters["category"])}
          >
            {CATEGORY_FILTERS.map((c) => (
              <option key={c} value={c}>
                {t(labelKey("category", c))}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          {t("catalog.filter.subtype")}
          <select value={filters.subtype} onChange={(e) => set("subtype", e.target.value)}>
            <option value="">{t("catalog.any")}</option>
            {subtypes.map((s) => (
              <option key={s} value={s}>
                {t(labelKey("subtype", s))}
              </option>
            ))}
          </select>
        </label>

        <details className="catalog-more" open={showMore} onToggle={(e) => setShowMore(e.currentTarget.open)}>
          <summary>{t("catalog.moreFilters", { count: advanced })}</summary>
          <div className="catalog-filters">
            <fieldset className="field catalog-scaling">
              <legend>{t("catalog.filter.scaling")}</legend>
              <div className="row">
                <select
                  aria-label={t("catalog.filter.scalingStat")}
                  value={filters.stat}
                  onChange={(e) => set("stat", e.target.value as CatalogFilters["stat"])}
                >
                  <option value="">{t("catalog.any")}</option>
                  {WEAPON_STATS.map((s) => (
                    <option key={s} value={s}>
                      {t(labelKey("stat", s))}
                    </option>
                  ))}
                </select>
                <select
                  aria-label={t("catalog.filter.minGrade")}
                  value={filters.minGrade}
                  disabled={!filters.stat}
                  onChange={(e) => set("minGrade", e.target.value as Grade)}
                >
                  {GRADES.map((g) => (
                    <option key={g} value={g}>
                      {t("catalog.filter.gradeOrBetter", { grade: g })}
                    </option>
                  ))}
                </select>
              </div>
              <label className="field-inline">
                <input
                  type="checkbox"
                  checked={filters.anyAffinity}
                  disabled={!filters.stat}
                  onChange={(e) => set("anyAffinity", e.target.checked)}
                />
                {t("catalog.filter.anyAffinity")}
              </label>
            </fieldset>

            <label className="field">
              {t("catalog.filter.damage")}
              <select
                value={filters.damage}
                onChange={(e) => set("damage", e.target.value as CatalogFilters["damage"])}
              >
                <option value="">{t("catalog.any")}</option>
                {DamageTypeSchema.options.map((d) => (
                  <option key={d} value={d}>
                    {t(labelKey("damage", d))}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              {t("catalog.filter.status")}
              <select
                value={filters.status}
                onChange={(e) => set("status", e.target.value as CatalogFilters["status"])}
              >
                <option value="">{t("catalog.any")}</option>
                {StatusEffectSchema.options.map((s) => (
                  <option key={s} value={s}>
                    {t(labelKey("status", s))}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              {t("catalog.filter.upgrade")}
              <select
                value={filters.upgrade}
                onChange={(e) => set("upgrade", e.target.value as CatalogFilters["upgrade"])}
              >
                {UPGRADE_FILTERS.map((u) => (
                  <option key={u} value={u}>
                    {t(labelKey("upgrade", u))}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              {t("catalog.filter.dlc")}
              <select
                value={filters.dlc}
                onChange={(e) => set("dlc", e.target.value as CatalogFilters["dlc"])}
              >
                {DLC_FILTERS.map((d) => (
                  <option key={d} value={d}>
                    {t(labelKey("dlc", d))}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              {t("catalog.filter.sort")}
              <select
                value={filters.sort}
                onChange={(e) => set("sort", e.target.value as CatalogFilters["sort"])}
              >
                {SORTS.map((s) => (
                  <option key={s} value={s}>
                    {t(labelKey("sort", s))}
                  </option>
                ))}
              </select>
            </label>

            <label className="field-inline">
              <input
                type="checkbox"
                checked={filters.infusable}
                onChange={(e) => set("infusable", e.target.checked)}
              />
              {t("catalog.filter.infusable")}
            </label>
          </div>
        </details>

        <button type="button" onClick={() => setParams(filtersToParams(DEFAULT_FILTERS), { replace: true })}>
          {t("catalog.reset")}
        </button>
      </form>

      <p aria-live="polite" className="muted">
        {t("catalog.results", { count: results.length, total: items.length })}
      </p>

      {results.length === 0 ? (
        <p>{t("catalog.empty")}</p>
      ) : (
        <div className="table-scroll">
          <table className="catalog-table">
            <thead>
              <tr>
                <th scope="col">{t("catalog.col.name")}</th>
                <th scope="col">{t("catalog.col.type")}</th>
                <th scope="col">{t("catalog.col.requirements")}</th>
                <th scope="col">{t("catalog.col.scaling")}</th>
                <th scope="col">{t("catalog.col.damage")}</th>
                <th scope="col">{t("catalog.col.status")}</th>
                <th scope="col">{t("catalog.col.upgrade")}</th>
              </tr>
            </thead>
            <tbody>
              {results.map((item) => (
                <tr key={item.id}>
                  <td>
                    <Link to={`/weapons/${item.id}`} state={{ from: params.toString() }}>
                      {n(item.name)}
                    </Link>
                    {item.dlc === "sote" && <span className="badge">{t("catalog.dlcBadge")}</span>}
                  </td>
                  <td>{item.subtype ? t(labelKey("subtype", item.subtype)) : "—"}</td>
                  <td>
                    <StatList values={item.requirements} />
                  </td>
                  <td>
                    <StatList values={item.scaling ?? {}} />
                  </td>
                  <td>
                    <ValueList group="damage" values={item.baseDamage ?? {}} />
                  </td>
                  <td>
                    <ValueList group="status" values={item.statusBuildup ?? {}} />
                  </td>
                  <td>{t(labelKey("upgrade", item.upgrade ?? "none"))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/** "FOR 10 · DES 12" (atributos en orden fijo). */
export function StatList({
  values,
}: {
  values: CatalogItem["requirements"] | NonNullable<CatalogItem["scaling"]>;
}) {
  const { t } = useI18n();
  const parts = WEAPON_STATS.filter((s) => values[s] !== undefined).map(
    (s) => `${t(labelKey("stat", s))} ${values[s]}`,
  );
  return <>{parts.length > 0 ? parts.join(" · ") : "—"}</>;
}

/** "Físic 110 · Màgic 87" para daño o acumulación de estados. */
export function ValueList({
  group,
  values,
}: {
  group: "damage" | "status";
  values: Record<string, number | undefined>;
}) {
  const { t } = useI18n();
  const parts = Object.entries(values)
    .filter((entry): entry is [string, number] => (entry[1] ?? 0) > 0)
    .map(([k, v]) => `${t(labelKey(group, k))} ${v}`);
  return <>{parts.length > 0 ? parts.join(" · ") : "—"}</>;
}

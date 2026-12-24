import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { filterAshes, isAsh, parseAshFilters, type AshFilters } from "../catalog/ashes";
import { labelKey } from "../catalog/labels";
import { useI18n } from "../i18n";
import { AFFINITIES } from "../model";
import { useGameData } from "../state/GameDataContext";

/** Con más tipos de arma que estos, la tabla dice cuántos son (la ficha los lista todos). */
const MAX_TYPES = 4;

export function AshesPage() {
  const { t, n, language } = useI18n();
  const { items } = useGameData();
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => parseAshFilters(params), [params]);
  const results = useMemo(() => filterAshes(items, filters, language), [items, filters, language]);
  const ashes = useMemo(() => items.filter(isAsh), [items]);
  const typeName = (type: string) => t(labelKey("subtype", type));
  const types = [...new Set(ashes.flatMap((a) => a.mountsOn ?? []))].sort((a, b) =>
    typeName(a).localeCompare(typeName(b), language),
  );

  /** Escribe en la URL solo los filtros que tienen valor. */
  const set = (next: AshFilters) => {
    setParams(new URLSearchParams(Object.entries(next).filter(([, value]) => value !== "")), {
      replace: true,
    });
  };

  return (
    <section className="catalog-page" aria-labelledby="ashes-title">
      <header className="catalog-header">
        <h2 id="ashes-title" className="page-title">
          {t("nav.ashes")}
        </h2>
        <p className="page-lead">{t("section.ashes")}</p>
      </header>

      <div className="catalog-main">
        <div className="catalog-toolbar" role="search">
          <input
            type="search"
            className="search-input"
            aria-label={t("catalog.search")}
            placeholder={t("catalog.searchPlaceholder")}
            value={filters.q}
            onChange={(e) => set({ ...filters, q: e.target.value })}
          />
          <label className="filter-group">
            <span className="filter-label">{t("catalog.detail.affinity")}</span>
            <select
              value={filters.affinity}
              onChange={(e) => set({ ...filters, affinity: e.target.value as AshFilters["affinity"] })}
            >
              <option value="">{t("catalog.any")}</option>
              {AFFINITIES.filter((a) => ashes.some((i) => i.affinity === a)).map((a) => (
                <option key={a} value={a}>
                  {t(labelKey("affinity", a))}
                </option>
              ))}
            </select>
          </label>
          <label className="filter-group">
            <span className="filter-label">{t("catalog.filter.subtype")}</span>
            <select value={filters.type} onChange={(e) => set({ ...filters, type: e.target.value })}>
              <option value="">{t("catalog.any")}</option>
              {types.map((type) => (
                <option key={type} value={type}>
                  {typeName(type)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <p aria-live="polite" className="results-count">
          {t("catalog.results", { count: results.length, total: ashes.length })}
        </p>

        {results.length === 0 ? (
          <p className="panel">{t("catalog.empty")}</p>
        ) : (
          <div className="table-scroll">
            <table className="weapon-table spell-table">
              <caption className="visually-hidden">{t("catalog.tableCaption")}</caption>
              <thead>
                <tr>
                  <th scope="col">{t("catalog.col.name")}</th>
                  <th scope="col">{t("catalog.detail.affinity")}</th>
                  <th scope="col">{t("catalog.col.fp")}</th>
                  <th scope="col">{t("catalog.filter.subtype")}</th>
                </tr>
              </thead>
              <tbody>
                {results.map((ash) => {
                  const mounts = ash.mountsOn ?? [];
                  return (
                    <tr key={ash.id}>
                      <th scope="row" className="cell-name">
                        <Link to={`/ashes/${ash.id}`} state={{ from: params.toString() }}>
                          {n(ash.name)}
                        </Link>
                        {ash.dlc === "sote" && <span className="badge">{t("catalog.dlcBadge")}</span>}
                      </th>
                      <td data-label={t("catalog.detail.affinity")}>
                        {ash.affinity && t(labelKey("affinity", ash.affinity))}
                      </td>
                      <td className="cell-stat" data-label={t("catalog.col.fp")}>
                        {ash.fpCost}
                      </td>
                      <td className="cell-wide" data-label={t("catalog.filter.subtype")}>
                        {mounts.length > MAX_TYPES
                          ? t("catalog.ash.typeCount", { count: mounts.length })
                          : mounts.map(typeName).join(" · ")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

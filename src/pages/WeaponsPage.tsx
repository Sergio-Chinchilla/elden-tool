import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  SORTS,
  activeFilters,
  applyFilters,
  clearAllFilters,
  clearFilter,
  filtersToParams,
  parseFilters,
  scalingRange,
  subtypesOf,
  type ActiveFilterKey,
  type CatalogFilters,
} from "../catalog/filter";
import { labelKey } from "../catalog/labels";
import { isSpell } from "../catalog/spells";
import { WeaponFilters } from "../components/weapons/WeaponFilters";
import { WeaponResults } from "../components/weapons/WeaponResults";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { useI18n } from "../i18n";
import { useGameData } from "../state/GameDataContext";

/** A partir de este ancho los filtros van en una barra lateral fija; por debajo, en una ventana. */
const WIDE = "(min-width: 72rem)";

export function WeaponsPage() {
  const { t, language } = useI18n();
  const { items: allItems } = useGameData();
  // Esta sección es solo de armas, escudos y catalizadores: los hechizos tienen la suya.
  const items = useMemo(() => allItems.filter((i) => !isSpell(i)), [allItems]);
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => parseFilters(params), [params]);
  const results = useMemo(() => applyFilters(items, filters, language), [items, filters, language]);
  const subtypes = useMemo(() => subtypesOf(items), [items]);
  const active = activeFilters(filters);
  const wide = useMediaQuery(WIDE);

  /** Sustituye todos los filtros y actualiza la URL (sin añadir una entrada al historial por cada cambio). */
  const replace = (next: CatalogFilters) => setParams(filtersToParams(next), { replace: true });
  const set = <K extends keyof CatalogFilters>(key: K, value: CatalogFilters[K]) =>
    replace({ ...filters, [key]: value });

  // Ventana de filtros (solo en pantallas estrechas). <dialog> nativo: atrapa el foco y se cierra con Escape.
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (dialogOpen && !wide && !dialog.open) dialog.showModal();
    if ((!dialogOpen || wide) && dialog.open) dialog.close();
  }, [dialogOpen, wide]);

  /** Texto del chip de un filtro activo: «INT B o millor», «Màgic»… */
  const chipLabel = (key: ActiveFilterKey): string => {
    switch (key) {
      case "category":
        return t(labelKey("category", filters.category));
      case "subtype":
        return t(labelKey("subtype", filters.subtype));
      case "stat": {
        const stat = t(labelKey("stat", filters.stat));
        const range = scalingRange(filters);
        const text =
          range.kind === "range"
            ? t("catalog.chip.scalingRange", { stat, min: range.min, max: range.max })
            : range.kind === "exact"
              ? t("catalog.chip.scalingExact", { stat, grade: range.grade })
              : t("catalog.chip.scaling", { stat, grade: range.grade });
        return text + (filters.anyAffinity ? ` (${t("catalog.chip.anyAffinity")})` : "");
      }
      case "damage":
        return t(labelKey("damage", filters.damage));
      case "status":
        return t(labelKey("status", filters.status));
      case "upgrade":
        return t(labelKey("upgrade", filters.upgrade));
      case "dlc":
        return t(labelKey("dlc", filters.dlc));
      case "infusable":
        return t("catalog.chip.infusable");
    }
  };

  const panel = <WeaponFilters filters={filters} subtypes={subtypes} set={set} />;

  const clearAll = (
    <button
      type="button"
      className="link-button"
      disabled={active.length === 0}
      onClick={() => replace(clearAllFilters(filters))}
    >
      {t("catalog.reset")}
    </button>
  );

  return (
    <section className="catalog-page" aria-labelledby="weapons-title">
      <header className="catalog-header">
        <h2 id="weapons-title" className="page-title">
          {t("nav.weapons")}
        </h2>
        <p className="page-lead">{t("section.weapons")}</p>
      </header>

      <div className="catalog-layout">
        {wide && (
          <aside className="filter-panel" aria-labelledby="filters-title">
            <div className="filter-panel-head">
              <h3 id="filters-title">{t("catalog.filters")}</h3>
              {clearAll}
            </div>
            {panel}
          </aside>
        )}

        <div className="catalog-main">
          <div className="catalog-toolbar" role="search">
            <input
              type="search"
              className="search-input"
              aria-label={t("catalog.search")}
              placeholder={t("catalog.searchPlaceholder")}
              value={filters.q}
              onChange={(e) => set("q", e.target.value)}
            />
            {!wide && (
              <button
                type="button"
                className="filters-button"
                aria-haspopup="dialog"
                onClick={() => setDialogOpen(true)}
              >
                {t("catalog.filters")}
                {active.length > 0 && <span className="count-badge">{active.length}</span>}
              </button>
            )}
            <label className="sort-field">
              <span className="sort-label">{t("catalog.filter.sort")}</span>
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
          </div>

          <div className="results-bar">
            <p aria-live="polite" className="results-count">
              {t("catalog.results", { count: results.length, total: items.length })}
            </p>
            {active.length > 0 && (
              <ul className="active-chips" aria-label={t("catalog.activeFilters")}>
                {active.map((key) => {
                  const label = chipLabel(key);
                  return (
                    <li key={key}>
                      <button
                        type="button"
                        className="active-chip"
                        aria-label={t("catalog.removeFilter", { filter: label })}
                        onClick={() => replace(clearFilter(filters, key))}
                      >
                        {label} <span aria-hidden="true">✕</span>
                      </button>
                    </li>
                  );
                })}
                <li>{clearAll}</li>
              </ul>
            )}
          </div>

          {results.length === 0 ? (
            <div className="panel empty-state">
              <p>{t("catalog.empty")}</p>
              {active.length > 0 && clearAll}
            </div>
          ) : (
            <div className="table-scroll" role="region" tabIndex={0} aria-label={t("catalog.tableCaption")}>
              <WeaponResults items={results} from={params.toString()} />
            </div>
          )}
        </div>
      </div>

      <dialog
        ref={dialogRef}
        className="filter-dialog"
        aria-labelledby="filters-dialog-title"
        onClose={() => setDialogOpen(false)}
      >
        {!wide && dialogOpen && (
          <>
            <div className="filter-panel-head">
              <h3 id="filters-dialog-title">{t("catalog.filters")}</h3>
              {clearAll}
              <button type="button" className="icon-button" onClick={() => setDialogOpen(false)}>
                <span aria-hidden="true">✕</span>
                <span className="visually-hidden">{t("catalog.close")}</span>
              </button>
            </div>
            {panel}
            <div className="filter-dialog-foot">
              <button type="button" className="button-primary" onClick={() => setDialogOpen(false)}>
                {t("catalog.showResults", { count: results.length })}
              </button>
            </div>
          </>
        )}
      </dialog>
    </section>
  );
}

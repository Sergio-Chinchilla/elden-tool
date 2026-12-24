import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { labelKey } from "../catalog/labels";
import { SPELL_KINDS, filterSpells, isSpell, parseSpellFilters, type SpellKind } from "../catalog/spells";
import { ChoiceChips } from "../components/ChoiceChips";
import { StatList } from "../components/weapons/values";
import { useI18n } from "../i18n";
import { useGameData } from "../state/GameDataContext";

export function SpellsPage() {
  const { t, n, language } = useI18n();
  const { items } = useGameData();
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => parseSpellFilters(params), [params]);
  const results = useMemo(() => filterSpells(items, filters, language), [items, filters, language]);
  const total = useMemo(() => items.filter(isSpell).length, [items]);

  /** Escribe en la URL solo lo que no es el valor por defecto. */
  const set = (next: { q: string; kind: SpellKind }) => {
    const p = new URLSearchParams();
    if (next.q) p.set("q", next.q);
    if (next.kind !== "all") p.set("kind", next.kind);
    setParams(p, { replace: true });
  };

  return (
    <section className="catalog-page" aria-labelledby="spells-title">
      <header className="catalog-header">
        <h2 id="spells-title" className="page-title">
          {t("nav.spells")}
        </h2>
        <p className="page-lead">{t("section.spells")}</p>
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
          <ChoiceChips
            legend={t("catalog.filter.category")}
            value={filters.kind}
            onChange={(kind) => set({ ...filters, kind })}
            options={SPELL_KINDS.map((k) => ({ value: k, label: t(labelKey("spellKind", k)) }))}
          />
        </div>

        <p aria-live="polite" className="results-count">
          {t("catalog.results", { count: results.length, total })}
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
                  <th scope="col">{t("catalog.col.type")}</th>
                  <th scope="col">{t("catalog.col.requirements")}</th>
                  <th scope="col">{t("catalog.col.fp")}</th>
                  <th scope="col">{t("catalog.col.slots")}</th>
                </tr>
              </thead>
              <tbody>
                {results.map((spell) => (
                  <tr key={spell.id}>
                    <th scope="row" className="cell-name">
                      <Link to={`/spells/${spell.id}`} state={{ from: params.toString() }}>
                        {n(spell.name)}
                      </Link>
                      {spell.dlc === "sote" && <span className="badge">{t("catalog.dlcBadge")}</span>}
                    </th>
                    <td data-label={t("catalog.col.type")}>{t(labelKey("category", spell.category))}</td>
                    <td data-label={t("catalog.col.requirements")}>
                      <StatList values={spell.requirements} />
                    </td>
                    <td className="cell-stat" data-label={t("catalog.col.fp")}>
                      {spell.fpCost}
                    </td>
                    <td className="cell-stat" data-label={t("catalog.col.slots")}>
                      {spell.slots}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

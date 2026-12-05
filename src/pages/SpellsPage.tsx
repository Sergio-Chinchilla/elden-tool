import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { labelKey } from "../catalog/labels";
import { SPELL_KINDS, filterSpells, isSpell, parseSpellFilters, type SpellKind } from "../catalog/spells";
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
    <section className="stack catalog">
      <h2 className="page-title">{t("nav.spells")}</h2>

      <form className="catalog-filters" onSubmit={(e) => e.preventDefault()} role="search">
        <label className="field catalog-search">
          {t("catalog.search")}
          <input type="search" value={filters.q} onChange={(e) => set({ ...filters, q: e.target.value })} />
        </label>
        <label className="field">
          {t("catalog.filter.category")}
          <select
            value={filters.kind}
            onChange={(e) => set({ ...filters, kind: e.target.value as SpellKind })}
          >
            {SPELL_KINDS.map((k) => (
              <option key={k} value={k}>
                {t(labelKey("spellKind", k))}
              </option>
            ))}
          </select>
        </label>
      </form>

      <p aria-live="polite" className="muted">
        {t("catalog.results", { count: results.length, total })}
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
                <th scope="col">{t("catalog.col.fp")}</th>
                <th scope="col">{t("catalog.col.slots")}</th>
              </tr>
            </thead>
            <tbody>
              {results.map((spell) => (
                <tr key={spell.id}>
                  <td>
                    <Link to={`/spells/${spell.id}`} state={{ from: params.toString() }}>
                      {n(spell.name)}
                    </Link>
                    {spell.dlc === "sote" && <span className="badge">{t("catalog.dlcBadge")}</span>}
                  </td>
                  <td>
                    <span className="badge">{t(labelKey("category", spell.category))}</span>
                  </td>
                  <td>
                    <StatList values={spell.requirements} />
                  </td>
                  <td>{spell.fpCost}</td>
                  <td>{spell.slots}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

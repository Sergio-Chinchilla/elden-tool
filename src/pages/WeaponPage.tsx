import { Link, useLocation, useParams } from "react-router-dom";
import { WEAPON_STATS } from "../catalog/filter";
import { labelKey } from "../catalog/labels";
import { isSpell, spellsInGroup } from "../catalog/spells";
import { useI18n } from "../i18n";
import { AFFINITIES } from "../model";
import { useGameData } from "../state/GameDataContext";
import { StatList, ValueList } from "./WeaponsPage";

export function WeaponPage() {
  const { t, n, l, language } = useI18n();
  const { items, tags } = useGameData();
  const { id } = useParams();
  const location = useLocation();
  // Volver a la lista con los mismos filtros con los que se llegó.
  const from = (location.state as { from?: string } | null)?.from;
  const backTo = from ? `/weapons?${from}` : "/weapons";

  const item = items.find((i) => i.id === id && !isSpell(i));
  if (!item) {
    return (
      <section className="stack">
        <p>{t("catalog.notFound")}</p>
        <Link to={backTo}>{t("catalog.back")}</Link>
      </section>
    );
  }

  const name = n(item.name);
  const affinities = AFFINITIES.filter((a) => item.scalingByAffinity?.[a]);
  const itemTags = tags.filter((tag) => item.tags.includes(tag.id));

  return (
    <article className="stack catalog-item">
      <Link to={backTo}>← {t("catalog.back")}</Link>
      <header>
        <h2 className="page-title">{name}</h2>
        {name !== item.name.en && (
          <p className="muted">{t("catalog.detail.englishName", { name: item.name.en })}</p>
        )}
        <p className="row">
          <span className="badge">{t(labelKey("category", item.category))}</span>
          {item.subtype && <span className="badge">{t(labelKey("subtype", item.subtype))}</span>}
          <span className="badge">{t(labelKey("dlc", item.dlc))}</span>
          <span className="badge">{t(labelKey("upgrade", item.upgrade ?? "none"))}</span>
          {item.canInfuse && <span className="badge">{t("catalog.detail.infusable")}</span>}
        </p>
      </header>

      <dl className="catalog-facts">
        <dt>{t("catalog.col.requirements")}</dt>
        <dd>
          <StatList values={item.requirements} />
        </dd>
        <dt>{t("catalog.col.scaling")}</dt>
        <dd>
          <StatList values={item.scaling ?? {}} />
        </dd>
        <dt>{t("catalog.detail.baseDamage")}</dt>
        <dd>
          <ValueList group="damage" values={item.baseDamage ?? {}} />
        </dd>
        <dt>{t("catalog.detail.statusBuildup")}</dt>
        <dd>
          <ValueList group="status" values={item.statusBuildup ?? {}} />
        </dd>
        {item.boosts && (
          <>
            <dt>{t("catalog.detail.boosts")}</dt>
            <dd className="stack">
              {item.boosts.map((b) => (
                <div key={b}>
                  <p>{t(labelKey("boost", b))}</p>
                  {/* Debajo del efecto, los hechizos que potencia, para asociarlos de un vistazo. */}
                  <ul className="catalog-links">
                    {spellsInGroup(items, b, language).map((s) => (
                      <li key={s.id}>
                        <Link to={`/spells/${s.id}`}>{n(s.name)}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </dd>
          </>
        )}
        {itemTags.length > 0 && (
          <>
            <dt>{t("catalog.detail.tags")}</dt>
            <dd>{itemTags.map((tag) => l(tag.name)).join(" · ")}</dd>
          </>
        )}
        {item.acquisition && (
          <>
            <dt>{t("catalog.detail.howToGet")}</dt>
            <dd>{l(item.acquisition.description)}</dd>
          </>
        )}
      </dl>

      {affinities.length > 0 && (
        <section>
          <h3>{t("catalog.detail.scalingByAffinity")}</h3>
          <div className="table-scroll">
            <table className="catalog-table">
              <thead>
                <tr>
                  <th scope="col">{t("catalog.detail.affinity")}</th>
                  {WEAPON_STATS.map((s) => (
                    <th key={s} scope="col">
                      {t(labelKey("stat", s))}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {affinities.map((a) => (
                  <tr key={a}>
                    <th scope="row">{t(labelKey("affinity", a))}</th>
                    {WEAPON_STATS.map((s) => (
                      <td key={s}>{item.scalingByAffinity?.[a]?.[s] ?? "—"}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </article>
  );
}

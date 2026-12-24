import { Suspense, lazy } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ashesFor, isAsh } from "../catalog/ashes";
import { WEAPON_STATS } from "../catalog/filter";
import { labelKey } from "../catalog/labels";
import { isSpell, spellsInGroup } from "../catalog/spells";
import { GameImage } from "../components/GameImage";
import { ItemCard, ItemCardList } from "../components/ItemCard";
import { GradeMark, ValuePills } from "../components/weapons/values";
import { useI18n } from "../i18n";
import { AFFINITIES, type Grade } from "../model";
import { useGameData } from "../state/GameDataContext";

const ItemPlaces = lazy(() =>
  import("../components/map/ItemPlaces").then((m) => ({ default: m.ItemPlaces })),
);

/** Letra de escalado o, si ese atributo no escala, una raya atenuada. */
function GradeCell({ grade }: { grade: Grade | undefined }) {
  return grade && grade !== "-" ? <GradeMark grade={grade} /> : <span className="faint">—</span>;
}

export function WeaponPage() {
  const { t, n, l, language } = useI18n();
  const { items, tags } = useGameData();
  const { id } = useParams();
  const location = useLocation();
  // Volver a la lista con los mismos filtros con los que se llegó.
  const from = (location.state as { from?: string } | null)?.from;
  const backTo = from ? `/weapons?${from}` : "/weapons";

  const item = items.find((i) => i.id === id && !isSpell(i) && !isAsh(i));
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
  const takesSomeAsh = ashesFor(item, items, language).length > 0;

  return (
    <article className="stack catalog-item">
      <Link to={backTo}>← {t("catalog.back")}</Link>
      <header className="sheet-head">
        <GameImage image={item.image} className="game-slot-lg" />
        <div>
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
          {takesSomeAsh && (
            <p>
              <Link className="button" to={`/ashes?type=${item.subtype}`}>
                {t("catalog.detail.compatibleAshes")}
              </Link>
            </p>
          )}
        </div>
      </header>

      <div className="weapon-sheet">
        <div className="sheet-attrs">
          {/* Atributos como en la pantalla de objeto del juego: una columna por atributo. */}
          <div className="table-scroll">
            <table className="stat-table">
              <thead>
                <tr>
                  <td />
                  {WEAPON_STATS.map((s) => (
                    <th key={s} scope="col">
                      {t(labelKey("stat", s))}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">{t("catalog.col.requirements")}</th>
                  {WEAPON_STATS.map((s) => (
                    <td key={s}>{item.requirements[s] ?? <span className="faint">—</span>}</td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">{t("catalog.col.scaling")}</th>
                  {WEAPON_STATS.map((s) => (
                    <td key={s}>
                      <GradeCell grade={item.scaling?.[s]} />
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          <dl className="catalog-facts">
            <dt>{t("catalog.detail.baseDamage")}</dt>
            <dd>
              <ValuePills group="damage" values={item.baseDamage ?? {}} />
            </dd>
            <dt>{t("catalog.detail.statusBuildup")}</dt>
            <dd>
              <ValuePills group="status" values={item.statusBuildup ?? {}} />
            </dd>
            {item.boosts && (
              <>
                <dt>{t("catalog.detail.boosts")}</dt>
                <dd>{item.boosts.map((b) => t(labelKey("boost", b))).join(" · ")}</dd>
              </>
            )}
            {itemTags.length > 0 && (
              <>
                <dt>{t("catalog.detail.tags")}</dt>
                <dd>{itemTags.map((tag) => l(tag.name)).join(" · ")}</dd>
              </>
            )}
          </dl>
        </div>

        <div className="sheet-place">
          <Suspense fallback={null}>
            <ItemPlaces key={item.id} item={item} />
          </Suspense>
        </div>

        {affinities.length > 0 && (
          <section className="sheet-affinities">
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
                        <td key={s}>
                          <GradeCell grade={item.scalingByAffinity?.[a]?.[s]} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      {item.boosts && (
        <section className="stack boosted-spells" aria-labelledby="boosted-title">
          <h3 id="boosted-title">{t("catalog.detail.boostedSpells")}</h3>
          {item.boosts.map((family) => {
            const spells = spellsInGroup(items, family, language);
            const title = t(labelKey("family", family));
            return (
              <div key={family} className="boosted-family">
                <h4>
                  {title} <span className="muted">({spells.length})</span>
                </h4>
                <ItemCardList label={title}>
                  {spells.map((spell) => (
                    <ItemCard
                      key={spell.id}
                      to={`/spells/${spell.id}`}
                      name={n(spell.name)}
                      image={spell.image}
                      badge={spell.dlc === "sote" ? t("catalog.dlcBadge") : undefined}
                      meta={t("catalog.card.fp", { fp: spell.fpCost ?? 0 })}
                    />
                  ))}
                </ItemCardList>
              </div>
            );
          })}
        </section>
      )}
    </article>
  );
}

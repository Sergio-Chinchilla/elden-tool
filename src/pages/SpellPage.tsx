import { Suspense, lazy } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { labelKey } from "../catalog/labels";
import { boostersOf, isSpell } from "../catalog/spells";
import { GameImage } from "../components/GameImage";
import { ItemCard, ItemCardList } from "../components/ItemCard";
import { StatList } from "../components/weapons/values";
import { useI18n } from "../i18n";
import { useGameData } from "../state/GameDataContext";

const ItemPlaces = lazy(() =>
  import("../components/map/ItemPlaces").then((m) => ({ default: m.ItemPlaces })),
);

export function SpellPage() {
  const { t, n } = useI18n();
  const { items } = useGameData();
  const { id } = useParams();
  const location = useLocation();
  // Volver a la lista con los mismos filtros con los que se llegó.
  const from = (location.state as { from?: string } | null)?.from;
  const backTo = from ? `/spells?${from}` : "/spells";

  const spell = items.find((i) => i.id === id && isSpell(i));
  if (!spell) {
    return (
      <section className="stack">
        <p>{t("catalog.notFound")}</p>
        <Link to={backTo}>{t("catalog.backToSpells")}</Link>
      </section>
    );
  }

  const name = n(spell.name);
  const boosters = boostersOf(spell, items);

  return (
    <article className="stack catalog-item">
      <Link to={backTo}>← {t("catalog.backToSpells")}</Link>
      <header className="sheet-head">
        <GameImage image={spell.image} className="game-slot-lg" />
        <div>
          <h2 className="page-title">{name}</h2>
          {name !== spell.name.en && (
            <p className="muted">{t("catalog.detail.englishName", { name: spell.name.en })}</p>
          )}
          <p className="row">
            <span className="badge">{t(labelKey("category", spell.category))}</span>
            <span className="badge">{t(labelKey("dlc", spell.dlc))}</span>
          </p>
        </div>
      </header>

      <dl className="catalog-facts">
        <dt>{t("catalog.col.requirements")}</dt>
        <dd>
          <StatList values={spell.requirements} />
        </dd>
        <dt>{t("catalog.col.fp")}</dt>
        <dd>{spell.fpCost}</dd>
        <dt>{t("catalog.col.slots")}</dt>
        <dd>{spell.slots}</dd>
      </dl>

      <Suspense fallback={null}>
        <ItemPlaces key={spell.id} item={spell} />
      </Suspense>

      {boosters.length > 0 && (
        <section className="stack boosted-spells" aria-labelledby="boosters-title">
          <h3 id="boosters-title">{t("catalog.detail.boostedBy")}</h3>
          <ItemCardList label={t("catalog.detail.boostedBy")}>
            {boosters.map((w) => (
              <ItemCard
                key={w.id}
                to={`/weapons/${w.id}`}
                name={n(w.name)}
                image={w.image}
                badge={w.dlc === "sote" ? t("catalog.dlcBadge") : undefined}
                meta={w.subtype ? t(labelKey("subtype", w.subtype)) : undefined}
              />
            ))}
          </ItemCardList>
        </section>
      )}
    </article>
  );
}

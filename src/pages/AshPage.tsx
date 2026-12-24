import { Suspense, lazy } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { isAsh } from "../catalog/ashes";
import { labelKey } from "../catalog/labels";
import { GameImage } from "../components/GameImage";
import { useI18n } from "../i18n";
import { useGameData } from "../state/GameDataContext";

const ItemPlaces = lazy(() =>
  import("../components/map/ItemPlaces").then((m) => ({ default: m.ItemPlaces })),
);

export function AshPage() {
  const { t, n } = useI18n();
  const { items } = useGameData();
  const { id } = useParams();
  const location = useLocation();
  // Volver a la lista con los mismos filtros con los que se llegó.
  const from = (location.state as { from?: string } | null)?.from;
  const backTo = from ? `/ashes?${from}` : "/ashes";

  const ash = items.find((i) => i.id === id && isAsh(i));
  if (!ash) {
    return (
      <section className="stack">
        <p>{t("catalog.notFound")}</p>
        <Link to={backTo}>{t("catalog.backToAshes")}</Link>
      </section>
    );
  }

  const name = n(ash.name);

  return (
    <article className="stack catalog-item">
      <Link to={backTo}>← {t("catalog.backToAshes")}</Link>
      <header className="sheet-head">
        <GameImage image={ash.image} className="game-slot-lg" />
        <div>
          <h2 className="page-title">{name}</h2>
          {name !== ash.name.en && (
            <p className="muted">{t("catalog.detail.englishName", { name: ash.name.en })}</p>
          )}
          <p className="row">
            <span className="badge">{t(labelKey("category", ash.category))}</span>
            <span className="badge">{t(labelKey("dlc", ash.dlc))}</span>
          </p>
        </div>
      </header>

      <dl className="catalog-facts">
        <dt>{t("catalog.detail.affinity")}</dt>
        <dd>{ash.affinity && t(labelKey("affinity", ash.affinity))}</dd>
        <dt>{t("catalog.col.fp")}</dt>
        <dd>{ash.fpCost}</dd>
      </dl>

      <Suspense fallback={null}>
        <ItemPlaces key={ash.id} item={ash} />
      </Suspense>

      <section className="stack" aria-labelledby="mounts-title">
        <h3 id="mounts-title">{t("catalog.ash.mountsOn")}</h3>
        {/* Cada tipo lleva a la lista de armas filtrada por él. */}
        <ul className="ash-types">
          {ash.mountsOn?.map((type) => (
            <li key={type}>
              <Link className="button" to={`/weapons?subtype=${type}`}>
                {t(labelKey("subtype", type))}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}

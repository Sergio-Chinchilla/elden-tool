import { useState } from "react";
import { Link } from "react-router-dom";
import { useMapData } from "../../hooks/useMapData";
import { useSpoilers } from "../../hooks/useSpoilers";
import { useI18n, type MessageKey } from "../../i18n";
import { describePlace } from "../../map/directions";
import { LAYER_COLORS } from "../../map/leaflet";
import { layerOf } from "../../map/pins";
import type { CatalogItem } from "../../model";
import { ChoiceChips } from "../ChoiceChips";
import { PlaceSnippet } from "./PlaceSnippet";
import { RevealButton } from "../RevealButton";

/** Sección «Dónde está» de la ficha de un arma o hechizo: fragmento de mapa e instrucciones. */
export function ItemPlaces({ item }: { item: CatalogItem }) {
  const { t, n, l } = useI18n();
  const state = useMapData();
  const { hiddenByName } = useSpoilers();
  const [index, setIndex] = useState(0);

  if (state.status !== "ready") {
    return (
      <p className="muted" aria-live="polite">
        {t(state.status === "loading" ? "common.loading" : "place.loadError")}
      </p>
    );
  }

  const { data } = state;
  const found = data.itemLocations.find((i) => i.id === item.id);
  const place = found?.places[index] ?? found?.places[0];
  const grace = place && data.graces.find((g) => g.id === place.grace);
  const note = item.acquisition && <p className="place-note">{l(item.acquisition.description)}</p>;

  if (!found || !place || !grace) {
    return (
      <section className="stack place-section" aria-labelledby="place-title">
        <h3 id="place-title">{t("place.title")}</h3>
        {note ?? <p className="muted">{t("place.unknown")}</p>}
      </section>
    );
  }

  const name = n(item.name);
  const graceName = n(grace.name);
  const layer = layerOf(item) ?? "weapon";
  const hiddenWho = place.who && hiddenByName(place.who.en);
  const steps = describePlace(place, {
    graceName,
    directionName: t(`direction.${place.direction}` as MessageKey),
    whoName: hiddenWho ? "???" : place.who && n(place.who),
  });

  return (
    <section className="stack place-section" aria-labelledby="place-title">
      <h3 id="place-title">{t("place.title")}</h3>
      {found.places.length > 1 && (
        <ChoiceChips
          legend={t("place.choose", { count: found.places.length + (found.more ?? 0) })}
          value={String(found.places.indexOf(place))}
          onChange={(value) => setIndex(Number(value))}
          options={found.places.map((p, i) => ({
            value: String(i),
            label: `${i + 1} · ${t(`place.source.${p.source}` as MessageKey)}`,
          }))}
        />
      )}
      <div className="place">
        <PlaceSnippet
          data={data}
          place={place}
          grace={grace}
          itemName={name}
          graceName={graceName}
          color={LAYER_COLORS[layer]!}
          label={t("place.mapLabel", { name, grace: graceName })}
        />
        <div className="stack">
          <ol className="place-steps">
            {steps.map((s) => (
              <li key={s.key}>{t(s.key, s.params)}</li>
            ))}
          </ol>
          {hiddenWho && <RevealButton ids={[hiddenWho]} />}
          {note}
          <Link
            className="button"
            to={`/map?map=${place.map}&layers=${layer},grace&drops=1&pin=${item.id}:${found.places.indexOf(place)}`}
          >
            {t("place.openMap")}
          </Link>
        </div>
      </div>
    </section>
  );
}

import { useMemo, type CSSProperties } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ChoiceChips } from "../components/ChoiceChips";
import { GameMap } from "../components/map/GameMap";
import { useMapData } from "../hooks/useMapData";
import { useProgress } from "../hooks/useProgress";
import { useSpoilers } from "../hooks/useSpoilers";
import { useI18n, type MessageKey } from "../i18n";
import { describePlace } from "../map/directions";
import { LAYER_COLORS } from "../map/leaflet";
import {
  LAYERS,
  buildPins,
  countByMap,
  mapFiltersToParams,
  maskPins,
  matchesPin,
  parseMapFilters,
  type Layer,
  type MapFilters,
  type Pin,
} from "../map/pins";
import { MAP_IDS, type MapData } from "../model";
import { isBoss } from "../progress/bosses";
import { useGameData } from "../state/GameDataContext";
import { useMark } from "../state/MarkContext";
import { RevealButton } from "../components/RevealButton";

/** La lista de resultados no pasa de aquí: para más, se filtra o se usa el mapa. */
const MAX_LIST = 60;

export function MapPage() {
  const { t } = useI18n();
  const state = useMapData();
  return (
    <section className="page map-page" aria-labelledby="map-title">
      <h2 id="map-title" className="page-title">
        {t("nav.map")}
      </h2>
      <p className="page-lead">{t("section.map")}</p>
      {state.status === "ready" ? (
        <MapExplorer data={state.data} />
      ) : (
        <p className="panel muted" aria-live="polite">
          {t(state.status === "loading" ? "common.loading" : "place.loadError")}
        </p>
      )}
    </section>
  );
}

function MapExplorer({ data }: { data: MapData }) {
  const { t, n, language } = useI18n();
  const { items, nodes } = useGameData();
  const { progress, done: completed } = useProgress();
  const { requestToggle } = useMark();
  const { isHidden, hiddenByName } = useSpoilers();
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => parseMapFilters(params), [params]);
  const pinKey = params.get("pin");

  const all = useMemo(() => {
    const bosses = nodes.filter(isBoss);
    const collectibles = nodes.filter((node) => node.kind === "collectible");
    const curated = new Set([...bosses, ...collectibles].map((node) => node.id));
    return maskPins(buildPins(data, items, bosses, completed, collectibles), (pin) =>
      curated.has(pin.id) ? (isHidden(pin.id) ? pin.id : undefined) : hiddenByName(pin.name.en),
    );
  }, [data, items, nodes, completed, isHidden, hiddenByName]);
  const counts = useMemo(() => countByMap(all, filters), [all, filters]);
  const selected = useMemo(() => all.find((p) => p.key === pinKey), [all, pinKey]);
  const visible = useMemo(
    () =>
      all
        .filter((p) => p.map === filters.map && (p.key === pinKey || matchesPin(p, filters)))
        .sort((a, b) => n(a.name).localeCompare(n(b.name), language)),
    // `n` cambia en cada render; lo que importa es el idioma.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [all, filters, pinKey, language],
  );

  const write = (f: MapFilters, pin?: string | null) => {
    const next = mapFiltersToParams(f);
    if (pin) next.set("pin", pin);
    setParams(next, { replace: true });
  };
  const set = (change: Partial<MapFilters>) => write({ ...filters, ...change });
  const select = (pin: Pin) => write({ ...filters, map: pin.map }, pin.key);
  const toggleLayer = (layer: Layer, on: boolean) =>
    set({ layers: on ? [...filters.layers, layer] : filters.layers.filter((l) => l !== layer) });

  return (
    <>
      <div className="map-toolbar" role="search">
        <input
          type="search"
          className="search-input"
          aria-label={t("map.search")}
          placeholder={t("map.search")}
          value={filters.q}
          onChange={(e) => set({ q: e.target.value })}
        />
        <fieldset className="filter-group">
          <legend className="filter-label">{t("map.show")}</legend>
          <div className="chips">
            {LAYERS.map((layer) => (
              <label
                key={layer}
                className="chip chip-dot"
                style={{ "--pill": LAYER_COLORS[layer] } as CSSProperties}
              >
                <input
                  type="checkbox"
                  checked={filters.layers.includes(layer)}
                  onChange={(e) => toggleLayer(layer, e.target.checked)}
                />
                <span>{t(`map.layer.${layer}` as MessageKey)}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <ChoiceChips
          legend={t("map.which")}
          value={filters.map}
          onChange={(map) => set({ map })}
          options={MAP_IDS.map((id) => ({
            value: id,
            label: `${t(`map.${id}` as MessageKey)} (${counts[id]})`,
          }))}
        />
        <label className="switch">
          <input type="checkbox" checked={filters.drops} onChange={(e) => set({ drops: e.target.checked })} />
          <span>{t("map.drops")}</span>
        </label>
        <label className="switch">
          <input
            type="checkbox"
            checked={filters.hideDefeated}
            onChange={(e) => set({ hideDefeated: e.target.checked })}
          />
          <span>{t("map.hideDone")}</span>
        </label>
      </div>

      <div className="map-layout">
        <GameMap
          data={data}
          map={filters.map}
          pins={visible}
          selected={selected}
          onSelect={select}
          nameOf={(pin) => n(pin.name)}
          label={t("map.label", { map: t(`map.${filters.map}` as MessageKey) })}
        />
        <aside className="map-side stack">
          <div aria-live="polite">
            {selected ? (
              <PinCard
                pin={selected}
                data={data}
                deducedFrom={progress.nodes.get(selected.id)?.deducedFrom}
                onDefeated={requestToggle}
              />
            ) : (
              <p className="panel muted">{t("map.hint")}</p>
            )}
          </div>
          <p className="results-count">{t("map.results", { count: visible.length })}</p>
          <ul className="map-list">
            {visible.slice(0, MAX_LIST).map((pin) => (
              <li key={pin.key}>
                <button
                  type="button"
                  className="map-list-item"
                  aria-pressed={pin.key === pinKey}
                  onClick={() => select(pin)}
                >
                  <span
                    className="map-dot"
                    style={{ "--pill": LAYER_COLORS[pin.layer] } as CSSProperties}
                    aria-hidden="true"
                  />
                  {n(pin.name)}
                  <span className="muted">{t(`map.layer.${pin.layer}` as MessageKey)}</span>
                </button>
              </li>
            ))}
          </ul>
          {visible.length > MAX_LIST && <p className="muted">{t("map.more", { count: MAX_LIST })}</p>}
        </aside>
      </div>
    </>
  );
}

/** Ficha del punto elegido: qué es, cómo se llega y a dónde ir desde aquí. */
function PinCard({
  pin,
  data,
  deducedFrom,
  onDefeated,
}: {
  pin: Pin;
  data: MapData;
  /** Si el boss está derrotado por deducción: id de aquello de lo que se deduce. */
  deducedFrom?: string;
  onDefeated: (id: string, defeated: boolean) => void;
}) {
  const { t, n } = useI18n();
  const { nameOf, hiddenByName } = useSpoilers();
  // Quién da el objeto puede ser un boss o NPC que todavía no se quiere ver.
  const hiddenWho = pin.place?.who && hiddenByName(pin.place.who.en);
  const toReveal = pin.hidden ?? hiddenWho;
  const grace = pin.place && data.graces.find((g) => g.id === pin.place!.grace);
  const steps =
    pin.place && grace
      ? describePlace(pin.place, {
          graceName: n(grace.name),
          directionName: t(`direction.${pin.place.direction}` as MessageKey),
          whoName: hiddenWho ? "???" : pin.place.who && n(pin.place.who),
        })
      : [];
  const section = pin.layer === "spell" ? "spells" : pin.layer === "ash" ? "ashes" : "weapons";
  return (
    <article className="panel stack">
      <h3 className="map-card-title">{n(pin.name)}</h3>
      <p className="muted">{t(`map.layer.${pin.layer}` as MessageKey)}</p>
      {steps.length > 0 && (
        <ol className="place-steps">
          {steps.map((s) => (
            <li key={s.key}>{t(s.key, s.params)}</li>
          ))}
        </ol>
      )}
      {toReveal && <RevealButton ids={[toReveal]} />}
      {pin.place && pin.layer !== "upgrade" && (
        <Link className="button" to={`/${section}/${pin.id}`}>
          {t("map.openItem")}
        </Link>
      )}
      {pin.defeated !== undefined && (
        <label className="field-inline field">
          <input
            type="checkbox"
            checked={pin.defeated}
            // Deducido de otra cosa marcada: se cambia en «Progreso».
            disabled={deducedFrom !== undefined}
            onChange={(e) => onDefeated(pin.id, e.target.checked)}
          />
          {t("bosses.defeated")}
        </label>
      )}
      {pin.collected !== undefined && (
        <label className="field-inline field">
          <input
            type="checkbox"
            checked={pin.collected}
            disabled={deducedFrom !== undefined}
            onChange={(e) => onDefeated(pin.id, e.target.checked)}
          />
          {t("map.collected")}
        </label>
      )}
      {deducedFrom && <p className="muted">{t("progress.deducedFrom", { name: nameOf(deducedFrom) })}</p>}
    </article>
  );
}

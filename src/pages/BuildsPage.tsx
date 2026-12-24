import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  EMPTY_BUILD,
  decodeBuild,
  encodeBuild,
  matchesTags,
  memorySlots,
  minimumStats,
  missingStats,
  rankClasses,
  withClass,
} from "../builds";
import { ashesFor, isAsh } from "../catalog/ashes";
import { normalizeText } from "../catalog/filter";
import { labelKey } from "../catalog/labels";
import { isSpell } from "../catalog/spells";
import { ChoiceChips } from "../components/ChoiceChips";
import { StatList } from "../components/weapons/values";
import { useI18n, type MessageKey } from "../i18n";
import {
  AFFINITIES,
  STARTING_CLASSES,
  STATS,
  type Affinity,
  type CatalogItem,
  type PresetBuild,
  type SavedBuild,
  type StartingClass,
  type TagKind,
} from "../model";
import { useGameData } from "../state/GameDataContext";
import { useSave } from "../state/SaveContext";

const CATEGORIES = ["all", "weapon", "shield", "catalyst", "sorcery", "incantation"] as const;
type Category = (typeof CATEGORIES)[number];
const TAG_KINDS: TagKind[] = ["mechanic", "theme", "stat"];
const MAX_RESULTS = 40;

export function BuildsPage() {
  const { t, l } = useI18n();
  const { items, builds } = useGameData();
  const { save, update } = useSave();
  const [params, setParams] = useSearchParams();
  const [message, setMessage] = useState("");
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  // Con ?b=… se enseña la build compartida sin tocar la guardada, hasta que se pulsa «Quedármela».
  const code = params.get("b");
  const shared = useMemo(() => (code ? decodeBuild(code, new Set(byId.keys())) : null), [code, byId]);
  const build = shared ?? save.build;
  const change = (next: Partial<SavedBuild>) => update((s) => ({ ...s, build: { ...s.build, ...next } }));

  const chosen = build.items.flatMap((id) => byId.get(id) ?? []);
  const add = (id: string) => change({ items: [...new Set([...build.items, id])] });
  const remove = (id: string) => {
    const affinities = { ...build.affinities };
    delete affinities[id];
    const ashes = { ...build.ashes };
    delete ashes[id];
    change({ items: build.items.filter((i) => i !== id), affinities, ashes });
  };
  /** Pone o quita la ceniza de un arma. Al ponerla se propone su afinidad (luego se puede cambiar). */
  const setAsh = (weapon: CatalogItem, ashId: string) => {
    const ashes = { ...build.ashes };
    if (ashId) ashes[weapon.id] = ashId;
    else delete ashes[weapon.id];
    const affinity = byId.get(ashId)?.affinity;
    const proposed = affinity && weapon.scalingByAffinity?.[affinity] ? affinity : undefined;
    change({
      ashes,
      ...(proposed ? { affinities: { ...build.affinities, [weapon.id]: proposed } } : {}),
    });
  };
  const load = (preset: PresetBuild) => {
    if (build.items.length > 0 && !window.confirm(t("builds.replaceConfirm"))) return;
    change({ ...EMPTY_BUILD, startingClass: undefined, name: l(preset.name), items: preset.items });
  };

  const share = async () => {
    const url = `${window.location.href.split("#")[0]}#/builds?b=${encodeBuild(build)}`;
    try {
      await navigator.clipboard.writeText(url);
      setMessage(t("builds.copied"));
    } catch {
      window.prompt(t("builds.copyManually"), url);
    }
  };

  return (
    <section className="page builds-page" aria-labelledby="builds-title">
      <h2 id="builds-title" className="page-title">
        {t("nav.builds")}
      </h2>
      <p className="page-lead">{t("section.builds")}</p>

      {code && !shared && <p role="alert">{t("builds.badLink")}</p>}
      {shared && (
        <div className="panel row">
          <p>{t("builds.sharedNotice")}</p>
          <button
            type="button"
            className="button-primary"
            onClick={() => {
              if (save.build.items.length > 0 && !window.confirm(t("builds.replaceConfirm"))) return;
              update((s) => ({ ...s, build: shared }));
              setParams({}, { replace: true });
            }}
          >
            {t("builds.keep")}
          </button>
          <button type="button" onClick={() => setParams({}, { replace: true })}>
            {t("builds.backToMine")}
          </button>
        </div>
      )}

      <div className="builds-layout">
        <section className="stack builds-own" aria-labelledby="my-build">
          <h3 id="my-build">{build.name || t("builds.mine")}</h3>
          {!shared && (
            <label className="field">
              {t("builds.name")}
              <input
                type="text"
                maxLength={60}
                value={build.name}
                onChange={(e) => change({ name: e.target.value })}
              />
            </label>
          )}
          {chosen.length === 0 ? (
            <p className="panel muted">{t("builds.empty")}</p>
          ) : (
            <ul className="build-items">
              {chosen.map((item) => (
                <BuildItem
                  key={item.id}
                  item={item}
                  affinity={build.affinities[item.id] ?? "standard"}
                  readOnly={shared !== null}
                  onAffinity={(a) => change({ affinities: { ...build.affinities, [item.id]: a } })}
                  ash={build.ashes[item.id] ?? ""}
                  onAsh={(ash) => setAsh(item, ash)}
                  onRemove={() => remove(item.id)}
                />
              ))}
            </ul>
          )}
          <BuildSummary build={build} items={chosen} readOnly={shared !== null} change={change} />
          <div className="row">
            <button type="button" disabled={chosen.length === 0} onClick={share}>
              {t("builds.share")}
            </button>
            {!shared && (
              <button
                type="button"
                disabled={chosen.length === 0}
                onClick={() =>
                  window.confirm(t("builds.clearConfirm")) &&
                  change({ ...EMPTY_BUILD, startingClass: undefined })
                }
              >
                {t("builds.clear")}
              </button>
            )}
          </div>
          <p aria-live="polite">{message}</p>
        </section>

        {!shared && (
          <div className="stack">
            {builds.length > 0 && (
              <section className="stack" aria-labelledby="presets-title">
                <h3 id="presets-title">{t("builds.presets")}</h3>
                <ul className="build-items">
                  {builds.map((preset) => (
                    <li key={preset.id} className="build-item">
                      <div>
                        <strong>{l(preset.name)}</strong>
                        <p className="muted">{l(preset.description)}</p>
                      </div>
                      <button type="button" onClick={() => load(preset)}>
                        {t("builds.usePreset")}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <ItemPicker chosen={build.items} onAdd={add} />
          </div>
        )}
      </div>
    </section>
  );
}

/** Un objeto de la build, con el selector de afinidad y su escalado. */
function BuildItem({
  item,
  affinity,
  readOnly,
  onAffinity,
  ash,
  onAsh,
  onRemove,
}: {
  item: CatalogItem;
  affinity: Affinity;
  readOnly: boolean;
  onAffinity: (affinity: Affinity) => void;
  /** Id de la ceniza puesta, o "" si no lleva. */
  ash: string;
  onAsh: (ash: string) => void;
  onRemove: () => void;
}) {
  const { t, n, language } = useI18n();
  const { items } = useGameData();
  const name = n(item.name);
  // Solo las compatibles: una ceniza que no lo sea (enlace manipulado) se ve como «ninguna».
  const options = ashesFor(item, items, language);
  const mounted = options.find((a) => a.id === ash);
  const scaling = item.scalingByAffinity?.[affinity] ?? item.scaling;
  const affinities = AFFINITIES.filter((a) => item.scalingByAffinity?.[a]);
  return (
    <li className="build-item">
      <div>
        <Link to={`/${isSpell(item) ? "spells" : "weapons"}/${item.id}`}>{name}</Link>
        <p className="muted">
          {t("catalog.col.requirements")}: <StatList values={item.requirements} />
        </p>
        {scaling && (
          <p className="muted">
            {t("catalog.col.scaling")}: <StatList values={scaling} />
          </p>
        )}
        {!isSpell(item) && !item.canInfuse && <p className="muted">{t("builds.noAffinity")}</p>}
        {mounted && <Link to={`/ashes/${mounted.id}`}>{n(mounted.name)}</Link>}
      </div>
      <div className="build-item-actions">
        {affinities.length > 0 && (
          <label>
            <span className="visually-hidden">{t("builds.affinityOf", { name })}</span>
            <select
              value={affinity}
              disabled={readOnly}
              onChange={(e) => onAffinity(e.target.value as Affinity)}
            >
              {affinities.map((a) => (
                <option key={a} value={a}>
                  {t(labelKey("affinity", a))}
                </option>
              ))}
            </select>
          </label>
        )}
        {options.length > 0 && (
          <label>
            <span className="visually-hidden">{t("builds.ashOf", { name })}</span>
            <select value={mounted?.id ?? ""} disabled={readOnly} onChange={(e) => onAsh(e.target.value)}>
              <option value="">{t("builds.noAsh")}</option>
              {options.map((a) => (
                <option key={a.id} value={a.id}>
                  {n(a.name)}
                </option>
              ))}
            </select>
          </label>
        )}
        {!readOnly && (
          <button type="button" aria-label={t("builds.removeItem", { name })} onClick={onRemove}>
            {t("builds.remove")}
          </button>
        )}
      </div>
    </li>
  );
}

/** Atributos mínimos, clase inicial, nivel y huecos de memoria. */
function BuildSummary({
  build,
  items,
  readOnly,
  change,
}: {
  build: SavedBuild;
  items: CatalogItem[];
  readOnly: boolean;
  change: (next: Partial<SavedBuild>) => void;
}) {
  const { t } = useI18n();
  const { save } = useSave();
  const minimum = minimumStats(items, build.twoHanded);
  const best = rankClasses(minimum)[0]!;
  const result = build.startingClass ? withClass(build.startingClass, minimum) : best;
  const missing = missingStats(minimum, save.player.stats);
  const slots = memorySlots(items);
  const className = (c: StartingClass) => t(`class.${c}` as MessageKey);
  if (items.length === 0) return null;

  return (
    <section className="panel stack" aria-labelledby="summary-title">
      <h4 id="summary-title">{t("builds.summary")}</h4>
      <label className="switch">
        <input
          type="checkbox"
          disabled={readOnly}
          checked={build.twoHanded}
          onChange={(e) => change({ twoHanded: e.target.checked })}
        />
        <span>{t("builds.twoHanded")}</span>
      </label>
      <label className="field">
        {t("builds.class")}
        <select
          disabled={readOnly}
          value={build.startingClass ?? ""}
          onChange={(e) =>
            change({ startingClass: (e.target.value || undefined) as StartingClass | undefined })
          }
        >
          <option value="">
            {t("builds.bestClass", { name: className(best.startingClass), level: best.level })}
          </option>
          {STARTING_CLASSES.map((c) => (
            <option key={c} value={c}>
              {className(c)}
            </option>
          ))}
        </select>
      </label>
      <p>
        <strong>{t("builds.minLevel", { level: result.level })}</strong>
      </p>
      <ul className="build-stats">
        {STATS.map((stat) => (
          <li key={stat} className={minimum[stat] ? "is-required" : ""}>
            <span>{t(labelKey("stat", stat))}</span>
            <strong>{result.stats[stat]}</strong>
          </li>
        ))}
      </ul>
      {slots > 0 && <p>{t("builds.slots", { count: slots })}</p>}
      {Object.keys(missing).length > 0 && (
        <p>
          {t("builds.missing")} <StatList values={missing} />
        </p>
      )}
    </section>
  );
}

/** Buscador del catálogo por nombre, categoría y etiquetas. */
function ItemPicker({ chosen, onAdd }: { chosen: string[]; onAdd: (id: string) => void }) {
  const { t, l, n } = useI18n();
  const { items, tags } = useGameData();
  const [q, setQ] = useState("");
  const [category, setCategory] = useState<Category>("all");
  const [tagIds, setTagIds] = useState<string[]>([]);

  // Solo las etiquetas que tiene algún objeto: una sin objetos no llevaría a ningún resultado.
  const usable = useMemo(() => {
    const used = new Set(items.flatMap((i) => i.tags));
    return tags.filter((tag) => TAG_KINDS.includes(tag.kind) && used.has(tag.id));
  }, [items, tags]);
  const needle = normalizeText(q);
  const selected = usable.filter((tag) => tagIds.includes(tag.id));
  // Las cenizas no se añaden sueltas: se eligen en cada arma de la build.
  const results = items
    .filter((i) => !isAsh(i))
    .filter((i) => category === "all" || i.category === category)
    .filter((i) => matchesTags(i, selected))
    .filter((i) => !needle || normalizeText(`${n(i.name)} ${i.name.en}`).includes(needle))
    .sort((a, b) => n(a.name).localeCompare(n(b.name)));

  return (
    <section className="stack" aria-labelledby="picker-title">
      <h3 id="picker-title">{t("builds.add")}</h3>
      <input
        type="search"
        className="search-input"
        aria-label={t("builds.search")}
        placeholder={t("builds.search")}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <ChoiceChips
        legend={t("builds.category")}
        value={category}
        onChange={setCategory}
        options={CATEGORIES.map((c) => ({ value: c, label: t(labelKey("category", c)) }))}
      />
      {TAG_KINDS.map((kind) => {
        const list = usable.filter((tag) => tag.kind === kind);
        if (list.length === 0) return null;
        return (
          <fieldset key={kind} className="filter-group">
            <legend className="filter-label">{t(`builds.tags.${kind}` as MessageKey)}</legend>
            <div className="chips">
              {list.map((tag) => (
                <label key={tag.id} className="chip">
                  <input
                    type="checkbox"
                    checked={tagIds.includes(tag.id)}
                    onChange={(e) =>
                      setTagIds(e.target.checked ? [...tagIds, tag.id] : tagIds.filter((i) => i !== tag.id))
                    }
                  />
                  <span>{l(tag.name)}</span>
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}
      <p className="results-count" aria-live="polite">
        {t("builds.results", { count: results.length })}
      </p>
      <ul className="build-items">
        {results.slice(0, MAX_RESULTS).map((item) => (
          <li key={item.id} className="build-item">
            <div>
              <strong>{n(item.name)}</strong>
              <p className="muted">
                {t(labelKey("category", item.category))} · <StatList values={item.requirements} />
              </p>
            </div>
            <button
              type="button"
              disabled={chosen.includes(item.id)}
              aria-label={t("builds.addItem", { name: n(item.name) })}
              onClick={() => onAdd(item.id)}
            >
              {t(chosen.includes(item.id) ? "builds.added" : "builds.addShort")}
            </button>
          </li>
        ))}
      </ul>
      {results.length > MAX_RESULTS && <p className="muted">{t("map.more", { count: MAX_RESULTS })}</p>}
    </section>
  );
}

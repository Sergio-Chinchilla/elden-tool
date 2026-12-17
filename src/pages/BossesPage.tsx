import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { ChoiceChips } from "../components/ChoiceChips";
import { ConditionView } from "../components/ConditionView";
import { useI18n } from "../i18n";
import type { Localized } from "../model";
import {
  BOSS_SCOPES,
  DEFAULT_BOSS_FILTERS,
  bossProgress,
  groupBosses,
  type BossFilters,
  type BossScope,
} from "../progress/bosses";
import { describeCondition } from "../progress/describe";
import { useGameData } from "../state/GameDataContext";
import { useSave } from "../state/SaveContext";

/** Lee los filtros de la URL (?q=…&scope=mandatory&hideDefeated=1). */
function parseFilters(params: URLSearchParams): BossFilters {
  const scope = params.get("scope");
  return {
    q: params.get("q") ?? "",
    scope: (BOSS_SCOPES as readonly string[]).includes(scope ?? "") ? (scope as BossScope) : "all",
    hideDefeated: params.get("hideDefeated") === "1",
  };
}

function toParams(f: BossFilters): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.scope !== DEFAULT_BOSS_FILTERS.scope) p.set("scope", f.scope);
  if (f.hideDefeated) p.set("hideDefeated", "1");
  return p;
}

export function BossesPage() {
  const { t, l, language } = useI18n();
  const { nodes, regions, npcs, tags } = useGameData();
  const { save, update } = useSave();
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => parseFilters(params), [params]);
  const completed = useMemo(() => new Set(save.completed), [save.completed]);
  const groups = useMemo(
    () => groupBosses(nodes, regions, filters, completed, language),
    [nodes, regions, filters, completed, language],
  );
  const progress = bossProgress(nodes, completed);

  /** Nombre de cualquier registro por id, para las frases de requisitos. */
  const nameOf = useMemo(() => {
    const names = new Map<string, Localized>();
    for (const x of [...nodes, ...npcs, ...tags]) names.set(x.id, x.name);
    return (id: string) => {
      const name = names.get(id);
      return name ? l(name) : id;
    };
  }, [nodes, npcs, tags, l]);

  const set = (next: Partial<BossFilters>) => setParams(toParams({ ...filters, ...next }), { replace: true });

  /** Marca o desmarca un boss como derrotado (se guarda en la partida, como el resto del progreso). */
  const toggle = (id: string, defeated: boolean) =>
    update((s) => ({
      ...s,
      completed: defeated ? [...new Set([...s.completed, id])] : s.completed.filter((c) => c !== id),
    }));

  return (
    <section className="page bosses-page" aria-labelledby="bosses-title">
      <h2 id="bosses-title" className="page-title">
        {t("nav.bosses")}
      </h2>
      <p className="page-lead">{t("section.bosses")}</p>

      <div className="bosses-progress">
        <span>{t("bosses.progress", { defeated: progress.defeated, total: progress.total })}</span>
        <progress max={Math.max(progress.total, 1)} value={progress.defeated} aria-hidden="true" />
      </div>

      <div className="bosses-toolbar" role="search">
        <input
          type="search"
          className="search-input"
          aria-label={t("bosses.search")}
          placeholder={t("bosses.searchPlaceholder")}
          value={filters.q}
          onChange={(e) => set({ q: e.target.value })}
        />
        <ChoiceChips
          legend={t("bosses.scope")}
          value={filters.scope}
          onChange={(scope) => set({ scope })}
          options={BOSS_SCOPES.map((s) => ({ value: s, label: t(`bosses.scope.${s}`) }))}
        />
        <label className="switch">
          <input
            type="checkbox"
            checked={filters.hideDefeated}
            onChange={(e) => set({ hideDefeated: e.target.checked })}
          />
          <span>{t("bosses.hideDefeated")}</span>
        </label>
      </div>

      {groups.length === 0 ? (
        <p className="panel muted">{progress.total === 0 ? t("bosses.none") : t("bosses.empty")}</p>
      ) : (
        groups.map(({ region, zones }) => (
          <section key={region?.id ?? "?"} className="boss-region">
            <h3>{region ? l(region.name) : t("bosses.noRegion")}</h3>
            {zones.map(({ zone, bosses }) => (
              <section key={zone?.id ?? "?"} className="boss-zone">
                <h4>
                  {zone ? l(zone.name) : t("bosses.noZone")}
                  {zone && (
                    <span className="muted">
                      {" · "}
                      {t("bosses.level", { min: zone.recommendedLevel[0], max: zone.recommendedLevel[1] })}
                    </span>
                  )}
                </h4>
                <ul className="boss-list">
                  {bosses.map((boss) => {
                    const defeated = completed.has(boss.id);
                    const name = l(boss.name);
                    return (
                      <li key={boss.id} className={`boss-card${defeated ? " is-defeated" : ""}`}>
                        <label className="boss-check">
                          <input
                            type="checkbox"
                            checked={defeated}
                            onChange={(e) => toggle(boss.id, e.target.checked)}
                          />
                          <span className="visually-hidden">{t("bosses.markDefeated", { name })}</span>
                        </label>
                        <div className="boss-body">
                          <div className="boss-head">
                            <strong className="boss-name">{name}</strong>
                            {name !== boss.name.en && <span className="muted">{boss.name.en}</span>}
                          </div>
                          <p className="boss-badges">
                            <span className="badge">
                              {t("bosses.level", {
                                min: boss.recommendedLevel[0],
                                max: boss.recommendedLevel[1],
                              })}
                            </span>
                            {boss.mandatory && (
                              <span className="badge badge-accent">{t("bosses.mandatory")}</span>
                            )}
                            {boss.remembrance && <span className="badge">{t("bosses.remembrance")}</span>}
                            {boss.dlc === "sote" && <span className="badge">{t("catalog.dlcBadge")}</span>}
                            {defeated && <span className="badge badge-accent">{t("bosses.defeated")}</span>}
                          </p>
                          {boss.requires && (
                            <div className="boss-requires">
                              <span className="muted">{t("bosses.requires")}</span>
                              <ConditionView condition={describeCondition(boss.requires, nameOf)} />
                            </div>
                          )}
                          {boss.notes && <p className="boss-notes">{l(boss.notes)}</p>}
                          {boss.wikiUrl && (
                            <a href={boss.wikiUrl} target="_blank" rel="noreferrer">
                              {t("bosses.wiki")}
                            </a>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </section>
        ))
      )}
    </section>
  );
}

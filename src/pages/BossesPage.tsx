import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { ChoiceChips } from "../components/ChoiceChips";
import { ConditionView } from "../components/ConditionView";
import { GameImage } from "../components/GameImage";
import { useProgress } from "../hooks/useProgress";
import { useSpoilers } from "../hooks/useSpoilers";
import { useI18n } from "../i18n";
import {
  BOSS_SCOPES,
  DEFAULT_BOSS_FILTERS,
  bossProgress,
  groupBosses,
  type BossFilters,
  type BossScope,
} from "../progress/bosses";
import { useGameData } from "../state/GameDataContext";
import { useMark } from "../state/MarkContext";
import { RevealButton } from "../components/RevealButton";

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
  const { nodes, regions } = useGameData();
  const { progress: state, done: completed } = useProgress();
  const { requestToggle } = useMark();
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => parseFilters(params), [params]);
  const { isHidden, nameOf } = useSpoilers();
  const groups = useMemo(
    () => groupBosses(nodes, regions, filters, completed, language, isHidden),
    [nodes, regions, filters, completed, language, isHidden],
  );
  const progress = bossProgress(nodes, completed);

  const set = (next: Partial<BossFilters>) => setParams(toParams({ ...filters, ...next }), { replace: true });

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
                  {zone ? nameOf(zone.id) : t("bosses.noZone")}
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
                    const hidden = isHidden(boss.id);
                    const name = nameOf(boss.id);
                    return (
                      <li key={boss.id} className={`boss-card${defeated ? " is-defeated" : ""}`}>
                        <label className="boss-check">
                          <input
                            type="checkbox"
                            checked={defeated}
                            // Deducido de otra cosa marcada: se cambia en «Progreso».
                            disabled={state.nodes.get(boss.id)?.deducedFrom !== undefined}
                            onChange={(e) => requestToggle(boss.id, e.target.checked)}
                          />
                          <span className="visually-hidden">{t("bosses.markDefeated", { name })}</span>
                        </label>
                        <div className="boss-body">
                          <div className="boss-head">
                            <strong className="boss-name">{name}</strong>
                            {!hidden && name !== boss.name.en && (
                              <span className="muted">{boss.name.en}</span>
                            )}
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
                          {hidden && <RevealButton ids={[boss.id]} />}
                          {!hidden && boss.requires && (
                            <div className="boss-requires">
                              <span className="muted">{t("bosses.requires")}</span>
                              <ConditionView condition={boss.requires} />
                            </div>
                          )}
                          {!hidden && boss.notes && <p className="boss-notes">{l(boss.notes)}</p>}
                          {!hidden && boss.wikiUrl && (
                            <a href={boss.wikiUrl} target="_blank" rel="noreferrer">
                              {t("bosses.wiki")}
                            </a>
                          )}
                        </div>
                        <GameImage image={hidden ? undefined : boss.image} className="game-slot-md" />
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

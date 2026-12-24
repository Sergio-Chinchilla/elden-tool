import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChoiceChips } from "../components/ChoiceChips";
import { ConditionView } from "../components/ConditionView";
import { GameImage } from "../components/GameImage";
import { FilterDialog } from "../components/FilterDialog";
import { CollapsibleGroup } from "../components/progress/CollapsibleGroup";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { useOpenGroups } from "../hooks/useOpenGroups";
import { useProgress } from "../hooks/useProgress";
import { useSpoilers } from "../hooks/useSpoilers";
import { useI18n, type MessageKey } from "../i18n";
import type { Region } from "../model";
import {
  BOSS_SCOPES,
  BOSS_STATUSES,
  DEFAULT_BOSS_FILTERS,
  MAX_LEVEL,
  bossFiltersToParams,
  bossProgress,
  groupBosses,
  isBoss,
  isRegionHidden,
  parseBossFilters,
  type BossFilters,
} from "../progress/bosses";
import { regionOf } from "../progress/groups";
import { useGameData } from "../state/GameDataContext";
import { useMark } from "../state/MarkContext";
import { useSave } from "../state/SaveContext";
import { RevealButton } from "../components/RevealButton";

/** A partir de este ancho los filtros van a la vista; por debajo, en una ventana. */
const WIDE = "(min-width: 48rem)";

export function BossesPage() {
  const { t, l, language } = useI18n();
  const { nodes, regions } = useGameData();
  const { save } = useSave();
  const { progress: state, done: completed } = useProgress();
  const { requestToggle } = useMark();
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => parseBossFilters(params), [params]);
  const { isHidden, nameOf } = useSpoilers();
  const groups = useMemo(
    () => groupBosses(nodes, regions, filters, state, language, isHidden),
    [nodes, regions, filters, state, language, isHidden],
  );
  const progress = bossProgress(nodes, completed);
  const shown = groups.reduce((sum, g) => sum + g.zones.reduce((n, z) => n + z.bosses.length, 0), 0);
  const wide = useMediaQuery(WIDE);
  const [dialogOpen, setDialogOpen] = useState(false);

  // Solo las regiones que tienen bosses.
  const withBosses = useMemo(() => {
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const used = new Set(nodes.filter(isBoss).map((b) => regionOf(b, byId)));
    return regions.filter((r) => used.has(r.id)).sort((a, b) => a.order - b.order);
  }, [nodes, regions]);
  const regionName = (region: Region) =>
    isRegionHidden(region.id, nodes, isHidden) ? "???" : l(region.name);

  const replace = (next: BossFilters) => setParams(bossFiltersToParams(next), { replace: true });
  const set = (next: Partial<BossFilters>) => replace({ ...filters, ...next });

  const levelSet = filters.min !== undefined || filters.max !== undefined;
  const active = [filters.scope !== "all", filters.region, levelSet, filters.status !== "all"].filter(
    Boolean,
  ).length;
  const filtering = active > 0 || filters.q !== "";

  const findFirst = () =>
    groupBosses(nodes, regions, DEFAULT_BOSS_FILTERS, state, language).find((g) => g.count.available > 0)
      ?.region?.id;
  const { isOpen, setOpen } = useOpenGroups("bosses", filtering ? "filtered" : "", findFirst);
  const groupIds = groups.map((g) => g.region?.id ?? "?");
  const allOpen = groupIds.every(isOpen);

  const clearAll = (
    <button
      type="button"
      className="link-button"
      disabled={!filtering}
      onClick={() => replace(DEFAULT_BOSS_FILTERS)}
    >
      {t("catalog.reset")}
    </button>
  );

  const levelInput = (key: "min" | "max", label: MessageKey) => (
    <input
      type="number"
      inputMode="numeric"
      min={1}
      max={MAX_LEVEL}
      aria-label={t(label)}
      placeholder={t(label)}
      value={filters[key] ?? ""}
      onChange={(e) => set({ [key]: e.target.value === "" ? undefined : Number(e.target.value) })}
    />
  );

  const panel = (
    <>
      <ChoiceChips
        legend={t("bosses.scope")}
        value={filters.scope}
        onChange={(scope) => set({ scope })}
        options={BOSS_SCOPES.map((s) => ({ value: s, label: t(`bosses.scope.${s}`) }))}
      />
      <label className="filter-group">
        <span className="filter-label">{t("bosses.region")}</span>
        <select value={filters.region} onChange={(e) => set({ region: e.target.value })}>
          <option value="">{t("bosses.allRegions")}</option>
          {withBosses.map((r) => (
            <option key={r.id} value={r.id}>
              {regionName(r)}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="filter-group">
        <legend className="filter-label">{t("bosses.levelFilter")}</legend>
        <div className="level-range">
          {levelInput("min", "bosses.levelMin")}
          {levelInput("max", "bosses.levelMax")}
          <button
            type="button"
            onClick={() =>
              set({
                min: Math.max(1, save.player.level - 10),
                max: Math.min(MAX_LEVEL, save.player.level + 10),
              })
            }
          >
            {t("bosses.myLevel")}
          </button>
        </div>
      </fieldset>
      <ChoiceChips
        legend={t("progress.statusFilter")}
        value={filters.status}
        onChange={(status) => set({ status })}
        options={BOSS_STATUSES.map((s) => ({
          value: s,
          label: t((s === "pending" ? "bosses.status.pending" : `progress.filter.${s}`) as MessageKey),
        }))}
      />
    </>
  );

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
        {wide ? (
          panel
        ) : (
          <button
            type="button"
            className="filters-button"
            aria-haspopup="dialog"
            onClick={() => setDialogOpen(true)}
          >
            {t("catalog.filters")}
            {active > 0 && <span className="count-badge">{active}</span>}
          </button>
        )}
      </div>

      <div className="results-bar">
        <p aria-live="polite" className="results-count">
          {t("bosses.results", { count: shown, total: progress.total })}
        </p>
        {filtering && clearAll}
        {groups.length > 0 && (
          <button type="button" className="expand-all" onClick={() => setOpen(groupIds, !allOpen)}>
            {t(allOpen ? "progress.collapseAll" : "progress.expandAll")}
          </button>
        )}
      </div>

      {groups.length === 0 ? (
        <p className="panel muted">{progress.total === 0 ? t("bosses.none") : t("bosses.empty")}</p>
      ) : (
        <div>
          {groups.map(({ region, zones, count }) => {
            const id = region?.id ?? "?";
            return (
              <CollapsibleGroup
                key={id}
                title={region ? regionName(region) : t("bosses.noRegion")}
                done={count.done}
                total={count.total}
                open={isOpen(id)}
                onChange={(open) => setOpen([id], open)}
              >
                {zones.map(({ zone, bosses }) => (
                  <section key={zone?.id ?? "?"} className="boss-zone">
                    <h4>
                      {zone ? nameOf(zone.id) : t("bosses.noZone")}
                      {zone && (
                        <span className="muted">
                          {" · "}
                          {t("bosses.level", {
                            min: zone.recommendedLevel[0],
                            max: zone.recommendedLevel[1],
                          })}
                        </span>
                      )}
                    </h4>
                    <ul className="boss-list">
                      {bosses.map((boss) => {
                        const defeated = completed.has(boss.id);
                        const hidden = isHidden(boss.id);
                        const name = nameOf(boss.id);
                        const result = state.nodes.get(boss.id);
                        const status = result?.status ?? "available";
                        const deduced = result?.deducedFrom !== undefined;
                        return (
                          <li
                            key={boss.id}
                            className={`boss-card is-${status}${defeated ? " is-defeated" : ""}`}
                          >
                            <label className="boss-check">
                              <input
                                type="checkbox"
                                checked={defeated}
                                // Deducido de otra cosa marcada: se cambia en «Progreso».
                                disabled={deduced}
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
                                <span className={`node-status status-${status}`}>
                                  {t(
                                    (deduced
                                      ? "progress.status.deduced"
                                      : `progress.status.${status}`) as MessageKey,
                                  )}
                                </span>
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
                                {boss.dlc === "sote" && (
                                  <span className="badge">{t("catalog.dlcBadge")}</span>
                                )}
                              </p>
                              {hidden && <RevealButton ids={[boss.id]} />}
                              {/* Los motivos usan el mismo nameOf: lo oculto sale como «???». */}
                              {!hidden && status === "lost" && result?.because && (
                                <div className="boss-requires">
                                  <span className="muted">{t("progress.lostBecause")}</span>
                                  <ConditionView condition={result.because} />
                                </div>
                              )}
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
              </CollapsibleGroup>
            );
          })}
        </div>
      )}

      <FilterDialog
        open={dialogOpen && !wide}
        onClose={() => setDialogOpen(false)}
        clear={clearAll}
        showLabel={t("catalog.showResults", { count: shown })}
      >
        <div className="filter-groups">{panel}</div>
      </FilterDialog>
    </section>
  );
}

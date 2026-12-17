# TAREA-010 · Sección «Bosses»: lista por región y zona, con requisitos y «derrotado»

Estado: hecha (2026-12-17)
Depende de: ninguna. Es independiente de la TAREA-009.

## Objetivo

La sección **Bosses** (`/#/bosses`, que hoy dice «En construcció») muestra **todos los bosses de los datos**: los que añade tu amigo con el editor aparecen aquí en cuanto se aprueba su pull request y se publica la web. Así se puede revisar que lo introducido es correcto y seguir el progreso de la partida:

- **Agrupados** por región, en el orden del mapa, y por zona, ordenadas por nivel recomendado, con el nivel de la zona en el título.
- **Una tarjeta por boss** con:
  - nombre (y el inglés si es distinto);
  - nivel recomendado;
  - etiquetas «Obligatori», «Record» y «DLC»;
  - **requisitos escritos en frases** («Castillo de Velo Tormentoso: zona assolida», «Almenys 2 de "Gran Runa"»…), con subgrupos anidados;
  - notas y enlace a la wiki.
- **Casilla «derrotado»** en cada tarjeta. Se guarda en la partida (`save.completed`, el mismo sitio que usará el progreso de la fase 1), así que sobrevive a recargar la página y entra en exportar e importar. Arriba se ve **«N de M bosses derrotats»** con una barra.
- **Filtros**, guardados en la URL:
  - búsqueda por nombre (sin acentos, en español, inglés o por id);
  - chips «Tots / Obligatoris / Amb record»;
  - interruptor «Amagar els derrotats».

Ya está probada en una copia exacta del repositorio actual (`main`, commit `df32cd4`):
- pasan los 99 tests (100 si la TAREA-009 ya está hecha) y el build;
- con los datos actuales salen Margit y Godrick en Necrolimbo, y el requisito de Godrick aparece como frase;
- marcar a Margit da «1 de 2 bosses derrotats» y se mantiene al recargar;
- no hay errores en la consola, ni en escritorio ni en el móvil.

## Contexto

- `useGameData().nodes` tiene todos los nodos de progresión, y los bosses son los de `kind: "boss"`. `regions` trae el orden del mapa (`order`). `npcs` y `tags` hacen falta para poner nombre a los requisitos.
- `useSave()` da `save.completed` (ids marcados por el usuario) y `update()` para cambiarlo, con guardado automático en localStorage.
- Las páginas implementadas se registran en `PAGES` (`src/App.tsx`); el resto usa `PlaceholderPage`.
- La lógica va en módulos puros, testeables y sin React:
  - `src/progress/bosses.ts`: agrupar, filtrar y contar;
  - `src/progress/describe.ts`: condición → frases.

  `describe.ts` servirá también para «Es perden», «Finals» y la ruta.
- **Aún no hay motor de progreso** (fase 1): marcar un boss no deduce nada más, por ejemplo la Gran Runa de Godrick. Esta página solo guarda lo que marca el usuario.
- Reutiliza `ChoiceChips` y las clases `.switch`, `.search-input`, `.badge` y `.visually-hidden`, que ya existen.
- Recordatorio (error TS6142): `describe.ts` importa `MessageKey` desde `../i18n/translate`, no desde `../i18n`.

## Fuera de alcance

- Deducir progreso (requisitos cumplidos, «disponible ahora», nodos implicados): motor de la fase 1.
- Ocultar spoilers según `spoilerTier` y el ajuste «mode spoiler»: tarea aparte.
- Ficha propia de cada boss.
- No tocar los datos.

## Pasos

### 1. `src/progress/describe.ts` (nuevo)

```ts
/**
 * Convierte una condición (requires, lostIf…) en frases para mostrarla en la web.
 * Función pura: devuelve claves de traducción y parámetros; el componente las traduce.
 */
import type { Check, Condition, ConditionGroupItem, ConditionMode } from "../model";
import type { MessageKey } from "../i18n/translate";

export interface ConditionLine {
  key: MessageKey;
  params: Record<string, string | number>;
}

export interface DescribedCondition {
  mode: ConditionMode;
  items: (ConditionLine | DescribedCondition)[];
}

/** Nombre de un registro por su id (boss, zona, evento, objeto clave, paso, NPC o etiqueta). */
export type NameOf = (id: string) => string;

function describeCheck(check: Check, nameOf: NameOf): ConditionLine {
  switch (check.type) {
    case "boss":
      return { key: `condition.boss.${check.state}` as MessageKey, params: { name: nameOf(check.boss) } };
    case "zone":
      return { key: `condition.zone.${check.state}` as MessageKey, params: { name: nameOf(check.zone) } };
    case "event":
      return { key: `condition.event.${check.state}` as MessageKey, params: { name: nameOf(check.event) } };
    case "item":
      return { key: `condition.item.${check.state}` as MessageKey, params: { name: nameOf(check.item) } };
    case "quest-step":
      return {
        key: `condition.quest-step.${check.state}` as MessageKey,
        params: { name: nameOf(check.step) },
      };
    case "npc":
      return { key: `condition.npc.${check.state}` as MessageKey, params: { name: nameOf(check.npc) } };
    case "count":
      return { key: "condition.count", params: { name: nameOf(check.tag), count: check.gte } };
    case "level":
      return { key: "condition.level", params: { level: check.gte } };
  }
}

export function describeCondition(condition: Condition, nameOf: NameOf): DescribedCondition {
  return {
    mode: condition.mode,
    items: condition.conditions.map((c) =>
      c.type === "group" ? describeCondition(c as ConditionGroupItem, nameOf) : describeCheck(c, nameOf),
    ),
  };
}

export function isGroup(item: ConditionLine | DescribedCondition): item is DescribedCondition {
  return "items" in item;
}
```

### 2. `src/progress/bosses.ts` (nuevo)

```ts
/**
 * Lista de bosses agrupada por región y zona, con filtros. Funciones puras para poder testearlas.
 */
import type { Boss, Language, Localized, ProgressNode, Region, Zone } from "../model";
import { localize } from "../i18n/translate";

export const BOSS_SCOPES = ["all", "mandatory", "remembrance"] as const;
export type BossScope = (typeof BOSS_SCOPES)[number];

export interface BossFilters {
  q: string;
  scope: BossScope;
  hideDefeated: boolean;
}

export const DEFAULT_BOSS_FILTERS: BossFilters = { q: "", scope: "all", hideDefeated: false };

export interface ZoneGroup {
  /** Undefined si el boss apunta a una zona que no existe (no debería pasar: lo impide la validación). */
  zone: Zone | undefined;
  bosses: Boss[];
}

export interface RegionGroup {
  region: Region | undefined;
  zones: ZoneGroup[];
}

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export function isBoss(node: ProgressNode): node is Boss {
  return node.kind === "boss";
}

export function matchesBoss(boss: Boss, f: BossFilters, completed: ReadonlySet<string>, language: Language) {
  if (f.q) {
    const haystack = normalize(`${localize(boss.name, language)} ${boss.name.en} ${boss.id}`);
    if (!haystack.includes(normalize(f.q))) return false;
  }
  if (f.scope === "mandatory" && !boss.mandatory) return false;
  if (f.scope === "remembrance" && !boss.remembrance) return false;
  if (f.hideDefeated && completed.has(boss.id)) return false;
  return true;
}

/**
 * Agrupa los bosses que pasan los filtros: regiones en su orden del mapa, zonas por nivel recomendado
 * y bosses por nivel recomendado y nombre. Las regiones y zonas sin bosses no aparecen.
 */
export function groupBosses(
  nodes: ProgressNode[],
  regions: Region[],
  f: BossFilters,
  completed: ReadonlySet<string>,
  language: Language,
): RegionGroup[] {
  const zones = new Map(nodes.filter((n): n is Zone => n.kind === "zone").map((z) => [z.id, z]));
  const regionById = new Map(regions.map((r) => [r.id, r]));
  const name = (l: Localized) => localize(l, language);
  const byLevelThenName = (a: { recommendedLevel: [number, number]; name: Localized }, b: typeof a) =>
    a.recommendedLevel[0] - b.recommendedLevel[0] || name(a.name).localeCompare(name(b.name), language);

  const byRegion = new Map<string, Map<string, Boss[]>>();
  for (const boss of nodes.filter(isBoss)) {
    if (!matchesBoss(boss, f, completed, language)) continue;
    const zone = zones.get(boss.zone ?? "");
    const regionId = boss.region ?? zone?.region ?? "";
    const zoneMap = byRegion.get(regionId) ?? new Map<string, Boss[]>();
    zoneMap.set(boss.zone ?? "", [...(zoneMap.get(boss.zone ?? "") ?? []), boss]);
    byRegion.set(regionId, zoneMap);
  }

  return [...byRegion.entries()]
    .map(([regionId, zoneMap]) => ({
      region: regionById.get(regionId),
      zones: [...zoneMap.entries()]
        .map(([zoneId, bosses]) => ({ zone: zones.get(zoneId), bosses: bosses.sort(byLevelThenName) }))
        .sort((a, b) => (a.zone && b.zone ? byLevelThenName(a.zone, b.zone) : a.zone ? -1 : 1)),
    }))
    .sort((a, b) => (a.region?.order ?? 999) - (b.region?.order ?? 999));
}

/** Cuántos bosses hay en total y cuántos están marcados como derrotados. */
export function bossProgress(nodes: ProgressNode[], completed: ReadonlySet<string>) {
  const bosses = nodes.filter(isBoss);
  return { total: bosses.length, defeated: bosses.filter((b) => completed.has(b.id)).length };
}
```

### 3. `src/components/ConditionView.tsx` (nuevo)

```tsx
import { useI18n } from "../i18n";
import { isGroup, type DescribedCondition } from "../progress/describe";

/**
 * Muestra una condición como lista: «Cal complir-les totes» / «N'hi ha prou amb una»
 * y debajo cada comprobación («Margit derrotat»). Los subgrupos se anidan.
 */
export function ConditionView({ condition }: { condition: DescribedCondition }) {
  const { t } = useI18n();
  return (
    <div className="condition">
      {condition.items.length > 1 && (
        <span className="condition-mode">{t(`condition.mode.${condition.mode}`)}</span>
      )}
      <ul>
        {condition.items.map((item, i) => (
          <li key={i}>{isGroup(item) ? <ConditionView condition={item} /> : t(item.key, item.params)}</li>
        ))}
      </ul>
    </div>
  );
}
```

### 4. `src/pages/BossesPage.tsx` (nuevo)

```tsx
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
```

### 5. `src/App.tsx` — registrar la página

- Importar `BossesPage` desde `./pages/BossesPage`, antes del import de `SpellPage`.
- Sustituir la constante `PAGES` por:
  ```tsx
  const PAGES: Record<string, ReactElement> = {
    bosses: <BossesPage />,
    weapons: <WeaponsPage />,
    spells: <SpellsPage />,
  };
  ```

### 6. Textos — `data/i18n/ca.json`, `es.json`, `en.json`

Cambiar el valor de `section.bosses`, que prometía «los próximos bosses», algo que necesita el motor de la fase 1, y añadir el resto de claves al final:

| Clave | ca | es | en |
| --- | --- | --- | --- |
| `section.bosses` | Tots els bosses per regió i zona, amb els seus requisits. Marca els que ja has derrotat. | Todos los bosses por región y zona, con sus requisitos. Marca los que ya has derrotado. | Every boss by region and zone, with its requirements. Tick the ones you have defeated. |
| `bosses.progress` | {defeated} de {total} bosses derrotats | {defeated} de {total} bosses derrotados | {defeated} of {total} bosses defeated |
| `bosses.search` | Cerca un boss | Buscar un boss | Search for a boss |
| `bosses.searchPlaceholder` | Cerca per nom… | Buscar por nombre… | Search by name… |
| `bosses.scope` | Mostrar | Mostrar | Show |
| `bosses.scope.all` | Tots | Todos | All |
| `bosses.scope.mandatory` | Obligatoris | Obligatorios | Mandatory |
| `bosses.scope.remembrance` | Amb record | Con recuerdo | With remembrance |
| `bosses.hideDefeated` | Amagar els derrotats | Ocultar los derrotados | Hide defeated |
| `bosses.none` | Encara no hi ha cap boss a les dades. | Todavía no hay ningún boss en los datos. | There are no bosses in the data yet. |
| `bosses.empty` | Cap boss compleix els filtres. | Ningún boss cumple los filtros. | No bosses match the filters. |
| `bosses.noRegion` | Sense regió | Sin región | No region |
| `bosses.noZone` | Sense zona | Sin zona | No zone |
| `bosses.level` | Nivell {min}–{max} | Nivel {min}–{max} | Level {min}–{max} |
| `bosses.markDefeated` | Marcar {name} com a derrotat | Marcar {name} como derrotado | Mark {name} as defeated |
| `bosses.mandatory` | Obligatori | Obligatorio | Mandatory |
| `bosses.remembrance` | Record | Recuerdo | Remembrance |
| `bosses.defeated` | Derrotat | Derrotado | Defeated |
| `bosses.requires` | Requisits: | Requisitos: | Requirements: |
| `bosses.wiki` | Veure a la wiki | Ver en la wiki | View on the wiki |
| `condition.mode.all` | Cal complir-les totes: | Hay que cumplirlas todas: | All of these: |
| `condition.mode.any` | N'hi ha prou amb una: | Basta con una: | Any of these: |
| `condition.boss.defeated` | {name}: derrotat | {name}: derrotado | {name}: defeated |
| `condition.boss.alive` | {name}: encara sense derrotar | {name}: todavía sin derrotar | {name}: not defeated yet |
| `condition.zone.reached` | {name}: zona assolida | {name}: zona alcanzada | {name}: zone reached |
| `condition.zone.not-reached` | {name}: encara sense assolir | {name}: todavía sin alcanzar | {name}: not reached yet |
| `condition.event.happened` | {name}: ha passat | {name}: ha ocurrido | {name}: happened |
| `condition.event.not-happened` | {name}: encara no ha passat | {name}: todavía no ha ocurrido | {name}: not happened yet |
| `condition.item.obtained` | {name}: aconseguit | {name}: conseguido | {name}: obtained |
| `condition.item.not-obtained` | {name}: encara sense aconseguir | {name}: todavía sin conseguir | {name}: not obtained yet |
| `condition.quest-step.done` | {name}: fet | {name}: hecho | {name}: done |
| `condition.quest-step.not-done` | {name}: encara sense fer | {name}: todavía sin hacer | {name}: not done yet |
| `condition.npc.alive` | {name}: viu | {name}: vivo | {name}: alive |
| `condition.npc.hostile` | {name}: hostil | {name}: hostil | {name}: hostile |
| `condition.npc.dead` | {name}: mort | {name}: muerto | {name}: dead |
| `condition.npc.quest-completed` | {name}: missió completada | {name}: misión completada | {name}: quest completed |
| `condition.npc.quest-failed` | {name}: missió fallida | {name}: misión fallida | {name}: quest failed |
| `condition.count` | Almenys {count} de «{name}» | Al menos {count} de «{name}» | At least {count} × {name} |
| `condition.level` | Nivell {level} o més | Nivel {level} o más | Level {level} or higher |

### 7. Estilos — `src/styles.css`

Añadir al final:

```css
/* ---------- Bosses ---------- */

.bosses-page {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.bosses-progress {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
  font-variant-numeric: tabular-nums;
}

.bosses-progress progress {
  flex: 1 1 12rem;
  height: 0.5rem;
  accent-color: var(--accent);
}

.bosses-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 0.75rem 1.5rem;
}

.bosses-toolbar .search-input {
  flex: 1 1 16rem;
}

.boss-region h3 {
  margin: 0.5rem 0 0.75rem;
  padding-bottom: 0.4rem;
  border-bottom: 1px solid var(--border);
}

.boss-zone h4 {
  margin: 0.75rem 0 0.5rem;
  font-size: 1rem;
}

.boss-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 20rem), 1fr));
  gap: 0.75rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.boss-card {
  display: flex;
  gap: 0.75rem;
  padding: 0.9rem;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
}

.boss-card.is-defeated {
  border-color: color-mix(in srgb, var(--accent) 45%, var(--border));
  background: color-mix(in srgb, var(--accent) 6%, var(--surface));
}

.boss-check {
  display: grid;
  place-items: center;
  min-width: 2.75rem;
  min-height: 2.75rem;
  cursor: pointer;
}

.boss-check input {
  width: 1.3rem;
  height: 1.3rem;
  margin: 0;
  accent-color: var(--accent);
  cursor: pointer;
}

.boss-body {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  min-width: 0;
}

.boss-head {
  display: flex;
  flex-direction: column;
}

.boss-name {
  color: var(--accent);
}

.boss-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin: 0;
}

.badge-accent {
  border-color: var(--accent);
  color: var(--accent);
}

.boss-requires,
.boss-notes {
  margin: 0;
  font-size: 0.9rem;
}

.condition ul {
  margin: 0.2rem 0 0;
  padding-left: 1.1rem;
}

.condition-mode {
  font-size: 0.85rem;
  color: var(--muted);
}
```

### 8. Documentación

- `DOCUMENTATION.md`:
  - en la tabla de rutas, `/#/bosses` pasa a «Lista de bosses por región y zona, con requisitos y casilla de derrotado»;
  - en el árbol de `src/`, añadir `progress/  # Lógica pura de progreso: bosses, frases de condiciones`.
- `docs/guia-colaborador.md`, en «8. Guardar y qué pasa después», añadir: «Cuando Sergio aprueba tu cambio y la web se publica (un par de minutos), los bosses que hayas añadido salen en la sección Bosses de la web, con sus requisitos en frases: es la mejor forma de comprobar que están bien».

## Tests

- `tests/progress-describe.test.ts` (nuevo):

```ts
import { describe, expect, it } from "vitest";
import { describeCondition } from "../src/progress/describe";

const names: Record<string, string> = {
  margit: "Margit",
  "stormveil-castle": "Velo Tormentoso",
  "great-rune": "Gran Runa",
};
const nameOf = (id: string) => names[id] ?? id;

describe("describeCondition", () => {
  it("convierte cada comprobación en una clave de texto con el nombre", () => {
    expect(
      describeCondition(
        {
          mode: "all",
          conditions: [
            { type: "boss", boss: "margit", state: "defeated" },
            { type: "zone", zone: "stormveil-castle", state: "reached" },
            { type: "level", gte: 40 },
          ],
        },
        nameOf,
      ),
    ).toEqual({
      mode: "all",
      items: [
        { key: "condition.boss.defeated", params: { name: "Margit" } },
        { key: "condition.zone.reached", params: { name: "Velo Tormentoso" } },
        { key: "condition.level", params: { level: 40 } },
      ],
    });
  });

  it("anida los subgrupos y usa el id si no encuentra el nombre", () => {
    expect(
      describeCondition(
        {
          mode: "any",
          conditions: [
            { type: "count", tag: "great-rune", gte: 2 },
            { type: "group", mode: "all", conditions: [{ type: "npc", npc: "ranni", state: "dead" }] },
          ],
        },
        nameOf,
      ),
    ).toEqual({
      mode: "any",
      items: [
        { key: "condition.count", params: { name: "Gran Runa", count: 2 } },
        { mode: "all", items: [{ key: "condition.npc.dead", params: { name: "ranni" } }] },
      ],
    });
  });
});
```

- `tests/progress-bosses.test.ts` (nuevo):

```ts
import { describe, expect, it } from "vitest";
import { DEFAULT_BOSS_FILTERS, bossProgress, groupBosses } from "../src/progress/bosses";
import type { Boss, ProgressNode, Region, Zone } from "../src/model";

const region = (id: string, order: number): Region => ({
  id,
  name: { es: id, en: id },
  dlc: "base",
  order,
  spoilerTier: 0,
});
const zone = (id: string, regionId: string, min: number): Zone => ({
  id,
  kind: "zone",
  name: { es: id, en: id },
  dlc: "base",
  region: regionId,
  recommendedLevel: [min, min + 10],
  spoilerTier: 0,
});
const boss = (id: string, zoneId: string, min: number, extra: Partial<Boss> = {}): Boss => ({
  id,
  kind: "boss",
  name: { es: id, en: id },
  dlc: "base",
  zone: zoneId,
  mandatory: false,
  remembrance: false,
  recommendedLevel: [min, min + 10],
  spoilerTier: 0,
  ...extra,
});

const regions = [region("liurnia", 3), region("limgrave", 1)];
const nodes: ProgressNode[] = [
  zone("stormveil-castle", "limgrave", 30),
  zone("stormhill", "limgrave", 10),
  zone("liurnia-south", "liurnia", 40),
  boss("godrick", "stormveil-castle", 25, { remembrance: true }),
  boss("margit", "stormhill", 20, { mandatory: true }),
  boss("crucible-knight", "stormhill", 15),
  boss("rennala", "liurnia-south", 50, { remembrance: true, region: "liurnia" }),
];
const ids = (groups: ReturnType<typeof groupBosses>) =>
  groups.map((g) => [g.region?.id, g.zones.map((z) => [z.zone?.id, z.bosses.map((b) => b.id)])]);

describe("groupBosses", () => {
  it("ordena regiones por orden del mapa, y zonas y bosses por nivel", () => {
    expect(ids(groupBosses(nodes, regions, DEFAULT_BOSS_FILTERS, new Set(), "es"))).toEqual([
      [
        "limgrave",
        [
          ["stormhill", ["crucible-knight", "margit"]],
          ["stormveil-castle", ["godrick"]],
        ],
      ],
      ["liurnia", [["liurnia-south", ["rennala"]]]],
    ]);
  });

  it("filtra por obligatorios, con recuerdo, texto y derrotados", () => {
    const f = DEFAULT_BOSS_FILTERS;
    const run = (over: Partial<typeof f>, done: string[] = []) =>
      ids(groupBosses(nodes, regions, { ...f, ...over }, new Set(done), "es"));
    expect(run({ scope: "mandatory" })).toEqual([["limgrave", [["stormhill", ["margit"]]]]]);
    expect(run({ scope: "remembrance", hideDefeated: true }, ["godrick"])).toEqual([
      ["liurnia", [["liurnia-south", ["rennala"]]]],
    ]);
    expect(run({ q: "MARG" })).toEqual([["limgrave", [["stormhill", ["margit"]]]]]);
  });
});

describe("bossProgress", () => {
  it("cuenta bosses y derrotados", () => {
    expect(bossProgress(nodes, new Set(["margit", "stormhill"]))).toEqual({ total: 4, defeated: 1 });
  });
});
```

- `tests/i18n.test.ts` ya comprueba que los tres idiomas tienen las mismas claves.

## Criterios de aceptación

- [ ] `npm run check` (99 tests, o 100 con la TAREA-009) y `npm run build` en verde.
- [ ] `/#/bosses` muestra «Necrolimbo» › «Colina Tormentosa · Nivell 10–20» › Margit y «Castillo de Velo Tormentoso · Nivell 30–40» › Godrick, con «Requisits: Castillo de Velo Tormentoso: zona assolida».
- [ ] Marcar a Margit: la tarjeta cambia de estilo, sale «Derrotat» y el contador pasa a «1 de 2 bosses derrotats». Al recargar la página sigue marcado, y aparece en el JSON exportado desde Configuració (`completed`).
- [ ] «Obligatoris» deja solo a Margit; «Amb record», solo a Godrick; con «Amagar els derrotats» y Margit marcado, solo queda Godrick. La URL refleja los filtros.
- [ ] Escribir «godr» en la búsqueda deja solo a Godrick.
- [ ] Si se añade un boss nuevo a `bosses.yaml` (prueba local, deshacer después), aparece en su región y zona sin tocar código.
- [ ] La casilla se puede usar con teclado, y el lector de pantalla lee «Marcar Margit, el Augurio Caído com a derrotat».
- [ ] En el móvil (390 px), las tarjetas salen en una columna y no hay desplazamiento horizontal.

## Explicación esperada

- Qué guarda la casilla (`save.completed`) y por qué todavía no deduce nada (motor de la fase 1).
- Cómo `groupBosses` agrupa y ordena (Map por región → Map por zona, orden por `order` y por nivel).
- Cómo `describeCondition` recorre la condición de forma recursiva para los subgrupos.
- Traza con `fichero:línea`: tu amigo guarda un boss en el editor → pull request → apruebas → deploy → `build-data.ts` lo pone en `public/data/nodes.*.json` → `loadGameData` → `useGameData().nodes` → `groupBosses` → tarjeta → `describeCondition` + `ConditionView` pintan los requisitos → clic en la casilla → `toggle` → `update` → `SaveContext` guarda en localStorage.

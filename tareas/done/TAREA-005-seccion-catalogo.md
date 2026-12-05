# TAREA-005 · Sección «Catàleg»: listar y filtrar armas, escudos y catalizadores

Estado: hecha (2026-12-05)
Depende de: **TAREA-002** (necesita los datos de `data/generated/` y `localizeName`). Hacerla después.

## Objetivo

Una página nueva, **Catàleg**, en el menú entre «Es perden» y «Builds»:

- **`/#/catalog`** muestra una tabla con las 487 armas, escudos y catalizadores. Columnas: nombre, tipo, requisitos, escalado, daño base, alteración de estado y mejora.
- **Filtros:**
  - siempre visibles: búsqueda por nombre (sin distinguir acentos ni mayúsculas, en el idioma actual, en inglés y por id), categoría y tipo;
  - en una sección plegable «Més filtres»: escalado mínimo en un atributo (por ejemplo «INT C o millor», con o sin tener en cuenta las afinidades), tipo de daño (físico, mágico, fuego, rayo, sagrado), alteración de estado (hemorragia, congelación…), tipo de mejora, contenido (juego base o DLC), solo las que admiten cenizas de guerra y orden (nombre, daño base, requisitos).
- **Los filtros van en la URL** (`/#/catalog?stat=int&minGrade=C&damage=magic`): una búsqueda se puede guardar o compartir, y al volver de la ficha se conservan.
- **`/#/catalog/<id>`** es la ficha de un objeto: requisitos, escalado, daño, alteración, etiquetas y cómo conseguirlo (cuando el editor los añada) y una tabla de escalado por afinidad.

Ya está probada en una copia del proyecto con la TAREA-002 aplicada:
- pasan los 69 tests, el lint y el build;
- con «INT C o millor» + «Màgic» salen Bastard's Stars, Dark Moon Greatsword y Moonveil;
- se ve bien en escritorio y en móvil (390 px).

## Contexto

- Rutas: `src/App.tsx` (`<Routes>` dentro de `LocalizedApp`). Menú: array `NAV` en `src/components/Layout.tsx`.
- Datos: `useGameData()` (`src/state/GameDataContext.tsx`) devuelve `items` (el catálogo ya unido con `item-extras`) y `tags`.
- Textos: `useI18n()` da `t(clave, parámetros)`, `l(nombre)` para nombres con español obligatorio y `language`. Esta tarea añade `n(nombre)` para los nombres de objetos, que pueden venir solo en inglés (TAREA-002). Las claves están en `data/i18n/*.json`, con `ca.json` como referencia.
- `react-router-dom` 7: `useSearchParams()` lee y escribe `?…` de la URL; con `HashRouter` funciona igual dentro del `#`.
- Error ya conocido: un fichero de `src/` que importe desde `../i18n` (que es `index.tsx`, con JSX) **no se puede importar desde los tests**: da el error TS6142. La lógica que se testea importa desde `../i18n/translate`.
- La lógica de filtros va en un módulo puro (`src/catalog/filter.ts`, sin React) para poder testearla; las páginas solo pintan.

## Fuera de alcance

- Hechizos, encantamientos y cenizas de guerra (aún no hay datos).
- Calcular el daño real (AR) con los atributos del jugador: es parte de la calculadora de builds.
- Imágenes de los objetos (TAREA-003).
- Paginación: con 487 filas no hace falta.
- No tocar `data/`, salvo los tres `data/i18n/*.json`.

## Pasos

### 1. `src/i18n/index.tsx` — añadir `n()` al contexto

- Import de la línea 2: `import type { ItemName, Language, Localized } from "../model";`
- Líneas 3–5: añadir `localizeName` al import desde `./translate` y al `export { … }`.
- En `interface I18n`, después de `l`:
  ```ts
  /** Nombre de un objeto del catálogo (si falta la traducción, en inglés). */
  n: (name: ItemName) => string;
  ```
- En `const value: I18n = { … }`, después de `l: …`: `n: (name) => localizeName(name, language),`

### 2. `src/catalog/filter.ts` (nuevo)

```ts
/**
 * Filtros y orden del catálogo. Funciones puras (sin React) para poder testearlas.
 * Los filtros viven en la URL (?q=…&stat=int…) para poder compartir una búsqueda.
 */
import {
  AFFINITIES,
  DamageTypeSchema,
  StatSchema,
  StatusEffectSchema,
  type CatalogItem,
  type DamageType,
  type Grade,
  type Language,
  type Stat,
  type StatusEffect,
} from "../model";
import { localizeName } from "../i18n/translate";

export const CATEGORY_FILTERS = ["all", "weapon", "catalyst", "shield"] as const;
export type CategoryFilter = (typeof CATEGORY_FILTERS)[number];

export const UPGRADE_FILTERS = ["all", "smithing", "somber", "none"] as const;
export type UpgradeFilter = (typeof UPGRADE_FILTERS)[number];

export const DLC_FILTERS = ["all", "base", "sote"] as const;
export type DlcFilter = (typeof DLC_FILTERS)[number];

export const SORTS = ["name", "damage", "requirements"] as const;
export type Sort = (typeof SORTS)[number];

/** Atributos que pueden pedir y escalar las armas (vigor, mente y resistencia no). */
export const WEAPON_STATS = ["str", "dex", "int", "fai", "arc"] as const satisfies readonly Stat[];

/** De mejor a peor. */
const GRADE_ORDER: readonly Grade[] = ["S", "A", "B", "C", "D", "E"];

export interface CatalogFilters {
  /** Texto libre: busca en el nombre (idioma actual e inglés) y en el id. */
  q: string;
  category: CategoryFilter;
  /** "" = cualquier tipo; si no, un subtipo ("katana"…). */
  subtype: string;
  /** "" = sin filtro de escalado. */
  stat: Stat | "";
  /** Letra mínima de escalado en `stat`. */
  minGrade: Grade;
  /** Si es true, basta con que alguna afinidad alcance la letra mínima. */
  anyAffinity: boolean;
  damage: DamageType | "";
  status: StatusEffect | "";
  upgrade: UpgradeFilter;
  /** Solo armas que admiten cenizas de guerra (cambiar afinidad). */
  infusable: boolean;
  dlc: DlcFilter;
  sort: Sort;
}

export const DEFAULT_FILTERS: CatalogFilters = {
  q: "",
  category: "all",
  subtype: "",
  stat: "",
  minGrade: "E",
  anyAffinity: false,
  damage: "",
  status: "",
  upgrade: "all",
  infusable: false,
  dlc: "all",
  sort: "name",
};

function oneOf<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return value !== null && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

/** Lee los filtros de la URL. Cualquier valor desconocido vuelve al valor por defecto. */
export function parseFilters(params: URLSearchParams): CatalogFilters {
  const d = DEFAULT_FILTERS;
  return {
    q: params.get("q") ?? d.q,
    category: oneOf(params.get("category"), CATEGORY_FILTERS, d.category),
    subtype: /^[a-z-]+$/.test(params.get("subtype") ?? "") ? (params.get("subtype") ?? "") : d.subtype,
    stat: oneOf(params.get("stat"), StatSchema.options, "") as Stat | "",
    minGrade: oneOf(params.get("minGrade"), GRADE_ORDER, d.minGrade),
    anyAffinity: params.get("anyAffinity") === "1",
    damage: oneOf(params.get("damage"), DamageTypeSchema.options, "") as DamageType | "",
    status: oneOf(params.get("status"), StatusEffectSchema.options, "") as StatusEffect | "",
    upgrade: oneOf(params.get("upgrade"), UPGRADE_FILTERS, d.upgrade),
    infusable: params.get("infusable") === "1",
    dlc: oneOf(params.get("dlc"), DLC_FILTERS, d.dlc),
    sort: oneOf(params.get("sort"), SORTS, d.sort),
  };
}

/** Escribe en la URL solo los filtros que no tienen el valor por defecto. */
export function filtersToParams(filters: CatalogFilters): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters) as [
    keyof CatalogFilters,
    CatalogFilters[keyof CatalogFilters],
  ][]) {
    if (value === DEFAULT_FILTERS[key]) continue;
    params.set(key, typeof value === "boolean" ? "1" : String(value));
  }
  return params;
}

/** Filtros de la sección plegable «Más filtros» (todos salvo texto, categoría y tipo). */
const ADVANCED_KEYS = ["stat", "damage", "status", "upgrade", "infusable", "dlc", "sort"] as const;

/** Cuántos filtros avanzados están activos (para el resumen de la sección plegable). */
export function countAdvancedFilters(f: CatalogFilters): number {
  return ADVANCED_KEYS.filter((k) => f[k] !== DEFAULT_FILTERS[k]).length;
}

/** Minúsculas y sin acentos, para buscar "epee" y encontrar "Épée". */
export function normalizeText(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

/** true si `grade` es igual o mejor que `min` (S > A > B > C > D > E). */
export function gradeAtLeast(grade: Grade | undefined, min: Grade): boolean {
  if (!grade || grade === "-") return false;
  return GRADE_ORDER.indexOf(grade) <= GRADE_ORDER.indexOf(min);
}

/** Suma del daño base a +0 de todos los tipos. */
export function totalDamage(item: CatalogItem): number {
  return Object.values(item.baseDamage ?? {}).reduce((sum, v) => sum + v, 0);
}

/** Suma de los requisitos de atributos. */
export function totalRequirements(item: CatalogItem): number {
  return Object.values(item.requirements).reduce((sum, v) => sum + v, 0);
}

function matchesScaling(item: CatalogItem, stat: Stat, min: Grade, anyAffinity: boolean): boolean {
  if (gradeAtLeast(item.scaling?.[stat], min)) return true;
  if (!anyAffinity) return false;
  return AFFINITIES.some((a) => gradeAtLeast(item.scalingByAffinity?.[a]?.[stat], min));
}

export function matchesFilters(item: CatalogItem, f: CatalogFilters, language: Language): boolean {
  if (f.q) {
    const needle = normalizeText(f.q);
    const haystack = normalizeText(`${localizeName(item.name, language)} ${item.name.en} ${item.id}`);
    if (!haystack.includes(needle)) return false;
  }
  if (f.category !== "all" && item.category !== f.category) return false;
  if (f.subtype && item.subtype !== f.subtype) return false;
  if (f.stat && !matchesScaling(item, f.stat, f.minGrade, f.anyAffinity)) return false;
  if (f.damage && !((item.baseDamage?.[f.damage] ?? 0) > 0)) return false;
  if (f.status && !((item.statusBuildup?.[f.status] ?? 0) > 0)) return false;
  if (f.upgrade === "none" && item.upgrade) return false;
  if ((f.upgrade === "smithing" || f.upgrade === "somber") && item.upgrade !== f.upgrade) return false;
  if (f.infusable && !item.canInfuse) return false;
  if (f.dlc !== "all" && item.dlc !== f.dlc) return false;
  return true;
}

/** Filtra y ordena. Empates: por nombre en el idioma actual. */
export function applyFilters(items: CatalogItem[], f: CatalogFilters, language: Language): CatalogItem[] {
  const name = (i: CatalogItem) => localizeName(i.name, language);
  const byName = (a: CatalogItem, b: CatalogItem) => name(a).localeCompare(name(b), language);
  const compare: Record<Sort, (a: CatalogItem, b: CatalogItem) => number> = {
    name: byName,
    damage: (a, b) => totalDamage(b) - totalDamage(a) || byName(a, b),
    requirements: (a, b) => totalRequirements(a) - totalRequirements(b) || byName(a, b),
  };
  return items.filter((i) => matchesFilters(i, f, language)).sort(compare[f.sort]);
}

/** Subtipos presentes en los datos, para el desplegable (ordenados por id). */
export function subtypesOf(items: CatalogItem[]): string[] {
  return [...new Set(items.map((i) => i.subtype).filter((s): s is string => Boolean(s)))].sort();
}
```

### 3. `src/catalog/labels.ts` (nuevo)

```ts
/**
 * Claves de traducción de los valores del catálogo (subtipos, atributos, afinidades…).
 * Los textos están en data/i18n/*.json; tests/catalog-labels.test.ts comprueba que existan todas.
 */
import type { MessageKey } from "../i18n/translate";

export type LabelGroup =
  "subtype" | "stat" | "affinity" | "damage" | "status" | "category" | "upgrade" | "dlc" | "sort";

export function labelKey(group: LabelGroup, value: string): MessageKey {
  return `catalog.${group}.${value}` as MessageKey;
}
```

### 4. `src/pages/CatalogPage.tsx` (nuevo)

```tsx
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  CATEGORY_FILTERS,
  DEFAULT_FILTERS,
  DLC_FILTERS,
  SORTS,
  UPGRADE_FILTERS,
  WEAPON_STATS,
  applyFilters,
  countAdvancedFilters,
  filtersToParams,
  parseFilters,
  subtypesOf,
  type CatalogFilters,
} from "../catalog/filter";
import { labelKey } from "../catalog/labels";
import { useI18n } from "../i18n";
import { DamageTypeSchema, StatusEffectSchema, type CatalogItem, type Grade } from "../model";
import { useGameData } from "../state/GameDataContext";

const GRADES: readonly Grade[] = ["S", "A", "B", "C", "D", "E"];

export function CatalogPage() {
  const { t, n, language } = useI18n();
  const { items } = useGameData();
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => parseFilters(params), [params]);
  const results = useMemo(() => applyFilters(items, filters, language), [items, filters, language]);
  const subtypes = useMemo(() => subtypesOf(items), [items]);
  const advanced = countAdvancedFilters(filters);
  // La sección «Más filtros» empieza abierta si la URL ya trae alguno.
  const [showMore, setShowMore] = useState(advanced > 0);

  /** Cambia un filtro y actualiza la URL (sin añadir una entrada al historial por cada tecla). */
  const set = <K extends keyof CatalogFilters>(key: K, value: CatalogFilters[K]) =>
    setParams(filtersToParams({ ...filters, [key]: value }), { replace: true });

  return (
    <section className="stack catalog">
      <h2>{t("nav.catalog")}</h2>

      <form className="catalog-filters" onSubmit={(e) => e.preventDefault()} role="search">
        <label className="field catalog-search">
          {t("catalog.search")}
          <input type="search" value={filters.q} onChange={(e) => set("q", e.target.value)} />
        </label>

        <label className="field">
          {t("catalog.filter.category")}
          <select
            value={filters.category}
            onChange={(e) => set("category", e.target.value as CatalogFilters["category"])}
          >
            {CATEGORY_FILTERS.map((c) => (
              <option key={c} value={c}>
                {t(labelKey("category", c))}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          {t("catalog.filter.subtype")}
          <select value={filters.subtype} onChange={(e) => set("subtype", e.target.value)}>
            <option value="">{t("catalog.any")}</option>
            {subtypes.map((s) => (
              <option key={s} value={s}>
                {t(labelKey("subtype", s))}
              </option>
            ))}
          </select>
        </label>

        <details className="catalog-more" open={showMore} onToggle={(e) => setShowMore(e.currentTarget.open)}>
          <summary>{t("catalog.moreFilters", { count: advanced })}</summary>
          <div className="catalog-filters">
            <fieldset className="field catalog-scaling">
              <legend>{t("catalog.filter.scaling")}</legend>
              <div className="row">
                <select
                  aria-label={t("catalog.filter.scalingStat")}
                  value={filters.stat}
                  onChange={(e) => set("stat", e.target.value as CatalogFilters["stat"])}
                >
                  <option value="">{t("catalog.any")}</option>
                  {WEAPON_STATS.map((s) => (
                    <option key={s} value={s}>
                      {t(labelKey("stat", s))}
                    </option>
                  ))}
                </select>
                <select
                  aria-label={t("catalog.filter.minGrade")}
                  value={filters.minGrade}
                  disabled={!filters.stat}
                  onChange={(e) => set("minGrade", e.target.value as Grade)}
                >
                  {GRADES.map((g) => (
                    <option key={g} value={g}>
                      {t("catalog.filter.gradeOrBetter", { grade: g })}
                    </option>
                  ))}
                </select>
              </div>
              <label className="field-inline">
                <input
                  type="checkbox"
                  checked={filters.anyAffinity}
                  disabled={!filters.stat}
                  onChange={(e) => set("anyAffinity", e.target.checked)}
                />
                {t("catalog.filter.anyAffinity")}
              </label>
            </fieldset>

            <label className="field">
              {t("catalog.filter.damage")}
              <select
                value={filters.damage}
                onChange={(e) => set("damage", e.target.value as CatalogFilters["damage"])}
              >
                <option value="">{t("catalog.any")}</option>
                {DamageTypeSchema.options.map((d) => (
                  <option key={d} value={d}>
                    {t(labelKey("damage", d))}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              {t("catalog.filter.status")}
              <select
                value={filters.status}
                onChange={(e) => set("status", e.target.value as CatalogFilters["status"])}
              >
                <option value="">{t("catalog.any")}</option>
                {StatusEffectSchema.options.map((s) => (
                  <option key={s} value={s}>
                    {t(labelKey("status", s))}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              {t("catalog.filter.upgrade")}
              <select
                value={filters.upgrade}
                onChange={(e) => set("upgrade", e.target.value as CatalogFilters["upgrade"])}
              >
                {UPGRADE_FILTERS.map((u) => (
                  <option key={u} value={u}>
                    {t(labelKey("upgrade", u))}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              {t("catalog.filter.dlc")}
              <select
                value={filters.dlc}
                onChange={(e) => set("dlc", e.target.value as CatalogFilters["dlc"])}
              >
                {DLC_FILTERS.map((d) => (
                  <option key={d} value={d}>
                    {t(labelKey("dlc", d))}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              {t("catalog.filter.sort")}
              <select
                value={filters.sort}
                onChange={(e) => set("sort", e.target.value as CatalogFilters["sort"])}
              >
                {SORTS.map((s) => (
                  <option key={s} value={s}>
                    {t(labelKey("sort", s))}
                  </option>
                ))}
              </select>
            </label>

            <label className="field-inline">
              <input
                type="checkbox"
                checked={filters.infusable}
                onChange={(e) => set("infusable", e.target.checked)}
              />
              {t("catalog.filter.infusable")}
            </label>
          </div>
        </details>

        <button type="button" onClick={() => setParams(filtersToParams(DEFAULT_FILTERS), { replace: true })}>
          {t("catalog.reset")}
        </button>
      </form>

      <p aria-live="polite" className="muted">
        {t("catalog.results", { count: results.length, total: items.length })}
      </p>

      {results.length === 0 ? (
        <p>{t("catalog.empty")}</p>
      ) : (
        <div className="table-scroll">
          <table className="catalog-table">
            <thead>
              <tr>
                <th scope="col">{t("catalog.col.name")}</th>
                <th scope="col">{t("catalog.col.type")}</th>
                <th scope="col">{t("catalog.col.requirements")}</th>
                <th scope="col">{t("catalog.col.scaling")}</th>
                <th scope="col">{t("catalog.col.damage")}</th>
                <th scope="col">{t("catalog.col.status")}</th>
                <th scope="col">{t("catalog.col.upgrade")}</th>
              </tr>
            </thead>
            <tbody>
              {results.map((item) => (
                <tr key={item.id}>
                  <td>
                    <Link to={`/catalog/${item.id}`} state={{ from: params.toString() }}>
                      {n(item.name)}
                    </Link>
                    {item.dlc === "sote" && <span className="badge">{t("catalog.dlcBadge")}</span>}
                  </td>
                  <td>{item.subtype ? t(labelKey("subtype", item.subtype)) : "—"}</td>
                  <td>
                    <StatList values={item.requirements} />
                  </td>
                  <td>
                    <StatList values={item.scaling ?? {}} />
                  </td>
                  <td>
                    <ValueList group="damage" values={item.baseDamage ?? {}} />
                  </td>
                  <td>
                    <ValueList group="status" values={item.statusBuildup ?? {}} />
                  </td>
                  <td>{t(labelKey("upgrade", item.upgrade ?? "none"))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/** "FOR 10 · DES 12" (atributos en orden fijo). */
export function StatList({
  values,
}: {
  values: CatalogItem["requirements"] | NonNullable<CatalogItem["scaling"]>;
}) {
  const { t } = useI18n();
  const parts = WEAPON_STATS.filter((s) => values[s] !== undefined).map(
    (s) => `${t(labelKey("stat", s))} ${values[s]}`,
  );
  return <>{parts.length > 0 ? parts.join(" · ") : "—"}</>;
}

/** "Físic 110 · Màgic 87" para daño o acumulación de estados. */
export function ValueList({
  group,
  values,
}: {
  group: "damage" | "status";
  values: Record<string, number | undefined>;
}) {
  const { t } = useI18n();
  const parts = Object.entries(values)
    .filter((entry): entry is [string, number] => (entry[1] ?? 0) > 0)
    .map(([k, v]) => `${t(labelKey(group, k))} ${v}`);
  return <>{parts.length > 0 ? parts.join(" · ") : "—"}</>;
}
```

### 5. `src/pages/CatalogItemPage.tsx` (nuevo)

```tsx
import { Link, useLocation, useParams } from "react-router-dom";
import { WEAPON_STATS } from "../catalog/filter";
import { labelKey } from "../catalog/labels";
import { useI18n } from "../i18n";
import { AFFINITIES } from "../model";
import { useGameData } from "../state/GameDataContext";
import { StatList, ValueList } from "./CatalogPage";

export function CatalogItemPage() {
  const { t, n, l } = useI18n();
  const { items, tags } = useGameData();
  const { id } = useParams();
  const location = useLocation();
  // Volver al catálogo con los mismos filtros con los que se llegó.
  const from = (location.state as { from?: string } | null)?.from;
  const backTo = from ? `/catalog?${from}` : "/catalog";

  const item = items.find((i) => i.id === id);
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

  return (
    <article className="stack catalog-item">
      <Link to={backTo}>← {t("catalog.back")}</Link>
      <header>
        <h2>{name}</h2>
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
      </header>

      <dl className="catalog-facts">
        <dt>{t("catalog.col.requirements")}</dt>
        <dd>
          <StatList values={item.requirements} />
        </dd>
        <dt>{t("catalog.col.scaling")}</dt>
        <dd>
          <StatList values={item.scaling ?? {}} />
        </dd>
        <dt>{t("catalog.detail.baseDamage")}</dt>
        <dd>
          <ValueList group="damage" values={item.baseDamage ?? {}} />
        </dd>
        <dt>{t("catalog.detail.statusBuildup")}</dt>
        <dd>
          <ValueList group="status" values={item.statusBuildup ?? {}} />
        </dd>
        {itemTags.length > 0 && (
          <>
            <dt>{t("catalog.detail.tags")}</dt>
            <dd>{itemTags.map((tag) => l(tag.name)).join(" · ")}</dd>
          </>
        )}
        {item.acquisition && (
          <>
            <dt>{t("catalog.detail.howToGet")}</dt>
            <dd>{l(item.acquisition.description)}</dd>
          </>
        )}
      </dl>

      {affinities.length > 0 && (
        <section>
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
                      <td key={s}>{item.scalingByAffinity?.[a]?.[s] ?? "—"}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </article>
  );
}
```

### 6. Rutas y menú

- `src/App.tsx`:
  - importar `CatalogItemPage` desde `./pages/CatalogItemPage` y `CatalogPage` desde `./pages/CatalogPage`, junto a los otros imports de páginas;
  - justo **antes** de la ruta `builds`, añadir:
    ```tsx
    <Route path="catalog" element={<CatalogPage />} />
    <Route path="catalog/:id" element={<CatalogItemPage />} />
    ```
- `src/components/Layout.tsx`: en `NAV`, justo antes de `{ to: "/builds", … }`, añadir `{ to: "/catalog", key: "nav.catalog" },`.

### 7. Textos — `data/i18n/ca.json`, `es.json`, `en.json`

Añadir `nav.catalog` justo después de `nav.builds`, y el resto al final del fichero, en este orden. Los tres ficheros deben acabar con las mismas claves; lo comprueba `tests/i18n.test.ts`.

Los nombres de los atributos, afinidades, tipos de arma y alteraciones en español y catalán son **provisionales**: el juego no tiene traducción al catalán, y en español no todos están contrastados con el juego. Los revisará el usuario; no hace falta buscarlos.

| Clave | ca | es | en |
| --- | --- | --- | --- |
| `nav.catalog` | Catàleg | Catálogo | Catalog |
| `catalog.search` | Cerca per nom | Buscar por nombre | Search by name |
| `catalog.any` | Qualsevol | Cualquiera | Any |
| `catalog.reset` | Netejar filtres | Limpiar filtros | Clear filters |
| `catalog.results` | {count} de {total} objectes | {count} de {total} objetos | {count} of {total} items |
| `catalog.empty` | Cap objecte compleix els filtres. | Ningún objeto cumple los filtros. | No items match the filters. |
| `catalog.dlcBadge` | DLC | DLC | DLC |
| `catalog.back` | Tornar al catàleg | Volver al catálogo | Back to catalog |
| `catalog.notFound` | Aquest objecte no existeix. | Este objeto no existe. | This item does not exist. |
| `catalog.filter.category` | Categoria | Categoría | Category |
| `catalog.filter.subtype` | Tipus | Tipo | Type |
| `catalog.filter.scaling` | Escalat | Escalado | Scaling |
| `catalog.filter.scalingStat` | Atribut | Atributo | Attribute |
| `catalog.filter.minGrade` | Lletra mínima | Letra mínima | Minimum grade |
| `catalog.filter.gradeOrBetter` | {grade} o millor | {grade} o mejor | {grade} or better |
| `catalog.filter.anyAffinity` | Amb qualsevol afinitat | Con cualquier afinidad | With any affinity |
| `catalog.filter.damage` | Tipus de dany | Tipo de daño | Damage type |
| `catalog.filter.status` | Alteració d'estat | Alteración de estado | Status effect |
| `catalog.filter.upgrade` | Millora | Mejora | Upgrade |
| `catalog.filter.dlc` | Contingut | Contenido | Content |
| `catalog.filter.sort` | Ordenar per | Ordenar por | Sort by |
| `catalog.filter.infusable` | Només les que admeten cendres de guerra | Solo las que admiten cenizas de guerra | Only items that accept Ashes of War |
| `catalog.col.name` | Nom | Nombre | Name |
| `catalog.col.type` | Tipus | Tipo | Type |
| `catalog.col.requirements` | Requisits | Requisitos | Requirements |
| `catalog.col.scaling` | Escalat | Escalado | Scaling |
| `catalog.col.damage` | Dany base | Daño base | Base damage |
| `catalog.col.status` | Alteració | Alteración | Status |
| `catalog.col.upgrade` | Millora | Mejora | Upgrade |
| `catalog.detail.englishName` | Nom en anglès: {name} | Nombre en inglés: {name} | English name: {name} |
| `catalog.detail.infusable` | Admet cendres de guerra | Admite cenizas de guerra | Accepts Ashes of War |
| `catalog.detail.baseDamage` | Dany base (+0) | Daño base (+0) | Base damage (+0) |
| `catalog.detail.statusBuildup` | Acumulació d'alteració (+0) | Acumulación de alteración (+0) | Status buildup (+0) |
| `catalog.detail.tags` | Etiquetes | Etiquetas | Tags |
| `catalog.detail.howToGet` | Com aconseguir-lo | Cómo conseguirlo | How to get it |
| `catalog.detail.scalingByAffinity` | Escalat per afinitat (+0) | Escalado por afinidad (+0) | Scaling by affinity (+0) |
| `catalog.detail.affinity` | Afinitat | Afinidad | Affinity |
| `catalog.category.all` | Totes | Todas | All |
| `catalog.category.weapon` | Armes | Armas | Weapons |
| `catalog.category.catalyst` | Catalitzadors | Catalizadores | Catalysts |
| `catalog.category.shield` | Escuts | Escudos | Shields |
| `catalog.upgrade.all` | Totes | Todas | All |
| `catalog.upgrade.smithing` | Pedres de forja | Piedras de forja | Smithing Stones |
| `catalog.upgrade.somber` | Pedres de forja ombrívoles | Piedras de forja sombrías | Somber Smithing Stones |
| `catalog.upgrade.none` | Sense millora | Sin mejora | No upgrades |
| `catalog.dlc.all` | Tot | Todo | All |
| `catalog.dlc.base` | Joc base | Juego base | Base game |
| `catalog.dlc.sote` | Shadow of the Erdtree | Shadow of the Erdtree | Shadow of the Erdtree |
| `catalog.sort.name` | Nom | Nombre | Name |
| `catalog.sort.damage` | Dany base (de més a menys) | Daño base (de más a menos) | Base damage (high to low) |
| `catalog.sort.requirements` | Requisits (de menys a més) | Requisitos (de menos a más) | Requirements (low to high) |
| `catalog.stat.vig` | VIG | VIG | VIG |
| `catalog.stat.min` | MEN | MEN | MIN |
| `catalog.stat.end` | RES | RES | END |
| `catalog.stat.str` | FOR | FUE | STR |
| `catalog.stat.dex` | DES | DES | DEX |
| `catalog.stat.int` | INT | INT | INT |
| `catalog.stat.fai` | FE | FE | FAI |
| `catalog.stat.arc` | ARC | ARC | ARC |
| `catalog.damage.physical` | Físic | Físico | Physical |
| `catalog.damage.magic` | Màgic | Mágico | Magic |
| `catalog.damage.fire` | Foc | Fuego | Fire |
| `catalog.damage.lightning` | Llamp | Rayo | Lightning |
| `catalog.damage.holy` | Sagrat | Sagrado | Holy |
| `catalog.status.bleed` | Hemorràgia | Hemorragia | Bleed |
| `catalog.status.frost` | Congelació | Congelación | Frostbite |
| `catalog.status.poison` | Verí | Veneno | Poison |
| `catalog.status.rot` | Putrefacció escarlata | Putrefacción escarlata | Scarlet Rot |
| `catalog.status.sleep` | Son | Sueño | Sleep |
| `catalog.status.madness` | Bogeria | Locura | Madness |
| `catalog.status.death` | Plaga mortal | Plaga mortal | Death Blight |
| `catalog.affinity.standard` | Estàndard | Estándar | Standard |
| `catalog.affinity.heavy` | Pesada | Pesada | Heavy |
| `catalog.affinity.keen` | Afilada | Afilada | Keen |
| `catalog.affinity.quality` | Qualitat | Calidad | Quality |
| `catalog.affinity.fire` | Foc | Fuego | Fire |
| `catalog.affinity.flame-art` | Art de la flama | Arte de la llama | Flame Art |
| `catalog.affinity.lightning` | Llamp | Rayo | Lightning |
| `catalog.affinity.sacred` | Sagrada | Sagrada | Sacred |
| `catalog.affinity.magic` | Màgica | Mágica | Magic |
| `catalog.affinity.cold` | Gèlida | Gélida | Cold |
| `catalog.affinity.poison` | Verinosa | Venenosa | Poison |
| `catalog.affinity.blood` | Sagnant | Sangrienta | Blood |
| `catalog.affinity.occult` | Oculta | Oculta | Occult |
| `catalog.subtype.dagger` | Daga | Daga | Dagger |
| `catalog.subtype.straight-sword` | Espasa recta | Espada recta | Straight Sword |
| `catalog.subtype.greatsword` | Espasa gran | Mandoble | Greatsword |
| `catalog.subtype.colossal-sword` | Espasa colossal | Espada colosal | Colossal Sword |
| `catalog.subtype.curved-sword` | Espasa corba | Espada curva | Curved Sword |
| `catalog.subtype.curved-greatsword` | Espasa gran corba | Mandoble curvo | Curved Greatsword |
| `catalog.subtype.katana` | Katana | Katana | Katana |
| `catalog.subtype.twinblade` | Fulla doble | Hoja doble | Twinblade |
| `catalog.subtype.thrusting-sword` | Estoc | Estoque | Thrusting Sword |
| `catalog.subtype.heavy-thrusting-sword` | Estoc pesant | Estoque pesado | Heavy Thrusting Sword |
| `catalog.subtype.axe` | Destral | Hacha | Axe |
| `catalog.subtype.greataxe` | Destral gran | Gran hacha | Greataxe |
| `catalog.subtype.hammer` | Martell | Martillo | Hammer |
| `catalog.subtype.great-hammer` | Martell gran | Gran martillo | Great Hammer |
| `catalog.subtype.flail` | Maça d'armes | Mangual | Flail |
| `catalog.subtype.spear` | Llança | Lanza | Spear |
| `catalog.subtype.great-spear` | Llança gran | Gran lanza | Great Spear |
| `catalog.subtype.halberd` | Alabarda | Alabarda | Halberd |
| `catalog.subtype.reaper` | Dalla | Guadaña | Reaper |
| `catalog.subtype.fist` | Puny | Puño | Fist |
| `catalog.subtype.claw` | Urpa | Garra | Claw |
| `catalog.subtype.whip` | Fuet | Látigo | Whip |
| `catalog.subtype.colossal-weapon` | Arma colossal | Arma colosal | Colossal Weapon |
| `catalog.subtype.light-bow` | Arc lleuger | Arco ligero | Light Bow |
| `catalog.subtype.bow` | Arc | Arco | Bow |
| `catalog.subtype.greatbow` | Arc gran | Gran arco | Greatbow |
| `catalog.subtype.crossbow` | Ballesta | Ballesta | Crossbow |
| `catalog.subtype.ballista` | Balista | Balista | Ballista |
| `catalog.subtype.glintstone-staff` | Bastó de pedra brillant | Bastón de piedra brillante | Glintstone Staff |
| `catalog.subtype.dual-catalyst` | Catalitzador doble | Catalizador doble | Dual Catalyst |
| `catalog.subtype.sacred-seal` | Segell sagrat | Sello sagrado | Sacred Seal |
| `catalog.subtype.small-shield` | Escut petit | Escudo pequeño | Small Shield |
| `catalog.subtype.medium-shield` | Escut mitjà | Escudo mediano | Medium Shield |
| `catalog.subtype.greatshield` | Escut gran | Gran escudo | Greatshield |
| `catalog.subtype.torch` | Torxa | Antorcha | Torch |
| `catalog.subtype.hand-to-hand` | Arts marcials | Artes marciales | Hand-to-Hand Art |
| `catalog.subtype.perfume-bottle` | Flascó de perfum | Frasco de perfume | Perfume Bottle |
| `catalog.subtype.thrusting-shield` | Escut d'estocada | Escudo de estocada | Thrusting Shield |
| `catalog.subtype.throwing-blade` | Fulla llancívola | Hoja arrojadiza | Throwing Blade |
| `catalog.subtype.backhand-blade` | Fulla inversa | Hoja inversa | Backhand Blade |
| `catalog.subtype.light-greatsword` | Espasa gran lleugera | Mandoble ligero | Light Greatsword |
| `catalog.subtype.great-katana` | Katana gran | Gran katana | Great Katana |
| `catalog.subtype.beast-claw` | Urpa de bèstia | Garra de bestia | Beast Claw |
| `catalog.moreFilters` | Més filtres ({count} actius) | Más filtros ({count} activos) | More filters ({count} active) |

### 8. Estilos — `src/styles.css`

Añadir al final:

```css
/* --- Catálogo --- */
.catalog {
  align-items: stretch;
}

.catalog-filters {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
  gap: 0.75rem 1rem;
  align-items: end;
}

.catalog-search,
.catalog-more {
  grid-column: 1 / -1;
}

.catalog-more summary {
  cursor: pointer;
  padding: 0.5rem 0;
}

@media (min-width: 40rem) {
  .catalog-scaling {
    grid-column: span 2;
  }
}

.catalog-filters fieldset {
  border: 1px solid var(--border);
  border-radius: 0.375rem;
  padding: 0.5rem;
  margin: 0;
}

input[type="search"] {
  font: inherit;
  color: var(--text);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 0.375rem;
  padding: 0.5rem 0.75rem;
  min-height: 2.75rem;
}

.table-scroll {
  overflow-x: auto;
}

.catalog-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;
}

.catalog-table th,
.catalog-table td {
  text-align: left;
  padding: 0.4rem 0.6rem;
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}

.catalog-table thead th {
  color: var(--muted);
  font-weight: 600;
}

td .badge {
  margin-left: 0.4rem;
}

.badge {
  display: inline-block;
  padding: 0 0.4rem;
  font-size: 0.75rem;
  border: 1px solid var(--border);
  border-radius: 999px;
  color: var(--muted);
}

.catalog-facts {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: 0.4rem 1rem;
  margin: 0;
}

.catalog-facts dt {
  color: var(--muted);
}

.catalog-facts dd {
  margin: 0;
}
```

### 9. Documentación

- `DOCUMENTATION.md` §8, tabla de rutas: añadir, antes de `/#/builds`, las filas `` `/#/catalog` `` (Catálogo de armas, escudos y catalizadores con filtros en la URL) y `` `/#/catalog/<id>` `` (ficha de un objeto con escalado por afinidad). Cambiar la descripción de `/#/builds` por «Constructor de builds».
- `DOCUMENTATION.md` §2, árbol de `src/`: añadir `│  ├─ catalog/                  # Filtros del catálogo (puro, sin React)` después de `builds/`, y en `pages/` añadir «Catálogo» a la lista.
- `docs/como-funciona.md`: añadir un apartado corto «Flujo 6 · Filtrar el catálogo», con la traza de la sección «Explicación esperada».

## Tests

- `tests/catalog-filter.test.ts` (nuevo):

```ts
import { describe, expect, it } from "vitest";
import {
  DEFAULT_FILTERS,
  applyFilters,
  countAdvancedFilters,
  filtersToParams,
  gradeAtLeast,
  normalizeText,
  parseFilters,
  subtypesOf,
  type CatalogFilters,
} from "../src/catalog/filter";
import type { CatalogItem } from "../src/model";

const longsword: CatalogItem = {
  id: "longsword",
  category: "weapon",
  name: { en: "Longsword", es: "Espada larga" },
  dlc: "base",
  subtype: "straight-sword",
  requirements: { str: 10, dex: 10 },
  scaling: { str: "D", dex: "D" },
  scalingByAffinity: { standard: { str: "D", dex: "D" }, magic: { str: "E", dex: "E", int: "D" } },
  canInfuse: true,
  upgrade: "smithing",
  baseDamage: { physical: 110 },
  tags: [],
};

const moonveil: CatalogItem = {
  id: "moonveil",
  category: "weapon",
  name: { en: "Moonveil" },
  dlc: "base",
  subtype: "katana",
  requirements: { str: 12, dex: 18, int: 23 },
  scaling: { str: "E", dex: "D", int: "C" },
  canInfuse: false,
  upgrade: "somber",
  baseDamage: { physical: 73, magic: 87 },
  statusBuildup: { bleed: 50 },
  tags: [],
};

const epee: CatalogItem = {
  id: "great-epee",
  category: "weapon",
  name: { en: "Great Épée" },
  dlc: "sote",
  subtype: "heavy-thrusting-sword",
  requirements: { str: 15, dex: 16 },
  scaling: { str: "D", dex: "D" },
  canInfuse: true,
  upgrade: "smithing",
  baseDamage: { physical: 124 },
  tags: [],
};

const staff: CatalogItem = {
  id: "meteorite-staff",
  category: "catalyst",
  name: { en: "Meteorite Staff" },
  dlc: "base",
  subtype: "glintstone-staff",
  requirements: { str: 6, int: 18 },
  scaling: { str: "D", int: "S" },
  canInfuse: false,
  baseDamage: { physical: 39 },
  tags: [],
};

const items = [longsword, moonveil, epee, staff];
const ids = (f: Partial<CatalogFilters>, language: "ca" | "es" | "en" = "en") =>
  applyFilters(items, { ...DEFAULT_FILTERS, ...f }, language).map((i) => i.id);

describe("utilidades", () => {
  it("normalizeText quita acentos y mayúsculas", () => {
    expect(normalizeText("  Great Épée ")).toBe("great epee");
  });

  it("gradeAtLeast compara letras (S es la mejor)", () => {
    expect(gradeAtLeast("C", "C")).toBe(true);
    expect(gradeAtLeast("S", "C")).toBe(true);
    expect(gradeAtLeast("D", "C")).toBe(false);
    expect(gradeAtLeast(undefined, "E")).toBe(false);
    expect(gradeAtLeast("-", "E")).toBe(false);
  });

  it("subtypesOf lista los subtipos sin repetir y ordenados", () => {
    expect(subtypesOf(items)).toEqual([
      "glintstone-staff",
      "heavy-thrusting-sword",
      "katana",
      "straight-sword",
    ]);
  });
});

describe("applyFilters", () => {
  it("sin filtros devuelve todo ordenado por nombre", () => {
    expect(ids({})).toEqual(["great-epee", "longsword", "meteorite-staff", "moonveil"]);
  });

  it("busca sin acentos, en el nombre traducido, en inglés y en el id", () => {
    expect(ids({ q: "epee" })).toEqual(["great-epee"]);
    expect(ids({ q: "espada larga" }, "es")).toEqual(["longsword"]);
    expect(ids({ q: "longsword" }, "es")).toEqual(["longsword"]);
    expect(ids({ q: "meteorite-staff" })).toEqual(["meteorite-staff"]);
  });

  it("filtra por categoría y subtipo", () => {
    expect(ids({ category: "catalyst" })).toEqual(["meteorite-staff"]);
    expect(ids({ subtype: "katana" })).toEqual(["moonveil"]);
  });

  it("filtra por escalado mínimo, con o sin afinidades", () => {
    expect(ids({ stat: "int", minGrade: "C" })).toEqual(["meteorite-staff", "moonveil"]);
    expect(ids({ stat: "int", minGrade: "D" })).toEqual(["meteorite-staff", "moonveil"]);
    expect(ids({ stat: "int", minGrade: "D", anyAffinity: true })).toEqual([
      "longsword",
      "meteorite-staff",
      "moonveil",
    ]);
  });

  it("filtra por daño, estado, mejora, cenizas y DLC", () => {
    expect(ids({ damage: "magic" })).toEqual(["moonveil"]);
    expect(ids({ status: "bleed" })).toEqual(["moonveil"]);
    expect(ids({ upgrade: "somber" })).toEqual(["moonveil"]);
    expect(ids({ upgrade: "none" })).toEqual(["meteorite-staff"]);
    expect(ids({ infusable: true })).toEqual(["great-epee", "longsword"]);
    expect(ids({ dlc: "sote" })).toEqual(["great-epee"]);
  });

  it("ordena por daño (de más a menos) y por requisitos (de menos a más)", () => {
    expect(ids({ sort: "damage" })).toEqual(["moonveil", "great-epee", "longsword", "meteorite-staff"]);
    expect(ids({ sort: "requirements" })).toEqual(["longsword", "meteorite-staff", "great-epee", "moonveil"]);
  });
});

describe("filtros en la URL", () => {
  it("solo escribe lo que no es por defecto y se puede leer de vuelta", () => {
    const filters: CatalogFilters = {
      ...DEFAULT_FILTERS,
      q: "moon",
      stat: "int",
      minGrade: "C",
      anyAffinity: true,
    };
    const params = filtersToParams(filters);
    expect(params.toString()).toBe("q=moon&stat=int&minGrade=C&anyAffinity=1");
    expect(parseFilters(params)).toEqual(filters);
  });

  it("ignora valores desconocidos", () => {
    const f = parseFilters(new URLSearchParams("category=potato&stat=luck&sort=x&subtype=<b>"));
    expect(f).toEqual(DEFAULT_FILTERS);
  });
});

describe("countAdvancedFilters", () => {
  it("cuenta solo los filtros de la sección plegable", () => {
    expect(countAdvancedFilters(DEFAULT_FILTERS)).toBe(0);
    expect(countAdvancedFilters({ ...DEFAULT_FILTERS, q: "moon", category: "weapon" })).toBe(0);
    expect(countAdvancedFilters({ ...DEFAULT_FILTERS, stat: "int", infusable: true, sort: "damage" })).toBe(
      3,
    );
  });
});
```

- `tests/catalog-labels.test.ts` (nuevo). Comprueba que hay traducción para cada subtipo, atributo, afinidad, tipo de daño, alteración y opción de filtro:

```ts
import { describe, expect, it } from "vitest";
import ca from "../data/i18n/ca.json";
import { CATEGORY_FILTERS, DLC_FILTERS, SORTS, UPGRADE_FILTERS } from "../src/catalog/filter";
import { labelKey, type LabelGroup } from "../src/catalog/labels";
import { AFFINITIES, DamageTypeSchema, STATS, StatusEffectSchema } from "../src/model";
import { SUBTYPE_BY_WEAPON_TYPE } from "../scripts/lib/regulation";

const groups: [LabelGroup, readonly string[]][] = [
  ["subtype", Object.values(SUBTYPE_BY_WEAPON_TYPE)],
  ["stat", STATS],
  ["affinity", AFFINITIES],
  ["damage", DamageTypeSchema.options],
  ["status", StatusEffectSchema.options],
  ["category", CATEGORY_FILTERS],
  ["upgrade", UPGRADE_FILTERS],
  ["dlc", DLC_FILTERS],
  ["sort", SORTS],
];

describe("textos del catálogo", () => {
  it.each(groups)("hay traducción para cada valor de %s", (group, values) => {
    const missing = values.filter((v) => !(labelKey(group, v) in ca));
    expect(missing).toEqual([]);
  });
});
```

## Criterios de aceptación

- [ ] El menú muestra «Catàleg» y `/#/catalog` lista 487 objetos.
- [ ] `/#/catalog?stat=int&minGrade=C&damage=magic` muestra 3 resultados: Bastard's Stars, Dark Moon Greatsword y Moonveil. La sección «Més filtres (2 actius)» sale abierta.
- [ ] Escribir «epee» en la búsqueda encuentra Great Épée.
- [ ] Al pulsar un nombre se abre la ficha; «Tornar al catàleg» vuelve con los mismos filtros.
- [ ] `/#/catalog/no-existe` muestra «Aquest objecte no existeix.».
- [ ] Al cambiar el idioma en Configuració, la página cambia de idioma.
- [ ] En un móvil de 390 px de ancho, los filtros avanzados están plegados y la tabla se desplaza en horizontal.
- [ ] `npm run check` (69 tests) y `npm run build` en verde.

## Explicación esperada

- Qué es `useSearchParams` y por qué guardar los filtros en la URL en lugar de en `useState`.
- Qué hace `useMemo` aquí: no repetir el filtrado de 487 objetos en cada pintado si no cambian los filtros, los datos ni el idioma.
- Por qué la lógica está en `src/catalog/filter.ts` y no dentro del componente.
- Cómo `labelKey` construye la clave de traducción y por qué hay un test que comprueba que existen todas.
- Traza con `fichero:línea`: el usuario elige «INT» en el desplegable → `set("stat", …)` en `CatalogPage.tsx` → `filtersToParams` → la URL cambia → `parseFilters` → `applyFilters` → `matchesFilters` y `gradeAtLeast` → la tabla se vuelve a pintar → clic en un nombre → `CatalogItemPage` lee `:id` con `useParams` y vuelve con `location.state.from`.

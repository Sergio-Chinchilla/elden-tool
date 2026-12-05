# TAREA-006 · Rediseño de la página «Armes»: barra lateral de filtros y tabla legible

Estado: hecha (2026-12-05)
Depende de: TAREA-005 (hecha). Parte del código **actual** del repositorio: `src/pages/WeaponsPage.tsx`, `src/pages/WeaponPage.tsx`, `src/catalog/filter.ts`.

## Objetivo

Arreglar los dos problemas de la página `/#/weapons`:

1. **La tabla se corta por la derecha** sin ninguna pista de que hay más columnas, y el texto se lee mal: letra pequeña y cabeceras de color apagado.
2. **Los filtros están «tirados»**: una rejilla con controles de alturas distintas, un recuadro de escalado que descuadra, un botón suelto y casillas mal alineadas.

### Diseño nuevo

Diseño de referencia en Claude Design (escritorio, móvil y ventana de filtros): https://claude.ai/artifact/DUyhFPdfg9GhPVwfTA19d7. El código de esta tarea es el que manda; el diseño sirve para ver el resultado esperado.

**Pantalla ancha (≥ 72rem, unos 1150 px): dos columnas.**
- **Izquierda: barra lateral fija «Filtres»** (17rem, se queda quieta al desplazar la página). Tiene un enlace «Netejar filtres» arriba y los grupos en este orden, de lo general a lo concreto:
  - Categoria;
  - Tipus (desplegable, porque son unos 40);
  - Escalat: el atributo y, al elegir uno, aparecen debajo, sangradas, la **letra mínima y la letra máxima** (S–E; por ejemplo «INT entre C i A»), una nota «S és la millor i E la pitjor» y el interruptor «amb qualsevol afinitat»;
  - Tipus de dany;
  - Alteració d'estat;
  - Millora;
  - Contingut;
  - interruptor «només les que admeten cendres de guerra».

  Las opciones son **chips** (botones redondeados; el elegido, en dorado) en lugar de desplegables: se ve de un vistazo qué hay elegido, y se usan con teclado porque por dentro son botones de radio. Los tipos de daño y las alteraciones llevan un **punto de color**.
- **Derecha:**
  - una barra con la búsqueda y el orden;
  - debajo, el **recuento de resultados y los filtros activos como chips quitables** («INT B o millor ✕», «INT entre C i A ✕», «Màgic ✕»… y «Netejar filtres»);
  - después, la tabla.

**Pantalla estrecha (< 72rem).** La barra lateral desaparece:
- junto a la búsqueda aparece un botón **«Filtres»** con el número de filtros activos;
- el botón abre una **ventana lateral** (`<dialog>` nativo, que atrapa el foco y se cierra con Escape) con los mismos filtros y un botón fijo abajo, «Veure N resultats».

**Tabla nueva, con menos columnas y más legible:**
- **Nom**: el nombre en negrita, la etiqueta DLC y, debajo en pequeño, «tipo · mejora». El tipo y la mejora dejan de ocupar columnas propias.
- **FOR · DES · INT · FE · ARC**: una columna estrecha por atributo, con el requisito y la letra de escalado juntos (por ejemplo «48 [B]»). La letra va en una cajita: dorada rellena para S y A, contorno dorado para B y C, gris para D y E. Así se ve enseguida qué atributo usa cada arma, y desaparecen las dos columnas largas «FOR 8 · INT 48».
- **Dany base** y **Alteració**: etiquetas de color por tipo, por ejemplo «Màgic **87**». El color solo ayuda: el texto siempre dice el tipo.
- Cabecera fija con fondo, letra de 0,95rem, filas resaltadas al pasar el ratón y números de ancho fijo.
- Si aun así no cabe, la tabla se desplaza en horizontal **con una sombra en el borde** que indica que hay más.
- **En el móvil (< 48rem) cada fila es una tarjeta**, solo con CSS:
  - el nombre arriba;
  - los cinco atributos en una fila de cajitas;
  - debajo, las etiquetas de daño y de alteración, si las hay.

Ya se ha probado en una copia exacta del repositorio actual:
- pasan los 81 tests, el lint y el build;
- se ha revisado en el navegador a 1440 px, 1024 px y 390 px, en tema oscuro y claro;
- se ha comprobado que la ventana se cierra con Escape, que quitar un chip actualiza la URL y que no hay errores en la consola.

## Contexto

- `src/pages/WeaponsPage.tsx` es hoy un solo componente de unas 300 líneas que mezcla filtros, tabla y textos. Se divide en piezas pequeñas:
  - `components/ChoiceChips.tsx`: grupo de chips, reutilizable en otras páginas (Bosses, Builds…);
  - `components/weapons/WeaponFilters.tsx`: el panel de filtros;
  - `components/weapons/WeaponResults.tsx`: la tabla;
  - `components/weapons/values.tsx`: piezas pequeñas compartidas con la ficha;
  - `hooks/useMediaQuery.ts`: saber si la pantalla es ancha.
- `StatList` y `ValueList` se exportaban desde `WeaponsPage.tsx` y los usa `WeaponPage.tsx` (la ficha). Pasan a `components/weapons/values.tsx`, y `ValueList` se convierte en `ValuePills`, con etiquetas de color.
- La lógica sigue siendo pura y está en `src/catalog/filter.ts`. `countAdvancedFilters` desaparece, porque ya no hay sección «Más filtros», y en su lugar están `activeFilters`, `clearFilter` y `clearAllFilters`.
- **Escalado con mínimo y máximo:** nuevo filtro `maxGrade` (por defecto `S`, en la URL `maxGrade=A`). Un arma pasa si su letra está entre la mínima y la máxima, ambas incluidas (`gradeBetween`). Si el usuario las elige al revés (mínima A, máxima C), se entiende «de C a A». `scalingRange` decide el texto del chip: «C o millor» si la máxima es S, «B» si las dos coinciden y «entre C i A» en los demás casos.
- **Ancho de la página:** `.content` limita todo a 64rem. Esta página necesita más, y se amplía solo para ella con `.content:has(.catalog-page)` (CSS `:has`, que funciona en todos los navegadores actuales). Así no hay que tocar `Layout.tsx`.
- Recordatorio (error TS6142): lo que importen los tests no puede importar desde `../i18n` (index.tsx). `filter.ts` no lo hace.

## Fuera de alcance

- No cambiar el modelo, los datos ni la ficha (`WeaponPage.tsx`), salvo el import. De la lógica de filtrado solo cambia lo necesario para la letra máxima.
- Ordenar pulsando en las cabeceras: posible mejora futura.
- No añadir dependencias ni iconos externos: «✕» es texto.

## Pasos

### 1. `src/hooks/useMediaQuery.ts` (nuevo)

```ts
import { useSyncExternalStore } from "react";

/**
 * true mientras la pantalla cumpla la media query (por ejemplo "(min-width: 64rem)").
 * Se vuelve a pintar el componente cuando cambia (al girar el móvil o cambiar el tamaño de la ventana).
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
```

### 2. `src/components/ChoiceChips.tsx` (nuevo)

```tsx
import { useId } from "react";

export interface ChipOption<T extends string> {
  value: T;
  label: string;
  /** Clase extra para el chip (por ejemplo, el color de un tipo de daño). */
  className?: string;
}

interface Props<T extends string> {
  legend: string;
  options: readonly ChipOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

/**
 * Grupo de opciones excluyentes con aspecto de «chips».
 * Por dentro son botones de radio: se usan con el teclado (Tab para entrar, flechas para moverse)
 * y los lectores de pantalla los anuncian como un grupo.
 */
export function ChoiceChips<T extends string>({ legend, options, value, onChange }: Props<T>) {
  const name = useId();
  return (
    <fieldset className="filter-group">
      <legend className="filter-label">{legend}</legend>
      <div className="chips">
        {options.map((option) => (
          <label key={option.value} className={`chip ${option.className ?? ""}`}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
```

### 3. `src/components/weapons/values.tsx` (nuevo)

```tsx
import { WEAPON_STATS } from "../../catalog/filter";
import { labelKey } from "../../catalog/labels";
import { useI18n } from "../../i18n";
import type { CatalogItem, Grade } from "../../model";

/** "FOR 10 · DES 12" (atributos en orden fijo). Se usa en la ficha del arma. */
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

/**
 * Etiquetas de color para daño o acumulación de estados: «Màgic 87».
 * El color es solo una ayuda: el texto siempre dice el tipo.
 */
export function ValuePills({
  group,
  values,
}: {
  group: "damage" | "status";
  values: Record<string, number | undefined>;
}) {
  const { t } = useI18n();
  const entries = Object.entries(values).filter((entry): entry is [string, number] => (entry[1] ?? 0) > 0);
  if (entries.length === 0) return <span className="faint">—</span>;
  return (
    <span className="pills">
      {entries.map(([key, value]) => (
        <span key={key} className={`pill pill-${key}`}>
          {t(labelKey(group, key))} <strong>{value}</strong>
        </span>
      ))}
    </span>
  );
}

/** Letra de escalado con color según lo buena que es (S/A destacan, D/E se atenúan). */
export function GradeMark({ grade }: { grade: Grade | undefined }) {
  if (!grade || grade === "-") return null;
  return <span className={`grade grade-${grade.toLowerCase()}`}>{grade}</span>;
}
```

### 4. `src/components/weapons/WeaponFilters.tsx` (nuevo)

```tsx
import {
  CATEGORY_FILTERS,
  DLC_FILTERS,
  UPGRADE_FILTERS,
  WEAPON_STATS,
  type CatalogFilters,
} from "../../catalog/filter";
import { labelKey } from "../../catalog/labels";
import { useI18n } from "../../i18n";
import { DamageTypeSchema, StatusEffectSchema, type Grade } from "../../model";
import { ChoiceChips } from "../ChoiceChips";

const GRADES: readonly Grade[] = ["S", "A", "B", "C", "D", "E"];

interface Props {
  filters: CatalogFilters;
  subtypes: string[];
  set: <K extends keyof CatalogFilters>(key: K, value: CatalogFilters[K]) => void;
}

/**
 * Todos los filtros, agrupados de arriba abajo de lo más general a lo más concreto.
 * El mismo componente se pinta en la barra lateral (pantalla ancha) o en la ventana de filtros (móvil).
 */
export function WeaponFilters({ filters, subtypes, set }: Props) {
  const { t } = useI18n();
  const any = t("catalog.any");

  return (
    <div className="filter-groups">
      <ChoiceChips
        legend={t("catalog.filter.category")}
        value={filters.category}
        onChange={(v) => set("category", v)}
        options={CATEGORY_FILTERS.map((c) => ({ value: c, label: t(labelKey("category", c)) }))}
      />

      <label className="filter-group">
        <span className="filter-label">{t("catalog.filter.subtype")}</span>
        <select value={filters.subtype} onChange={(e) => set("subtype", e.target.value)}>
          <option value="">{any}</option>
          {subtypes.map((s) => (
            <option key={s} value={s}>
              {t(labelKey("subtype", s))}
            </option>
          ))}
        </select>
      </label>

      <ChoiceChips
        legend={t("catalog.filter.scaling")}
        value={filters.stat}
        onChange={(v) => set("stat", v)}
        options={[
          { value: "" as const, label: any },
          ...WEAPON_STATS.map((s) => ({ value: s, label: t(labelKey("stat", s)) })),
        ]}
      />
      {filters.stat && (
        <div className="filter-subgroup">
          <ChoiceChips
            legend={t("catalog.filter.minGrade")}
            value={filters.minGrade}
            onChange={(v) => set("minGrade", v)}
            options={GRADES.map((g) => ({ value: g, label: g, className: "chip-grade" }))}
          />
          <ChoiceChips
            legend={t("catalog.filter.maxGrade")}
            value={filters.maxGrade}
            onChange={(v) => set("maxGrade", v)}
            options={GRADES.map((g) => ({ value: g, label: g, className: "chip-grade" }))}
          />
          <p className="filter-hint">{t("catalog.filter.gradeHint")}</p>
          <label className="switch">
            <input
              type="checkbox"
              checked={filters.anyAffinity}
              onChange={(e) => set("anyAffinity", e.target.checked)}
            />
            <span>{t("catalog.filter.anyAffinity")}</span>
          </label>
        </div>
      )}

      <ChoiceChips
        legend={t("catalog.filter.damage")}
        value={filters.damage}
        onChange={(v) => set("damage", v)}
        options={[
          { value: "" as const, label: any },
          ...DamageTypeSchema.options.map((d) => ({
            value: d,
            label: t(labelKey("damage", d)),
            className: `chip-dot pill-${d}`,
          })),
        ]}
      />

      <ChoiceChips
        legend={t("catalog.filter.status")}
        value={filters.status}
        onChange={(v) => set("status", v)}
        options={[
          { value: "" as const, label: any },
          ...StatusEffectSchema.options.map((s) => ({
            value: s,
            label: t(labelKey("status", s)),
            className: `chip-dot pill-${s}`,
          })),
        ]}
      />

      <ChoiceChips
        legend={t("catalog.filter.upgrade")}
        value={filters.upgrade}
        onChange={(v) => set("upgrade", v)}
        options={UPGRADE_FILTERS.map((u) => ({ value: u, label: t(labelKey("upgrade", u)) }))}
      />

      <ChoiceChips
        legend={t("catalog.filter.dlc")}
        value={filters.dlc}
        onChange={(v) => set("dlc", v)}
        options={DLC_FILTERS.map((d) => ({ value: d, label: t(labelKey("dlc", d)) }))}
      />

      <label className="switch">
        <input
          type="checkbox"
          checked={filters.infusable}
          onChange={(e) => set("infusable", e.target.checked)}
        />
        <span>{t("catalog.filter.infusable")}</span>
      </label>
    </div>
  );
}
```

### 5. `src/components/weapons/WeaponResults.tsx` (nuevo)

```tsx
import { Link } from "react-router-dom";
import { WEAPON_STATS } from "../../catalog/filter";
import { labelKey } from "../../catalog/labels";
import { useI18n } from "../../i18n";
import type { CatalogItem } from "../../model";
import { GradeMark, ValuePills } from "./values";

interface Props {
  items: CatalogItem[];
  /** Filtros actuales (texto de la URL), para volver a ellos desde la ficha. */
  from: string;
}

/**
 * Resultados. En pantalla ancha es una tabla; en el móvil cada fila se convierte en una tarjeta (solo CSS).
 * Requisito y escalado van juntos en una columna por atributo: «INT 48 B».
 */
export function WeaponResults({ items, from }: Props) {
  const { t, n } = useI18n();
  return (
    <table className="weapon-table">
      <caption className="visually-hidden">{t("catalog.tableCaption")}</caption>
      <thead>
        <tr>
          <th scope="col">{t("catalog.col.name")}</th>
          {WEAPON_STATS.map((s) => (
            <th key={s} scope="col" className="col-stat">
              <abbr title={t("catalog.col.statHint")}>{t(labelKey("stat", s))}</abbr>
            </th>
          ))}
          <th scope="col">{t("catalog.col.damage")}</th>
          <th scope="col">{t("catalog.col.status")}</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr key={item.id}>
            <th scope="row" className="cell-name">
              <Link to={`/weapons/${item.id}`} state={{ from }}>
                {n(item.name)}
              </Link>
              {item.dlc === "sote" && <span className="badge">{t("catalog.dlcBadge")}</span>}
              <span className="cell-sub">
                {item.subtype ? t(labelKey("subtype", item.subtype)) : t(labelKey("category", item.category))}
                {" · "}
                {t(labelKey("upgrade", item.upgrade ?? "none"))}
              </span>
            </th>
            {WEAPON_STATS.map((s) => {
              const req = item.requirements[s];
              const grade = item.scaling?.[s];
              const label = t(labelKey("stat", s));
              return (
                <td key={s} className="cell-stat" data-label={label}>
                  {req === undefined && !grade ? (
                    <span className="faint" aria-label={t("catalog.statNone", { stat: label })}>
                      —
                    </span>
                  ) : (
                    <>
                      <span className="req">{req ?? 0}</span>
                      <GradeMark grade={grade} />
                    </>
                  )}
                </td>
              );
            })}
            <td className="cell-damage">
              <ValuePills group="damage" values={item.baseDamage ?? {}} />
            </td>
            <td className="cell-status">
              <ValuePills group="status" values={item.statusBuildup ?? {}} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
```

### 6. `src/pages/WeaponsPage.tsx` — sustituir el fichero entero

Las funciones `StatList` y `ValueList` del final desaparecen de aquí (paso 3).

```tsx
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  SORTS,
  activeFilters,
  applyFilters,
  clearAllFilters,
  clearFilter,
  filtersToParams,
  parseFilters,
  scalingRange,
  subtypesOf,
  type ActiveFilterKey,
  type CatalogFilters,
} from "../catalog/filter";
import { labelKey } from "../catalog/labels";
import { WeaponFilters } from "../components/weapons/WeaponFilters";
import { WeaponResults } from "../components/weapons/WeaponResults";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { useI18n } from "../i18n";
import { useGameData } from "../state/GameDataContext";

/** A partir de este ancho los filtros van en una barra lateral fija; por debajo, en una ventana. */
const WIDE = "(min-width: 72rem)";

export function WeaponsPage() {
  const { t, language } = useI18n();
  const { items } = useGameData();
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => parseFilters(params), [params]);
  const results = useMemo(() => applyFilters(items, filters, language), [items, filters, language]);
  const subtypes = useMemo(() => subtypesOf(items), [items]);
  const active = activeFilters(filters);
  const wide = useMediaQuery(WIDE);

  /** Sustituye todos los filtros y actualiza la URL (sin añadir una entrada al historial por cada cambio). */
  const replace = (next: CatalogFilters) => setParams(filtersToParams(next), { replace: true });
  const set = <K extends keyof CatalogFilters>(key: K, value: CatalogFilters[K]) =>
    replace({ ...filters, [key]: value });

  // Ventana de filtros (solo en pantallas estrechas). <dialog> nativo: atrapa el foco y se cierra con Escape.
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (dialogOpen && !wide && !dialog.open) dialog.showModal();
    if ((!dialogOpen || wide) && dialog.open) dialog.close();
  }, [dialogOpen, wide]);

  /** Texto del chip de un filtro activo: «INT B o millor», «Màgic»… */
  const chipLabel = (key: ActiveFilterKey): string => {
    switch (key) {
      case "category":
        return t(labelKey("category", filters.category));
      case "subtype":
        return t(labelKey("subtype", filters.subtype));
      case "stat": {
        const stat = t(labelKey("stat", filters.stat));
        const range = scalingRange(filters);
        const text =
          range.kind === "range"
            ? t("catalog.chip.scalingRange", { stat, min: range.min, max: range.max })
            : range.kind === "exact"
              ? t("catalog.chip.scalingExact", { stat, grade: range.grade })
              : t("catalog.chip.scaling", { stat, grade: range.grade });
        return text + (filters.anyAffinity ? ` (${t("catalog.chip.anyAffinity")})` : "");
      }
      case "damage":
        return t(labelKey("damage", filters.damage));
      case "status":
        return t(labelKey("status", filters.status));
      case "upgrade":
        return t(labelKey("upgrade", filters.upgrade));
      case "dlc":
        return t(labelKey("dlc", filters.dlc));
      case "infusable":
        return t("catalog.chip.infusable");
    }
  };

  const panel = <WeaponFilters filters={filters} subtypes={subtypes} set={set} />;

  const clearAll = (
    <button
      type="button"
      className="link-button"
      disabled={active.length === 0}
      onClick={() => replace(clearAllFilters(filters))}
    >
      {t("catalog.reset")}
    </button>
  );

  return (
    <section className="catalog-page" aria-labelledby="weapons-title">
      <header className="catalog-header">
        <h2 id="weapons-title" className="page-title">
          {t("nav.weapons")}
        </h2>
        <p className="page-lead">{t("section.weapons")}</p>
      </header>

      <div className="catalog-layout">
        {wide && (
          <aside className="filter-panel" aria-labelledby="filters-title">
            <div className="filter-panel-head">
              <h3 id="filters-title">{t("catalog.filters")}</h3>
              {clearAll}
            </div>
            {panel}
          </aside>
        )}

        <div className="catalog-main">
          <div className="catalog-toolbar" role="search">
            <input
              type="search"
              className="search-input"
              aria-label={t("catalog.search")}
              placeholder={t("catalog.searchPlaceholder")}
              value={filters.q}
              onChange={(e) => set("q", e.target.value)}
            />
            {!wide && (
              <button
                type="button"
                className="filters-button"
                aria-haspopup="dialog"
                onClick={() => setDialogOpen(true)}
              >
                {t("catalog.filters")}
                {active.length > 0 && <span className="count-badge">{active.length}</span>}
              </button>
            )}
            <label className="sort-field">
              <span className="sort-label">{t("catalog.filter.sort")}</span>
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
          </div>

          <div className="results-bar">
            <p aria-live="polite" className="results-count">
              {t("catalog.results", { count: results.length, total: items.length })}
            </p>
            {active.length > 0 && (
              <ul className="active-chips" aria-label={t("catalog.activeFilters")}>
                {active.map((key) => {
                  const label = chipLabel(key);
                  return (
                    <li key={key}>
                      <button
                        type="button"
                        className="active-chip"
                        aria-label={t("catalog.removeFilter", { filter: label })}
                        onClick={() => replace(clearFilter(filters, key))}
                      >
                        {label} <span aria-hidden="true">✕</span>
                      </button>
                    </li>
                  );
                })}
                <li>{clearAll}</li>
              </ul>
            )}
          </div>

          {results.length === 0 ? (
            <div className="panel empty-state">
              <p>{t("catalog.empty")}</p>
              {active.length > 0 && clearAll}
            </div>
          ) : (
            <div className="table-scroll" tabIndex={0} aria-label={t("catalog.tableCaption")}>
              <WeaponResults items={results} from={params.toString()} />
            </div>
          )}
        </div>
      </div>

      <dialog
        ref={dialogRef}
        className="filter-dialog"
        aria-labelledby="filters-dialog-title"
        onClose={() => setDialogOpen(false)}
      >
        {!wide && dialogOpen && (
          <>
            <div className="filter-panel-head">
              <h3 id="filters-dialog-title">{t("catalog.filters")}</h3>
              {clearAll}
              <button type="button" className="icon-button" onClick={() => setDialogOpen(false)}>
                <span aria-hidden="true">✕</span>
                <span className="visually-hidden">{t("catalog.close")}</span>
              </button>
            </div>
            {panel}
            <div className="filter-dialog-foot">
              <button type="button" className="button-primary" onClick={() => setDialogOpen(false)}>
                {t("catalog.showResults", { count: results.length })}
              </button>
            </div>
          </>
        )}
      </dialog>
    </section>
  );
}
```

### 7. `src/pages/WeaponPage.tsx` — solo dos cambios

- Línea 7: `import { StatList, ValueList } from "./WeaponsPage";` → `import { StatList, ValuePills } from "../components/weapons/values";`
- Las dos apariciones de `<ValueList group=` → `<ValuePills group=` (líneas ~60 y ~64).

### 8. `src/catalog/filter.ts` — sustituir el fichero entero

Cambios respecto al actual: el bloque «Más filtros» se sustituye por los filtros activos; se añade `maxGrade` (interfaz, valor por defecto `S`, lectura de la URL); se añaden `gradeBetween`, `ScalingRange` y `scalingRange`; `clearFilter("stat")` también reinicia `maxGrade`, y `matchesScaling` usa el rango.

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
  /** Letra mínima de escalado en `stat` (la peor que se acepta). */
  minGrade: Grade;
  /** Letra máxima de escalado en `stat` (la mejor que se acepta). Con E–S se acepta cualquiera. */
  maxGrade: Grade;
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
  maxGrade: "S",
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
    maxGrade: oneOf(params.get("maxGrade"), GRADE_ORDER, d.maxGrade),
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

/** Filtros que se muestran como «chips» quitables encima de los resultados (en este orden). */
export const ACTIVE_FILTER_KEYS = [
  "category",
  "subtype",
  "stat",
  "damage",
  "status",
  "upgrade",
  "dlc",
  "infusable",
] as const;
export type ActiveFilterKey = (typeof ACTIVE_FILTER_KEYS)[number];

/** Filtros del panel que no tienen el valor por defecto (la búsqueda y el orden no cuentan). */
export function activeFilters(f: CatalogFilters): ActiveFilterKey[] {
  return ACTIVE_FILTER_KEYS.filter((k) => f[k] !== DEFAULT_FILTERS[k]);
}

/** Devuelve los filtros con `key` a su valor por defecto. Quitar el escalado quita también las letras y las afinidades. */
export function clearFilter(f: CatalogFilters, key: ActiveFilterKey): CatalogFilters {
  if (key === "stat") {
    const { minGrade, maxGrade, anyAffinity } = DEFAULT_FILTERS;
    return { ...f, stat: "", minGrade, maxGrade, anyAffinity };
  }
  return { ...f, [key]: DEFAULT_FILTERS[key] };
}

/** Quita todos los filtros del panel; conserva la búsqueda y el orden. */
export function clearAllFilters(f: CatalogFilters): CatalogFilters {
  return { ...DEFAULT_FILTERS, q: f.q, sort: f.sort };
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

/**
 * true si `grade` está entre las letras `a` y `b`, ambas incluidas.
 * El orden de `a` y `b` da igual: si el usuario elige mínima A y máxima C, se entiende «de C a A».
 */
export function gradeBetween(grade: Grade | undefined, a: Grade, b: Grade): boolean {
  if (!grade || grade === "-") return false;
  const [best, worst] = [a, b].sort((x, y) => GRADE_ORDER.indexOf(x) - GRADE_ORDER.indexOf(y)) as [
    Grade,
    Grade,
  ];
  return gradeAtLeast(grade, worst) && GRADE_ORDER.indexOf(grade) >= GRADE_ORDER.indexOf(best);
}

/** Cómo resumir el rango de escalado en un chip: «C o millor», «B» o «entre C i A». */
export type ScalingRange =
  | { kind: "atLeast"; grade: Grade }
  | { kind: "exact"; grade: Grade }
  | { kind: "range"; min: Grade; max: Grade };

export function scalingRange(f: CatalogFilters): ScalingRange {
  const [max, min] = [f.minGrade, f.maxGrade].sort(
    (x, y) => GRADE_ORDER.indexOf(x) - GRADE_ORDER.indexOf(y),
  ) as [Grade, Grade];
  if (min === max) return { kind: "exact", grade: min };
  if (max === "S") return { kind: "atLeast", grade: min };
  return { kind: "range", min, max };
}

/** Suma del daño base a +0 de todos los tipos. */
export function totalDamage(item: CatalogItem): number {
  return Object.values(item.baseDamage ?? {}).reduce((sum, v) => sum + v, 0);
}

/** Suma de los requisitos de atributos. */
export function totalRequirements(item: CatalogItem): number {
  return Object.values(item.requirements).reduce((sum, v) => sum + v, 0);
}

function matchesScaling(item: CatalogItem, f: CatalogFilters, stat: Stat): boolean {
  const inRange = (g: Grade | undefined) => gradeBetween(g, f.minGrade, f.maxGrade);
  if (inRange(item.scaling?.[stat])) return true;
  if (!f.anyAffinity) return false;
  return AFFINITIES.some((a) => inRange(item.scalingByAffinity?.[a]?.[stat]));
}

export function matchesFilters(item: CatalogItem, f: CatalogFilters, language: Language): boolean {
  if (f.q) {
    const needle = normalizeText(f.q);
    const haystack = normalizeText(`${localizeName(item.name, language)} ${item.name.en} ${item.id}`);
    if (!haystack.includes(needle)) return false;
  }
  if (f.category !== "all" && item.category !== f.category) return false;
  if (f.subtype && item.subtype !== f.subtype) return false;
  if (f.stat && !matchesScaling(item, f, f.stat)) return false;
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

### 9. Textos — `data/i18n/ca.json`, `es.json`, `en.json`

- **Borrar** estas claves, que ya no se usan, en los tres ficheros: `catalog.filter.scalingStat`, `catalog.filter.gradeOrBetter`, `catalog.col.type`, `catalog.col.upgrade`, `catalog.moreFilters`.
- **Añadir** al final estas claves nuevas (`catalog.filter.minGrade` ya existe con el valor correcto y no cambia):

| Clave | ca | es | en |
| --- | --- | --- | --- |
| `catalog.filters` | Filtres | Filtros | Filters |
| `catalog.searchPlaceholder` | Cerca per nom… | Buscar por nombre… | Search by name… |
| `catalog.activeFilters` | Filtres actius | Filtros activos | Active filters |
| `catalog.removeFilter` | Treure el filtre: {filter} | Quitar el filtro: {filter} | Remove filter: {filter} |
| `catalog.showResults` | Veure {count} resultats | Ver {count} resultados | Show {count} results |
| `catalog.close` | Tancar | Cerrar | Close |
| `catalog.tableCaption` | Resultats del catàleg | Resultados del catálogo | Catalog results |
| `catalog.col.statHint` | Requisit i lletra d'escalat a +0 | Requisito y letra de escalado a +0 | Requirement and scaling grade at +0 |
| `catalog.statNone` | {stat}: sense requisit ni escalat | {stat}: sin requisito ni escalado | {stat}: no requirement or scaling |
| `catalog.chip.scaling` | {stat} {grade} o millor | {stat} {grade} o mejor | {stat} {grade} or better |
| `catalog.chip.anyAffinity` | amb afinitats | con afinidades | with affinities |
| `catalog.chip.infusable` | Admet cendres de guerra | Admite cenizas de guerra | Accepts Ashes of War |
| `catalog.filter.maxGrade` | Lletra màxima | Letra máxima | Maximum grade |
| `catalog.filter.gradeHint` | S és la millor i E la pitjor. | S es la mejor y E la peor. | S is the best and E the worst. |
| `catalog.chip.scalingExact` | {stat} {grade} | {stat} {grade} | {stat} {grade} |
| `catalog.chip.scalingRange` | {stat} entre {min} i {max} | {stat} entre {min} y {max} | {stat} {min} to {max} |

### 10. Estilos — `src/styles.css`

Borrar todo desde la línea `/* --- Catálogo --- */` hasta el final del fichero y poner en su lugar:

```css
/* ---------- Utilidades ---------- */

/* Oculto a la vista pero leído por los lectores de pantalla. */
.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.faint {
  color: color-mix(in srgb, var(--muted) 60%, transparent);
}

input[type="search"] {
  font: inherit;
  color: var(--text);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 0.5rem 0.875rem;
  min-height: 2.75rem;
}

input[type="search"]:hover,
input[type="search"]:focus {
  border-color: var(--accent);
}

.link-button {
  min-height: 2.75rem;
  padding: 0 0.25rem;
  border: 0;
  background: none;
  color: var(--accent);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.link-button:hover {
  transform: none;
  color: var(--accent-strong);
}

.link-button:disabled {
  color: var(--muted);
  text-decoration: none;
  cursor: default;
  opacity: 0.6;
}

.icon-button {
  min-width: 2.75rem;
  padding: 0;
}

.badge {
  display: inline-block;
  padding: 0 0.45rem;
  font-size: 0.75rem;
  line-height: 1.6;
  border: 1px solid var(--border);
  border-radius: 999px;
  color: var(--muted);
  vertical-align: middle;
}

/* ---------- Armas: estructura ---------- */

/* La página de armas usa más ancho que el resto para que quepan la barra lateral y la tabla. */
.content:has(.catalog-page) {
  max-width: 82rem;
}

.layout:has(.catalog-page) .header > * {
  max-width: 80rem;
}

.catalog-header .page-lead {
  max-width: 60ch;
}

.catalog-layout {
  display: grid;
  gap: 1.5rem;
}

@media (min-width: 72rem) {
  .catalog-layout {
    grid-template-columns: 17rem minmax(0, 1fr);
    align-items: start;
  }
}

.catalog-main {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  min-width: 0;
}

/* ---------- Armas: filtros ---------- */

.filter-panel {
  position: sticky;
  /* Debajo de la cabecera fija. */
  top: 7.5rem;
  max-height: calc(100dvh - 8.5rem);
  overflow-y: auto;
  padding: 1rem;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  scrollbar-width: thin;
}

.filter-panel-head {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.filter-panel-head h3 {
  margin: 0;
  margin-right: auto;
  font-size: 1.1rem;
  color: var(--accent);
}

.filter-groups {
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  margin: 0;
  padding: 0;
  border: 0;
  min-width: 0;
}

.filter-label {
  padding: 0;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
}

/* Opciones que dependen de otra (letra mínima y afinidades bajo «Escalat»). */
.filter-subgroup {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  margin-top: -0.5rem;
  padding-left: 0.75rem;
  border-left: 2px solid var(--border);
}

.filter-hint {
  margin: 0;
  font-size: 0.8rem;
  color: var(--muted);
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.chip {
  position: relative;
}

/* El botón de radio queda invisible encima del chip: sigue funcionando con teclado y ratón. */
.chip input {
  position: absolute;
  inset: 0;
  opacity: 0;
  margin: 0;
  cursor: pointer;
}

.chip span {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 2.25rem;
  padding: 0.25rem 0.75rem;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--surface-2);
  color: var(--text);
  font-size: 0.875rem;
  transition:
    border-color 0.15s var(--ease),
    background-color 0.15s var(--ease);
}

.chip:hover span {
  border-color: var(--accent);
}

.chip input:checked + span {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--on-accent);
  font-weight: 600;
}

.chip input:focus-visible + span {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

/* Punto de color delante de los tipos de daño y alteraciones. */
.chip-dot span::before {
  content: "";
  width: 0.55rem;
  height: 0.55rem;
  border-radius: 50%;
  background: var(--pill);
}

/* Interruptor (checkbox con aspecto de botón deslizante). */
.switch {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  min-height: 2.75rem;
  cursor: pointer;
  font-size: 0.9rem;
}

.switch input {
  position: absolute;
  opacity: 0;
  width: 2.5rem;
  height: 1.4rem;
  margin: 0;
  cursor: pointer;
}

.switch span::before {
  content: "";
  flex: none;
  display: inline-block;
  vertical-align: middle;
  width: 2.5rem;
  height: 1.4rem;
  margin-right: 0.6rem;
  border-radius: 999px;
  border: 1px solid var(--border);
  background:
    radial-gradient(circle at 0.7rem 50%, var(--muted) 0.45rem, transparent 0.5rem), var(--surface-2);
  transition: background 0.2s var(--ease);
}

.switch input:checked + span::before {
  border-color: var(--accent);
  background:
    radial-gradient(circle at 1.8rem 50%, var(--on-accent) 0.45rem, transparent 0.5rem), var(--accent);
}

.switch input:focus-visible + span::before {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

/* Ventana de filtros en el móvil: ocupa la pantalla entera y entra desde abajo. */
.filter-dialog {
  width: 100%;
  max-width: 32rem;
  height: 100dvh;
  max-height: 100dvh;
  margin: 0 0 0 auto;
  padding: 1rem 1rem 0;
  border: 0;
  border-left: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  overflow-y: auto;
}

.filter-dialog[open] {
  display: flex;
  flex-direction: column;
  animation: slide-in 0.25s var(--ease);
}

.filter-dialog::backdrop {
  background: rgb(0 0 0 / 0.6);
}

.filter-dialog-foot {
  position: sticky;
  bottom: 0;
  margin-top: auto;
  padding: 1rem 0;
  background: linear-gradient(to top, var(--surface) 75%, transparent);
}

.filter-dialog-foot .button-primary {
  width: 100%;
}

@keyframes slide-in {
  from {
    transform: translateX(100%);
  }
}

/* ---------- Armas: barra de búsqueda y resultados ---------- */

.catalog-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
}

.search-input {
  flex: 1 1 16rem;
}

.filters-button {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.count-badge {
  display: inline-grid;
  place-items: center;
  min-width: 1.4rem;
  height: 1.4rem;
  padding: 0 0.35rem;
  border-radius: 999px;
  background: var(--accent);
  color: var(--on-accent);
  font-size: 0.8rem;
  font-weight: 700;
}

/* Letras de escalado: las seis en una fila, del mismo ancho. */
.chips:has(.chip-grade) {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
}

.chip-grade span {
  justify-content: center;
  width: 100%;
  padding: 0.25rem;
  border-radius: 0.5rem;
  font-weight: 600;
}

.sort-field {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--muted);
  font-size: 0.9rem;
}

.results-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
}

.results-count {
  margin: 0;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.active-chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.active-chip {
  min-height: 2rem;
  padding: 0.15rem 0.7rem;
  border-color: color-mix(in srgb, var(--accent) 55%, var(--border));
  border-radius: 999px;
  background: color-mix(in srgb, var(--accent) 14%, var(--surface));
  font-size: 0.85rem;
}

.empty-state {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
}

.empty-state p {
  margin: 0;
}

/* Si la tabla no cabe, se desplaza en horizontal y aparece una sombra en el borde que tiene más contenido. */
.table-scroll {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background:
    linear-gradient(to right, var(--surface), transparent) left / 2rem 100% no-repeat local,
    linear-gradient(to left, var(--surface), transparent) right / 2rem 100% no-repeat local,
    radial-gradient(farthest-side at 0 50%, rgb(0 0 0 / 0.45), transparent) left / 0.9rem 100% no-repeat
      scroll,
    radial-gradient(farthest-side at 100% 50%, rgb(0 0 0 / 0.45), transparent) right / 0.9rem 100% no-repeat
      scroll,
    var(--surface);
}

.weapon-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.95rem;
}

.weapon-table thead th {
  position: sticky;
  top: 0;
  padding: 0.6rem 0.75rem;
  background: var(--surface-2);
  color: var(--text);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  text-align: left;
  border-bottom: 1px solid var(--border);
}

.weapon-table abbr {
  text-decoration: none;
  cursor: help;
}

.weapon-table td,
.weapon-table tbody th {
  padding: 0.6rem 0.75rem;
  border-bottom: 1px solid var(--border);
  vertical-align: middle;
  text-align: left;
  font-weight: normal;
}

.weapon-table tbody tr:last-child > * {
  border-bottom: 0;
}

.weapon-table tbody tr:hover {
  background: color-mix(in srgb, var(--accent) 7%, transparent);
}

.cell-name a {
  font-weight: 600;
  text-decoration: none;
}

.cell-name a:hover {
  text-decoration: underline;
}

.cell-name .badge {
  margin-left: 0.4rem;
}

.cell-sub {
  display: block;
  font-size: 0.8rem;
  color: var(--muted);
}

.col-stat,
.cell-stat {
  width: 4.25rem;
  white-space: nowrap;
}

.cell-stat {
  font-variant-numeric: tabular-nums;
}

.req {
  display: inline-block;
  min-width: 1.4rem;
}

.grade {
  display: inline-grid;
  place-items: center;
  width: 1.3rem;
  height: 1.3rem;
  margin-left: 0.25rem;
  border-radius: 0.3rem;
  font-size: 0.75rem;
  font-weight: 700;
  border: 1px solid var(--border);
  color: var(--muted);
}

.grade-s,
.grade-a {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--on-accent);
}

.grade-b,
.grade-c {
  border-color: var(--accent);
  color: var(--accent);
}

.pills {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
}

.pill {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.05rem 0.5rem;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--pill) 55%, transparent);
  background: color-mix(in srgb, var(--pill) 16%, transparent);
  font-size: 0.8rem;
  white-space: nowrap;
}

.pill strong {
  font-variant-numeric: tabular-nums;
}

/* Colores por tipo de daño y alteración (solo de apoyo: el texto siempre dice el tipo). */
.pill-physical {
  --pill: #a8a08c;
}
.pill-magic {
  --pill: #5b8def;
}
.pill-fire {
  --pill: #e8743b;
}
.pill-lightning {
  --pill: #e3c93b;
}
.pill-holy {
  --pill: #f0e2a8;
}
.pill-bleed {
  --pill: #d1394a;
}
.pill-frost {
  --pill: #6fd0e8;
}
.pill-poison {
  --pill: #6fbf4a;
}
.pill-rot {
  --pill: #d9662b;
}
.pill-sleep {
  --pill: #9b7ce0;
}
.pill-madness {
  --pill: #f0a020;
}
.pill-death {
  --pill: #8a7aa0;
}

@media (prefers-color-scheme: light) {
  .pill-holy {
    --pill: #b8962e;
  }
  .pill-lightning {
    --pill: #b59a10;
  }
}

/* En el móvil: búsqueda arriba; debajo, «Filtres» y el orden lado a lado. */
@media (max-width: 47.99rem) {
  .search-input {
    flex-basis: 100%;
  }

  .filters-button,
  .sort-field {
    flex: 1 1 0;
  }

  .sort-field select {
    width: 100%;
  }

  .sort-label {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
}

/* En el móvil cada fila es una tarjeta: nombre arriba, los cinco atributos en fila y luego daño y alteración. */
@media (max-width: 47.99rem) {
  .table-scroll {
    border: 0;
    background: none;
  }

  .weapon-table thead {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  .weapon-table,
  .weapon-table tbody {
    display: block;
  }

  .weapon-table tbody tr {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 0.5rem 0.25rem;
    margin-bottom: 0.75rem;
    padding: 0.85rem;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
  }

  .weapon-table td,
  .weapon-table tbody th {
    padding: 0;
    border: 0;
  }

  .cell-name,
  .cell-damage,
  .cell-status {
    grid-column: 1 / -1;
  }

  .cell-status:has(.faint) {
    display: none;
  }

  .cell-stat {
    width: auto;
    text-align: center;
    padding: 0.35rem 0;
    border-radius: 0.4rem;
    background: var(--surface-2);
  }

  .weapon-table .cell-stat {
    text-align: center;
  }

  .cell-stat::before {
    content: attr(data-label);
    display: block;
    font-size: 0.7rem;
    letter-spacing: 0.06em;
    color: var(--muted);
  }
}

/* ---------- Ficha del arma ---------- */

.catalog-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.95rem;
}

.catalog-table th,
.catalog-table td {
  text-align: left;
  padding: 0.5rem 0.75rem;
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}

.catalog-table thead th {
  font-size: 0.75rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  font-weight: 600;
}

.catalog-facts {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: 0.5rem 1rem;
  margin: 0;
}

.catalog-facts dt {
  color: var(--muted);
}

.catalog-facts dd {
  margin: 0;
}
```

El resto del fichero (tema, cabecera, portada, botones…) no cambia. Las variables usadas (`--surface-2`, `--accent-strong`, `--on-accent`, `--radius`, `--ease`…) ya existen en `:root`.

### 11. Documentación

- `DOCUMENTATION.md`, árbol de `src/`: añadir `hooks/  # Hooks de React reutilizables (useMediaQuery)`, y en `components/` indicar `ChoiceChips` y `weapons/` (filtros, tabla y piezas de la página de armas).
- `docs/como-funciona.md`: si el flujo del catálogo menciona `countAdvancedFilters`, «Més filtres» o líneas de `WeaponsPage.tsx`, actualizarlo con la traza nueva (ver «Explicación esperada»).

## Tests

`tests/catalog-filter.test.ts` — sustituir el fichero entero. Respecto al actual: fuera `countAdvancedFilters`; tests nuevos de `activeFilters`, `clearFilter`, `clearAllFilters`, `gradeBetween`, `scalingRange` y del filtro de letra máxima.

```ts
import { describe, expect, it } from "vitest";
import {
  DEFAULT_FILTERS,
  applyFilters,
  activeFilters,
  clearAllFilters,
  clearFilter,
  filtersToParams,
  gradeAtLeast,
  gradeBetween,
  normalizeText,
  parseFilters,
  scalingRange,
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

  it("gradeBetween acepta el rango en cualquier orden, con los extremos incluidos", () => {
    expect(gradeBetween("C", "C", "A")).toBe(true);
    expect(gradeBetween("A", "C", "A")).toBe(true);
    expect(gradeBetween("B", "A", "C")).toBe(true);
    expect(gradeBetween("S", "C", "A")).toBe(false);
    expect(gradeBetween("D", "C", "A")).toBe(false);
    expect(gradeBetween(undefined, "E", "S")).toBe(false);
  });

  it("scalingRange resume el rango para el chip", () => {
    expect(scalingRange({ ...DEFAULT_FILTERS, minGrade: "C" })).toEqual({ kind: "atLeast", grade: "C" });
    expect(scalingRange({ ...DEFAULT_FILTERS, minGrade: "B", maxGrade: "B" })).toEqual({
      kind: "exact",
      grade: "B",
    });
    expect(scalingRange({ ...DEFAULT_FILTERS, minGrade: "C", maxGrade: "A" })).toEqual({
      kind: "range",
      min: "C",
      max: "A",
    });
    expect(scalingRange({ ...DEFAULT_FILTERS, minGrade: "A", maxGrade: "C" })).toEqual({
      kind: "range",
      min: "C",
      max: "A",
    });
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

  it("filtra por escalado máximo (INT entre D y C deja fuera la S del bastón)", () => {
    expect(ids({ stat: "int", minGrade: "D", maxGrade: "C" })).toEqual(["moonveil"]);
    expect(ids({ stat: "int", minGrade: "S", maxGrade: "S" })).toEqual(["meteorite-staff"]);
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
    const f = parseFilters(new URLSearchParams("category=potato&stat=luck&sort=x&subtype=<b>&maxGrade=Z"));
    expect(f).toEqual(DEFAULT_FILTERS);
  });
});

describe("filtros activos", () => {
  it("lista los filtros del panel que no son por defecto, sin búsqueda ni orden", () => {
    expect(activeFilters(DEFAULT_FILTERS)).toEqual([]);
    expect(activeFilters({ ...DEFAULT_FILTERS, q: "moon", sort: "damage" })).toEqual([]);
    expect(
      activeFilters({ ...DEFAULT_FILTERS, infusable: true, category: "weapon", stat: "int", minGrade: "B" }),
    ).toEqual(["category", "stat", "infusable"]);
  });

  it("quitar el escalado quita también las letras y las afinidades", () => {
    const f: CatalogFilters = {
      ...DEFAULT_FILTERS,
      stat: "int",
      minGrade: "B",
      maxGrade: "A",
      anyAffinity: true,
      damage: "magic",
    };
    expect(clearFilter(f, "stat")).toEqual({ ...DEFAULT_FILTERS, damage: "magic" });
    expect(clearFilter(f, "damage")).toEqual({ ...f, damage: "" });
  });

  it("quitar todos conserva la búsqueda y el orden", () => {
    const f: CatalogFilters = { ...DEFAULT_FILTERS, q: "moon", sort: "damage", dlc: "sote", stat: "dex" };
    expect(clearAllFilters(f)).toEqual({ ...DEFAULT_FILTERS, q: "moon", sort: "damage" });
  });
});
```

No se añaden tests de componentes: el proyecto no tiene testing-library y la lógica testeable está en `filter.ts`. La comprobación visual va en los criterios de aceptación.

## Criterios de aceptación

- [ ] `npm run check` (81 tests) y `npm run build` en verde.
- [ ] **Escritorio, a 1440 px:**
  - [ ] barra lateral a la izquierda, que se queda fija al bajar;
  - [ ] la tabla cabe entera, sin desplazamiento horizontal;
  - [ ] `/#/weapons?category=catalyst&stat=int&minGrade=B&upgrade=somber` da 5 resultados y los chips «Catalitzadors ✕», «INT B o millor ✕» y «Pedres de forja ombrívoles ✕»;
  - [ ] al pulsar una ✕ se quita ese filtro y la URL cambia;
  - [ ] `/#/weapons?category=catalyst&stat=int&minGrade=C&maxGrade=A` da 13 resultados y el chip «INT entre C i A ✕»; ninguno tiene INT S (el Bastón de meteorito no sale);
  - [ ] las seis letras de «Lletra mínima» y de «Lletra màxima» caben en una sola fila.
- [ ] **A 1024 px:** no hay barra lateral; aparece el botón «Filtres» con el número de filtros activos y la tabla ocupa todo el ancho.
- [ ] **Móvil, a 390 px:**
  - [ ] cada arma es una tarjeta con los cinco atributos en fila;
  - [ ] «Filtres» y el orden están en la misma fila;
  - [ ] la ventana de filtros se abre desde la derecha, «Veure N resultats» la cierra, y Escape también.
- [ ] **Teclado:** con Tab se llega a cada grupo de chips, con las flechas se cambia de opción y el foco se ve.
- [ ] Tema claro (cambiar el tema del sistema): todo se lee bien.
- [ ] La ficha de un arma sigue funcionando, con las etiquetas de color en daño y alteración.
- [ ] `grep -rn "countAdvancedFilters\|moreFilters\|gradeOrBetter\|scalingStat\|col.type\|col.upgrade" src data tests` no encuentra nada.

## Explicación esperada

- Por qué chips en lugar de desplegables, y por qué por dentro son botones de radio (accesibilidad sin escribir código de teclado).
- Cómo funciona el rango de escalado: `gradeBetween` y por qué da igual el orden de mínima y máxima.
- Qué hace `useMediaQuery` con `useSyncExternalStore`, y por qué se pinta la barra lateral **o** la ventana, nunca las dos.
- Cómo funciona `<dialog>` con `showModal()` y el efecto que lo abre y cierra según el estado `dialogOpen`.
- El truco CSS de la tabla que se convierte en tarjetas en el móvil (`display: grid` en cada `tr`, y `data-label` + `::before` para el nombre del atributo).
- La sombra de desplazamiento horizontal (`background-attachment: local` frente a `scroll`).
- Traza con `fichero:línea`: clic en el chip «INT» → `ChoiceChips` `onChange` → `set("stat", "int")` en `WeaponsPage.tsx` → `replace` → `filtersToParams` → la URL cambia → `parseFilters` → `applyFilters` → `WeaponResults` vuelve a pintar → `activeFilters` + `scalingRange` muestran el chip «INT E o millor ✕» → clic en «A» de «Lletra màxima» → el chip pasa a «INT entre E i A ✕» → clic en la ✕ → `clearFilter(filters, "stat")` → la URL vuelve a estar sin filtros.

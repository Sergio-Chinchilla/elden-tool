# TAREA-008 · Tarjetas de objetos y ficha de hechizo

Estado: hecha (2026-12-05), adaptada al código real: ItemCard, tarjetas en WeaponPage y SpellPage; spells.ts, ruta y SpellsPage ya existían con otra API.
Depende de: **TAREA-007** (necesita los hechizos en los datos). La TAREA-003 (imágenes) es opcional: si ya está hecha, ver el paso 9.

## Objetivo

1. Un componente **`ItemCard`**, reutilizable en cualquier lista de objetos. Es una tarjeta con la **foto** del objeto, el **nombre** y una línea pequeña (coste de PF, tipo…), y toda ella es un **enlace** a la ficha del objeto. **Sin foto** se pinta un **círculo por defecto**: el mismo aro de luz dorado de la portada, en pequeño. Las tarjetas se colocan en una rejilla que se adapta al ancho (2 columnas en el móvil, 4–5 en escritorio).
2. En la ficha de un catalizador, la sección **«Encanteris que potencia»**: por cada familia (por ejemplo «Encanteris de cristall (3)»), las tarjetas de sus hechizos. Cada tarjeta lleva a la ficha del hechizo.
3. Una **ficha de hechizo** nueva, `/#/spells/<id>`, con:
   - nombre, nombre en inglés, tipo y contenido;
   - requisitos, coste de PF, huecos de memoria y familia;
   - la sección **«Catalitzadors que el potencien»**, también con tarjetas, que llevan a la ficha de cada catalizador;
   - «← Tornar», que vuelve a la página anterior (o a «Armes» si el enlace se abrió directamente).

Diseño de referencia (pantallas «Ficha · catalitzador» y «Ficha · encanteri» y estados de la tarjeta): https://claude.ai/artifact/DUyhFPdfg9GhPVwfTA19d7

Ya está probada en una copia exacta del repositorio con las TAREAS 006 y 007 aplicadas:
- pasan los 92 tests y el build;
- el Bastón de cristal muestra 3 tarjetas, al pulsar «Cristal devastador» se abre su ficha con 2 catalizadores, y «Tornar» vuelve al bastón;
- el Sello de la Orden Dorada muestra 9 tarjetas;
- se ve bien en el móvil y no hay errores en la consola.

## Contexto

- `useGameData().items` ya contiene armas, escudos, catalizadores **y hechizos** (TAREA-007).
  - `item.boosts` son las familias que potencia un catalizador.
  - `item.spellFamilies` son las familias de un hechizo.
  - Comparten los mismos 21 valores (`BOOSTED_SPELLS`).
- La lógica de buscar hechizos y catalizadores va en un módulo puro (`src/catalog/spells.ts`) para poder testearla, como `filter.ts`.
- La ficha (`WeaponPage.tsx`) usa la clase `.stack`, que deja cada hijo a su ancho mínimo. Por eso la sección de tarjetas lleva `align-self: stretch` y `align-items: stretch`: sin eso, la rejilla se queda en una columna. Este error salió en el ensayo y ya está corregido en el CSS de esta tarea.
- **Fotos:** el modelo aún no tiene imágenes, porque eso lo añade la TAREA-003. `ItemCard` ya acepta `imageSrc` y, si no hay foto o falla la carga, pinta el círculo.
- Recordatorio (error TS6142): lo que importen los tests no puede importar desde `../i18n` (index.tsx); `spells.ts` importa desde `../i18n/translate`.

## Fuera de alcance

- Una página con la lista de todos los hechizos (más adelante, con filtros como «Armes»).
- Usar las tarjetas en otras páginas: bosses, builds… lo harán sus tareas con este mismo componente.
- Descripciones de los hechizos.

## Pasos

### 1. `src/catalog/spells.ts` (nuevo)

```ts
/**
 * Relación entre hechizos y catalizadores. Funciones puras (sin React) para poder testearlas.
 */
import type { BoostedSpells, CatalogItem, Language } from "../model";
import { localizeName } from "../i18n/translate";

/** true para hechizos y encantamientos. */
export function isSpell(item: CatalogItem): boolean {
  return item.category === "sorcery" || item.category === "incantation";
}

const byName = (language: Language) => (a: CatalogItem, b: CatalogItem) =>
  localizeName(a.name, language).localeCompare(localizeName(b.name, language), language);

/** Hechizos de una familia, ordenados por nombre en el idioma actual. */
export function spellsInFamily(
  items: CatalogItem[],
  family: BoostedSpells,
  language: Language,
): CatalogItem[] {
  return items.filter((i) => isSpell(i) && i.spellFamilies?.includes(family)).sort(byName(language));
}

/** Catalizadores (y armas) que potencian alguna de las familias, ordenados por nombre. */
export function boostersOf(
  items: CatalogItem[],
  families: readonly BoostedSpells[],
  language: Language,
): CatalogItem[] {
  return items
    .filter((i) => !isSpell(i) && i.boosts?.some((b) => families.includes(b)))
    .sort(byName(language));
}
```

### 2. `src/components/ItemCard.tsx` (nuevo)

```tsx
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";

interface Props {
  /** Ruta de la ficha del objeto ("/spells/comet"). */
  to: string;
  name: string;
  /** Línea pequeña bajo el nombre (tipo, coste de PF…). */
  meta?: ReactNode;
  /** Foto del objeto. Si no hay, o no carga, se pinta el círculo por defecto. */
  imageSrc?: string;
}

/**
 * Tarjeta de un objeto: foto (o círculo por defecto), nombre y enlace a su ficha.
 * Toda la tarjeta es un enlace, así que se puede pulsar en cualquier parte.
 */
export function ItemCard({ to, name, meta, imageSrc }: Props) {
  const [failed, setFailed] = useState(false);
  const showImage = imageSrc && !failed;
  return (
    <li>
      <Link to={to} className="item-card">
        <span className="item-card-media">
          {showImage ? (
            <img src={imageSrc} alt="" loading="lazy" onError={() => setFailed(true)} />
          ) : (
            <span className="item-card-placeholder" aria-hidden="true" />
          )}
        </span>
        <span className="item-card-name">{name}</span>
        {meta && <span className="item-card-meta">{meta}</span>}
      </Link>
    </li>
  );
}

/** Rejilla de tarjetas: se adapta al ancho (de 1 columna en el móvil a 4–5 en escritorio). */
export function ItemCardList({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <ul className="item-cards" aria-label={label}>
      {children}
    </ul>
  );
}
```

### 3. `src/pages/SpellPage.tsx` (nuevo)

```tsx
import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
import { labelKey } from "../catalog/labels";
import { boostersOf, isSpell } from "../catalog/spells";
import { ItemCard, ItemCardList } from "../components/ItemCard";
import { StatList } from "../components/weapons/values";
import { useI18n } from "../i18n";
import { useGameData } from "../state/GameDataContext";

/** Ficha de un hechizo o encantamiento: requisitos, coste y qué catalizadores lo potencian. */
export function SpellPage() {
  const { t, n, language } = useI18n();
  const { items } = useGameData();
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  // Si se llegó desde otra página de la web, «Tornar» vuelve allí; si se abrió el enlace directamente, a Armes.
  const back = (
    <Link
      to="/weapons"
      onClick={(event) => {
        if (location.key !== "default") {
          event.preventDefault();
          void navigate(-1);
        }
      }}
    >
      ← {t("common.back")}
    </Link>
  );

  const spell = items.find((i) => i.id === id && isSpell(i));
  if (!spell) {
    return (
      <section className="stack">
        <p>{t("catalog.notFound")}</p>
        {back}
      </section>
    );
  }

  const name = n(spell.name);
  const families = spell.spellFamilies ?? [];
  const boosters = boostersOf(items, families, language);

  return (
    <article className="stack catalog-item">
      {back}
      <header>
        <h2 className="page-title">{name}</h2>
        {name !== spell.name.en && (
          <p className="muted">{t("catalog.detail.englishName", { name: spell.name.en })}</p>
        )}
        <p className="row">
          <span className="badge">{t(labelKey("category", spell.category))}</span>
          <span className="badge">{t(labelKey("dlc", spell.dlc))}</span>
        </p>
      </header>

      <dl className="catalog-facts">
        <dt>{t("catalog.col.requirements")}</dt>
        <dd>
          <StatList values={spell.requirements} />
        </dd>
        <dt>{t("spell.fpCost")}</dt>
        <dd>{spell.fpCost ?? "—"}</dd>
        <dt>{t("spell.slots")}</dt>
        <dd>{spell.slots ?? "—"}</dd>
        {families.length > 0 && (
          <>
            <dt>{t("spell.families")}</dt>
            <dd>{families.map((f) => t(labelKey("family", f))).join(" · ")}</dd>
          </>
        )}
      </dl>

      <section className="stack boosted-spells" aria-labelledby="boosters-title">
        <h3 id="boosters-title">{t("spell.boostedBy")}</h3>
        {boosters.length === 0 ? (
          <p className="muted">{t("spell.noBoosters")}</p>
        ) : (
          <ItemCardList label={t("spell.boostedBy")}>
            {boosters.map((item) => (
              <ItemCard
                key={item.id}
                to={`/weapons/${item.id}`}
                name={n(item.name)}
                meta={item.subtype ? t(labelKey("subtype", item.subtype)) : undefined}
              />
            ))}
          </ItemCardList>
        )}
      </section>
    </article>
  );
}
```

### 4. `src/pages/WeaponPage.tsx` — sustituir el fichero entero

Cambios respecto al actual:
- solo abre armas, catalizadores y escudos (`isArmament`; un id de hechizo da «no existe»);
- se añade `language` a `useI18n()`;
- se añade la sección «Encanteris que potencia» entre la lista de datos y la tabla de afinidades.

La fila «Efectes» con la frase del juego se mantiene.

```tsx
import { Link, useLocation, useParams } from "react-router-dom";
import { WEAPON_STATS, isArmament } from "../catalog/filter";
import { labelKey } from "../catalog/labels";
import { spellsInFamily } from "../catalog/spells";
import { ItemCard, ItemCardList } from "../components/ItemCard";
import { useI18n } from "../i18n";
import { AFFINITIES } from "../model";
import { useGameData } from "../state/GameDataContext";
import { StatList, ValuePills } from "../components/weapons/values";

export function WeaponPage() {
  const { t, n, l, language } = useI18n();
  const { items, tags } = useGameData();
  const { id } = useParams();
  const location = useLocation();
  // Volver a la lista con los mismos filtros con los que se llegó.
  const from = (location.state as { from?: string } | null)?.from;
  const backTo = from ? `/weapons?${from}` : "/weapons";

  const item = items.find((i) => i.id === id && isArmament(i));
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
        <h2 className="page-title">{name}</h2>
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
          <ValuePills group="damage" values={item.baseDamage ?? {}} />
        </dd>
        <dt>{t("catalog.detail.statusBuildup")}</dt>
        <dd>
          <ValuePills group="status" values={item.statusBuildup ?? {}} />
        </dd>
        {item.boosts && (
          <>
            <dt>{t("catalog.detail.boosts")}</dt>
            <dd>{item.boosts.map((b) => t(labelKey("boost", b))).join(" · ")}</dd>
          </>
        )}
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

      {item.boosts && (
        <section className="stack boosted-spells" aria-labelledby="boosted-title">
          <h3 id="boosted-title">{t("catalog.detail.boostedSpells")}</h3>
          {item.boosts.map((family) => {
            const spells = spellsInFamily(items, family, language);
            const title = t(labelKey("family", family));
            return (
              <div key={family} className="boosted-family">
                <h4>
                  {title} <span className="muted">({spells.length})</span>
                </h4>
                <ItemCardList label={title}>
                  {spells.map((spell) => (
                    <ItemCard
                      key={spell.id}
                      to={`/spells/${spell.id}`}
                      name={n(spell.name)}
                      meta={t("catalog.card.fp", { fp: spell.fpCost ?? 0 })}
                    />
                  ))}
                </ItemCardList>
              </div>
            );
          })}
        </section>
      )}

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

### 5. `src/App.tsx` — ruta de la ficha de hechizo

- Importar `SpellPage` desde `./pages/SpellPage` (después del import de `SettingsPage`).
- Justo después de `<Route path="weapons/:id" element={<WeaponPage />} />`, añadir:
  ```tsx
  <Route path="spells/:id" element={<SpellPage />} />
  ```

### 6. `src/catalog/labels.ts`

En `LabelGroup`, añadir `"family"` después de `"boost"`.

### 7. Textos — `data/i18n/ca.json`, `es.json`, `en.json`

Añadir al final de los tres ficheros. Los nombres de familia en español son los de las frases del juego, «Potencia los hechizos con cristales…», sin el verbo. Los del catalán son provisionales, como los demás textos del juego.

| Clave | ca | es | en |
| --- | --- | --- | --- |
| `common.back` | Tornar | Volver | Back |
| `catalog.detail.boostedSpells` | Encanteris que potencia | Hechizos que potencia | Spells it boosts |
| `catalog.card.fp` | {fp} PF | {fp} PF | {fp} FP |
| `catalog.category.sorcery` | Encanteri | Hechizo | Sorcery |
| `catalog.category.incantation` | Encantament | Encantamiento | Incantation |
| `spell.fpCost` | Cost de PF | Coste de PF | FP cost |
| `spell.slots` | Espais de memòria | Huecos de memoria | Memory slots |
| `spell.families` | Família | Familia | Family |
| `spell.boostedBy` | Catalitzadors que el potencien | Catalizadores que lo potencian | Catalysts that boost it |
| `spell.noBoosters` | Cap catalitzador no potencia aquest encanteri. | Ningún catalizador potencia este hechizo. | No catalyst boosts this spell. |
| `catalog.family.full-moon-sorcery` | Bruixeria de la lluna plena | Hechicería de la luna llena | Full Moon sorceries |
| `catalog.family.carian-sword-sorcery` | Encanteris d'espasa refulgent cariana | Hechizos de espada refulgente cariana | Carian sword sorceries |
| `catalog.family.glintblade-sorcery` | Encanteris de fulles refulgents | Hechizos de hojas refulgentes | Glintblade sorceries |
| `catalog.family.stonedigger-sorcery` | Encanteris tel·lúrics | Hechizos telúricos | Stonedigger sorceries |
| `catalog.family.crystalian-sorcery` | Encanteris de cristall | Hechizos con cristales | Crystalian sorceries |
| `catalog.family.lava-sorcery` | Encanteris magmàtics | Hechizos magmáticos | Lava sorceries |
| `catalog.family.thorn-sorcery` | Encanteris d'espines | Hechizos con espinas | Thorn sorceries |
| `catalog.family.death-sorcery` | Encanteris de mort | Hechizos de muerte | Death sorceries |
| `catalog.family.gravity-sorcery` | Encanteris de gravetat | Hechizos de tipo Gravitas | Gravity sorceries |
| `catalog.family.invisibility-sorcery` | Encanteris d'invisibilitat | Hechizos de invisibilidad | Invisibility sorceries |
| `catalog.family.finger-sorcery` | Encanteris de dit | Hechizos de dedo | Finger sorceries |
| `catalog.family.godslayer-incantations` | Encanteris d'exterminador de déus | Hechizos de exterminador de dioses | Godslayer incantations |
| `catalog.family.giants-flame-incantations` | Encanteris de la flama dels gegants | Hechizos de la llama de los gigantes | Giants' Flame incantations |
| `catalog.family.dragon-cult-incantations` | Encanteris del culte dracònic | Encantamientos de culto dracónico | Dragon Cult incantations |
| `catalog.family.bestial-incantations` | Encanteris bestials | Hechizos bestiales | Bestial incantations |
| `catalog.family.fundamentalist-incantations` | Encanteris fonamentalistes | Hechizos de fundamentalista | Fundamentalist incantations |
| `catalog.family.dragon-communion-incantations` | Encanteris de la Comunió Dragontina | Hechizos de la Comunión Dragontina | Dragon Communion incantations |
| `catalog.family.frenzied-flame-incantations` | Encanteris de la flama frenètica | Hechizos de la llama frenética | Frenzied Flame incantations |
| `catalog.family.messmer-flame-incantations` | Encanteris de la flama de Messmer | Encantamientos de la llama de Messmer | Messmer's flame incantations |
| `catalog.family.miquella-incantations` | Encanteris de Miquella | Encantamientos de Miquella | Miquella's incantations |
| `catalog.family.spiral-incantations` | Encanteris espirals | Encantamientos espirales | Spiral incantations |

### 8. Estilos — `src/styles.css`

Añadir al final:

```css
/* ---------- Tarjetas de objetos ---------- */

.item-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 10.5rem), 1fr));
  gap: 0.75rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.item-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  height: 100%;
  padding: 1rem 0.75rem;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: linear-gradient(160deg, var(--surface-2), var(--surface));
  color: var(--text);
  text-align: center;
  text-decoration: none;
  transition:
    transform 0.2s var(--ease),
    border-color 0.2s var(--ease),
    box-shadow 0.2s var(--ease);
}

.item-card:hover {
  transform: translateY(-2px);
  border-color: var(--accent);
  box-shadow: 0 8px 24px var(--glow);
}

.item-card-media {
  display: grid;
  place-items: center;
  width: 4.5rem;
  height: 4.5rem;
}

.item-card-media img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

/* Sin foto: el mismo aro de luz de la portada, en pequeño. */
.item-card-placeholder {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  border: 1px solid color-mix(in srgb, var(--accent) 50%, transparent);
  background: radial-gradient(circle, var(--glow), transparent 70%);
  box-shadow:
    0 0 14px var(--glow),
    inset 0 0 14px var(--glow);
}

.item-card-placeholder::before {
  content: "";
  position: absolute;
  inset: 18%;
  border-radius: 50%;
  border: 1px solid color-mix(in srgb, var(--accent) 28%, transparent);
}

.item-card-name {
  font-weight: 600;
  line-height: 1.3;
  color: var(--accent);
}

.item-card-meta {
  font-size: 0.8rem;
  color: var(--muted);
}

/* La ficha usa .stack (elementos a su ancho mínimo): las secciones de tarjetas ocupan todo el ancho. */
.boosted-spells {
  align-self: stretch;
  align-items: stretch;
}

.boosted-spells h3 {
  margin: 0.5rem 0 0;
}

.boosted-family h4 {
  margin: 0 0 0.6rem;
  font-size: 1rem;
}
```

### 9. Solo si la TAREA-003 (imágenes) ya está hecha

En `WeaponPage.tsx` y `SpellPage.tsx`, pasar la foto a cada tarjeta:
- añadir `imageSrc={gameImageSrc(spell.image)}` (o `item.image`), con `import { gameImageSrc } from "../media";`;
- comprobar que un objeto sin imagen sigue mostrando el círculo.

Si la 003 no está hecha, saltar este paso: cuando se haga, esa tarea debe añadirlo.

## Tests

- `tests/catalog-spells.test.ts` (nuevo):

```ts
import { describe, expect, it } from "vitest";
import { boostersOf, isSpell, spellsInFamily } from "../src/catalog/spells";
import type { CatalogItem } from "../src/model";

const base = { dlc: "base" as const, requirements: {}, tags: [] };
const crystalStaff: CatalogItem = {
  ...base,
  id: "crystal-staff",
  category: "catalyst",
  name: { en: "Crystal Staff", es: "Bastón de cristal" },
  boosts: ["crystalian-sorcery"],
};
const longsword: CatalogItem = { ...base, id: "longsword", category: "weapon", name: { en: "Longsword" } };
const torrent: CatalogItem = {
  ...base,
  id: "crystal-torrent",
  category: "sorcery",
  name: { en: "Crystal Torrent", es: "Torrente de cristal" },
  spellFamilies: ["crystalian-sorcery"],
};
const release: CatalogItem = {
  ...base,
  id: "crystal-release",
  category: "sorcery",
  name: { en: "Crystal Release", es: "Liberación de cristal" },
  spellFamilies: ["crystalian-sorcery"],
};
const comet: CatalogItem = { ...base, id: "comet", category: "sorcery", name: { en: "Comet", es: "Cometa" } };
const items = [crystalStaff, longsword, torrent, release, comet];

describe("hechizos y catalizadores", () => {
  it("isSpell distingue hechizos y encantamientos del resto", () => {
    expect(items.filter(isSpell).map((i) => i.id)).toEqual(["crystal-torrent", "crystal-release", "comet"]);
  });

  it("spellsInFamily devuelve los hechizos de la familia ordenados por nombre en el idioma", () => {
    expect(spellsInFamily(items, "crystalian-sorcery", "es").map((i) => i.id)).toEqual([
      "crystal-release",
      "crystal-torrent",
    ]);
    expect(spellsInFamily(items, "gravity-sorcery", "es")).toEqual([]);
  });

  it("boostersOf devuelve los catalizadores que potencian alguna de las familias", () => {
    expect(boostersOf(items, ["crystalian-sorcery"], "es").map((i) => i.id)).toEqual(["crystal-staff"]);
    expect(boostersOf(items, [], "es")).toEqual([]);
  });
});
```

- `tests/catalog-labels.test.ts`: en la lista `groups`, añadir `["family", BOOSTED_SPELLS],` después de la fila de `"boost"`, y cambiar la fila de `"category"` por `["category", [...CATEGORY_FILTERS, "sorcery", "incantation"]],`.

## Criterios de aceptación

- [ ] `/#/weapons/crystal-staff` muestra «Encanteris que potencia» › «Encanteris de cristall (3)» con 3 tarjetas, cada una con el círculo, el nombre y el coste: Cristal devastador 21 PF, Liberación de cristal 34 PF y Torrente de cristal 20 PF.
- [ ] Al pulsar una tarjeta se abre `/#/spells/<id>` con requisitos, PF, huecos y familia, y la sección «Catalitzadors que el potencien» con el Bastón de cristal y el Bastón de cristal pútrido.
- [ ] «← Tornar» en la ficha del hechizo vuelve al catalizador. Si se abre `/#/spells/comet` directamente, vuelve a «Armes».
- [ ] `/#/spells/longsword` y `/#/weapons/comet` muestran «Aquest objecte no existeix.».
- [ ] Toda la tarjeta es pulsable, se ilumina al pasar el ratón y se llega a ella con Tab.
- [ ] En el móvil (390 px), las tarjetas salen en 2 columnas.
- [ ] Un catalizador que no potencia nada no muestra la sección.
- [ ] `npm run check` (92 tests) y `npm run build` en verde.

## Explicación esperada

- Por qué `ItemCard` es un componente aparte y qué props recibe; cómo se usará en otras páginas.
- Cómo funciona el círculo por defecto (solo CSS: borde, `::before` y gradientes) y el cambio a círculo si la foto falla (`onError` + `useState`).
- La rejilla `auto-fill` + `minmax`, y por qué hizo falta `align-items: stretch`.
- Traza con `fichero:línea`: abrir `/#/weapons/crystal-staff` → `WeaponPage` → `item.boosts` → `spellsInFamily` → `ItemCard` por hechizo → clic → ruta `spells/:id` en `App.tsx` → `SpellPage` → `boostersOf` → tarjetas de catalizadores → «Tornar» con `navigate(-1)`.

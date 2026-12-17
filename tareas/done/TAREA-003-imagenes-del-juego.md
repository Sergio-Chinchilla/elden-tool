# TAREA-003 · Imágenes del juego con aviso y mecanismo de retirada

Estado: hecha (2026-12-17)
Depende de: TAREA-001 y TAREA-002 (tocan el mismo pie, `catalog.ts` y `build-data.ts`; hacerla después de las dos)

## Objetivo

Los registros de datos (zonas, bosses, eventos, objetos clave, coleccionables, pasos de misión, NPC y extras de objetos) pueden llevar **una imagen del juego opcional**. Esas imágenes:

1. Viven todas en una única carpeta, `public/media/game/`, separada del resto del proyecto.
2. Tienen su propio aviso legal (`LICENSE-IMAGES.md`): no son MIT ni CC BY-SA, son propiedad de FromSoftware / Bandai Namco.
3. Se pueden retirar fácilmente:
   - **una imagen**: borrar el fichero → la validación de datos falla y señala qué registros la usan, hasta que se quite su campo `image`;
   - **todas a la vez**: poner `GAME_IMAGES_ENABLED = false` en `src/media.ts` (la web deja de mostrarlas sin tocar los datos) y borrar la carpeta.
4. El pie de la web muestra un aviso con un enlace para **pedir la retirada** mediante un formulario de incidencia (issue) de GitHub.

Todavía no hay páginas que muestren imágenes (fase 0): esta tarea solo deja el modelo, la validación, el componente, el editor y los avisos listos.

## Contexto

- Los esquemas de datos están en `src/model/` (Zod). `nodeBase` en `src/model/progress.ts` reúne los campos comunes de todos los nodos de progresión; `NpcSchema` está en `src/model/npc.ts`; `ItemExtraSchema` en `src/model/catalog.ts`.
- `src/model/integrity.ts` (`checkIntegrity`) es **puro**: no lee ficheros. Por eso la comprobación de que el fichero de imagen existe va en `scripts/validate-data.ts`, que sí puede leer el disco.
- La web se publica en `/elden-tool/` (`base` de `vite.config.ts`). Todo lo que hay en `public/` se sirve tal cual: `public/media/game/margit.webp` → `/elden-tool/media/game/margit.webp`, igual en `npm run dev` y en producción.
- El editor visual (Sveltia CMS) se genera con `npm run cms:config` desde `scripts/build-cms-config.ts`. Ya tiene `media_folder: "public/media"` y `public_folder: "/elden-tool/media"` (líneas ~373–374). El valor que el editor guarda para una imagen es su **ruta pública**, por eso el esquema guarda `/elden-tool/media/game/<fichero>`.
- Los esquemas JSON de `data/schemas/` se regeneran con `npm run data:schemas` (la CI comprueba que estén al día).
- Textos visibles: siempre en `data/i18n/ca.json`, `es.json` y `en.json` (mismas claves en los tres).

## Fuera de alcance

- No añadir ninguna imagen real ni crear páginas que las muestren.
- No tocar los datos de `data/curated/*.yaml` (ningún registro tiene todavía `image`).
- No reescribir el historial de git (eso lo decide el usuario si llega una petición formal; ver `LICENSE-IMAGES.md`).
- No añadir dependencias.

## Pasos

### 1. `src/model/common.ts` — esquema de imagen

Añadir al final del fichero:

```ts
/**
 * Imagen del juego (propiedad de FromSoftware / Bandai Namco, ver LICENSE-IMAGES.md).
 * Todas viven en public/media/game/ para poder retirarlas de golpe.
 */
export const GAME_IMAGE_PREFIX = "/elden-tool/media/game/";

export const GameImageSchema = z.strictObject({
  /** Ruta pública tal como la guarda el editor: /elden-tool/media/game/<fichero>. */
  src: z
    .string()
    .regex(
      /^\/elden-tool\/media\/game\/[a-z0-9]+(-[a-z0-9]+)*\.(webp|png|jpg)$/,
      "La imagen debe estar en public/media/game/ y llamarse en kebab-case (.webp, .png o .jpg)",
    ),
  /** Página de donde se sacó (para atribuir y para poder localizarla si piden retirarla). */
  source: UrlSchema,
});
export type GameImage = z.infer<typeof GameImageSchema>;
```

`UrlSchema` ya está definido más arriba en el mismo fichero; si `GAME_IMAGE_PREFIX` y el regex quedan antes de `UrlSchema`, mover el bloque para que quede después.

### 2. Añadir el campo `image` (opcional) a los esquemas

- `src/model/progress.ts`: importar `GameImageSchema` desde `./common` y añadir en `nodeBase`, justo después de `videoUrl`:
  ```ts
  /** Imagen del juego opcional (ver LICENSE-IMAGES.md). */
  image: GameImageSchema.optional(),
  ```
- `src/model/npc.ts`: importar `GameImageSchema` y añadir `image: GameImageSchema.optional(),` después de `wikiUrl`.
- `src/model/catalog.ts`: importar `GameImageSchema` y añadir `image: GameImageSchema.optional(),` en `ItemExtraSchema` (después de `acquisition`). Añadirlo también en `CatalogItemSchema` (después de `acquisition`), porque el objeto completo une generado + extras.
- `scripts/build-data.ts`, línea ~31: la unión de objetos copia los campos uno a uno. Cambiar
  ```ts
  return { ...item, tags: extra?.tags ?? [], acquisition: extra?.acquisition };
  ```
  (si TAREA-002 ya está hecha, la línea es la misma) por
  ```ts
  return { ...item, tags: extra?.tags ?? [], acquisition: extra?.acquisition, image: extra?.image };
  ```
  para que la imagen llegue a `public/data/items.*.json`.

### 3. `scripts/lib/game-images.ts` (nuevo) — encontrar las imágenes usadas

```ts
/**
 * Recorre los datos y devuelve qué imágenes del juego usa cada registro.
 * Separado de validate-data.ts para poder testearlo sin tocar el disco.
 */
import type { CuratedData } from "../../src/model/collections";
import { GAME_IMAGE_PREFIX } from "../../src/model/common";

export interface ImageUse {
  collection: string;
  id: string;
  /** Nombre del fichero dentro de public/media/game/. */
  file: string;
}

export function collectImageUses(curated: CuratedData): ImageUse[] {
  const uses: ImageUse[] = [];
  for (const [collection, records] of Object.entries(curated)) {
    for (const r of records as { id: string; image?: { src: string } }[]) {
      if (r.image) uses.push({ collection, id: r.id, file: r.image.src.slice(GAME_IMAGE_PREFIX.length) });
    }
  }
  return uses;
}
```

### 4. `scripts/validate-data.ts` — comprobar que los ficheros existen

Después del bloque de `checkIntegrity` y **antes** del mensaje final `✔ Datos válidos`, añadir:

```ts
// Cada imagen usada tiene que existir en public/media/game/.
const missing = collectImageUses(curated.data).filter(
  (u) => !existsSync(new URL(`../public/media/game/${u.file}`, import.meta.url)),
);
if (missing.length > 0) {
  console.error(`✖ ${missing.length} imagen(es) que no existen en public/media/game/:\n`);
  for (const m of missing) console.error(`  ${m.collection} [${m.id}]  ${m.file}`);
  console.error("\nSi la imagen se ha retirado, borra también el campo image de esos registros.");
  process.exit(1);
}
```

Con los imports `import { existsSync } from "node:fs";` y `import { collectImageUses } from "./lib/game-images";` arriba.

### 5. `public/media/game/` — carpeta

Crear `public/media/game/LEEME.md` (con `.md` para que git guarde la carpeta vacía):

```markdown
# Imágenes del juego

Aquí, y solo aquí, van las imágenes sacadas de ELDEN RING (mapas, iconos, capturas).
Son propiedad de FromSoftware, Inc. / Bandai Namco Entertainment Inc. y **no** están cubiertas
por las licencias del proyecto. Lee `LICENSE-IMAGES.md` en la raíz antes de añadir ninguna.

- Formato preferido: `.webp`. Nombre en kebab-case, igual que el id del registro (`margit.webp`).
- Tamaño máximo recomendado: 200 KB por imagen.
```

### 6. `src/media.ts` (nuevo) — interruptor general

```ts
import type { GameImage } from "./model/common";

/**
 * Interruptor general de las imágenes del juego.
 * Ponerlo a false oculta todas las imágenes de la web sin tocar los datos
 * (primer paso si llega una petición de retirada). Ver LICENSE-IMAGES.md.
 */
export const GAME_IMAGES_ENABLED = true;

/** Ruta de la imagen a mostrar, o undefined si no hay imagen o están desactivadas. */
export function gameImageSrc(image: GameImage | undefined, enabled = GAME_IMAGES_ENABLED): string | undefined {
  if (!enabled || !image) return undefined;
  return image.src;
}
```

(El parámetro `enabled` existe solo para poder testear los dos casos.)

### 7. `src/components/GameImage.tsx` (nuevo) — componente

```tsx
import { useState } from "react";
import type { GameImage as GameImageData } from "../model/common";
import { gameImageSrc } from "../media";

interface Props {
  image: GameImageData | undefined;
  /** Texto alternativo (normalmente el nombre traducido del registro). */
  alt: string;
  className?: string;
}

/** Muestra una imagen del juego; no pinta nada si no hay, si están desactivadas o si falla la carga. */
export function GameImage({ image, alt, className }: Props) {
  const [failed, setFailed] = useState(false);
  const src = gameImageSrc(image);
  if (!src || failed) return null;
  return <img src={src} alt={alt} className={className} loading="lazy" onError={() => setFailed(true)} />;
}
```

Todavía no se usa en ninguna página; quedará listo para la fase 1.

### 8. Editor visual — `scripts/build-cms-config.ts`

Añadir, junto a `urlFields` (línea ~158), una constante:

```ts
/** Imagen del juego opcional. Se sube a public/media/game/ (ver LICENSE-IMAGES.md). */
const imageField: Field = {
  name: "image",
  label: "Imagen del juego (opcional)",
  widget: "object",
  required: false,
  collapsed: true,
  hint: "Solo imágenes del juego. Indica siempre de qué página la has sacado.",
  fields: [
    {
      name: "src",
      label: "Imagen",
      widget: "image",
      media_folder: "/public/media/game",
      public_folder: "/elden-tool/media/game",
      choose_url: false,
    },
    { name: "source", label: "Sacada de (URL de la página)", widget: "string" },
  ],
};
```

Y añadir `imageField` en:
- `nodeFields()`: justo después de `...urlFields`.
- La lista de campos de `dataFile("npcs", …)`: después de `urlFields[0]!`.

Antes de dar por buenos `media_folder` y `public_folder` a nivel de campo, comprobar en la documentación de Sveltia CMS (README de `sveltia/sveltia-cms`, sección de opciones del widget Image / "field-level media folders") cómo se escriben las rutas en la versión fijada (5.5.0): si la ruta de `media_folder` debe ser relativa a la raíz del repo sin `/` inicial, usar `"public/media/game"`. El resultado que hay que conseguir es que, al subir `margit.webp`, el fichero quede en `public/media/game/margit.webp` del repositorio y el campo guarde `/elden-tool/media/game/margit.webp`.

Después ejecutar `npm run cms:config` y validar `public/admin/config.yml` igual que en tareas anteriores (si existe un test o script de validación del config, debe pasar).

### 9. Aviso legal — `LICENSE-IMAGES.md` (nuevo, en la raíz)

```markdown
# Imágenes del juego

Las imágenes de `public/media/game/` (mapas, iconos, capturas y cualquier otro recurso gráfico
de ELDEN RING) son propiedad de **FromSoftware, Inc.** y **Bandai Namco Entertainment Inc.**

- **No** están cubiertas por la licencia MIT (`LICENSE`) ni por CC BY-SA 4.0 (`LICENSE-DATA`).
- Se usan sin permiso expreso, con fines informativos, en un proyecto de fans gratuito,
  sin anuncios ni ánimo de lucro, que no está afiliado a sus propietarios.
- Quien reutilice este repositorio no recibe ningún derecho sobre ellas.

## Pedir la retirada

Si eres titular de los derechos (o los representas) y quieres que se retire alguna imagen:

- Abre una incidencia con el formulario «Petición de retirada»:
  https://github.com/Sergio-Chinchilla/elden-tool/issues/new?template=retirada-de-contenido.yml
- O usa el procedimiento de GitHub para avisos de derechos de autor (DMCA).

Se atenderá en cuanto se reciba.

## Procedimiento interno (para el mantenedor)

1. **Inmediato, todas las imágenes:** poner `GAME_IMAGES_ENABLED = false` en `src/media.ts`
   y publicar. La web deja de mostrarlas.
2. **Una imagen concreta:** borrar su fichero de `public/media/game/`. `npm run data:validate`
   dirá qué registros la usan; quitarles el campo `image` y publicar.
3. **Todas definitivamente:** borrar `public/media/game/*` (salvo `LEEME.md`) y los campos `image`.
4. Los ficheros siguen en el historial de git. Si la petición lo exige, reescribir el historial
   (por ejemplo con `git filter-repo --path public/media/game --invert-paths`) y forzar el push.
   Es una operación destructiva: hacerla solo a propósito.
```

### 10. Formulario de petición — `.github/ISSUE_TEMPLATE/retirada-de-contenido.yml` (nuevo)

```yaml
name: Petición de retirada
description: Pide que se retire una imagen u otro contenido del que tienes los derechos.
title: "[Retirada] "
labels: ["retirada"]
body:
  - type: markdown
    attributes:
      value: |
        Gracias por avisar. Las peticiones de retirada se atienden en cuanto se reciben.
        Thank you. Takedown requests are handled as soon as they are received.
  - type: textarea
    id: contenido
    attributes:
      label: Contenido a retirar / Content to remove
      description: URL de la página o ruta del fichero (por ejemplo public/media/game/margit.webp).
    validations:
      required: true
  - type: input
    id: titular
    attributes:
      label: Titular de los derechos / Rights holder
    validations:
      required: true
  - type: textarea
    id: detalles
    attributes:
      label: Detalles / Details
    validations:
      required: false
```

### 11. Pie de página

- `data/i18n/ca.json`, `es.json`, `en.json`: añadir dos claves (al final de las claves `footer.*`, que incluyen las de TAREA-001):

  | Clave | ca | es | en |
  | --- | --- | --- | --- |
  | `footer.images` | `Les imatges del joc són propietat de FromSoftware, Inc. / Bandai Namco Entertainment Inc.` | `Las imágenes del juego son propiedad de FromSoftware, Inc. / Bandai Namco Entertainment Inc.` | `Game images are the property of FromSoftware, Inc. / Bandai Namco Entertainment Inc.` |
  | `footer.takedown` | `Sol·licitar-ne la retirada` | `Solicitar su retirada` | `Request removal` |

- `src/media.ts`: añadir
  ```ts
  /** Formulario de GitHub para pedir la retirada de contenido. */
  export const TAKEDOWN_URL =
    "https://github.com/Sergio-Chinchilla/elden-tool/issues/new?template=retirada-de-contenido.yml";
  ```
- `src/components/Layout.tsx`: importar `TAKEDOWN_URL` desde `../media` y añadir, como **último** párrafo dentro de `<footer className="footer">`:
  ```tsx
  <p>
    {t("footer.images")} <a href={TAKEDOWN_URL}>{t("footer.takedown")}</a>
  </p>
  ```

### 12. Documentación

- `DOCUMENTATION.md`, sección **10. Licencias y avisos**: añadir una viñeta después de la de datos generados:
  `- Imágenes del juego (public/media/game/): propiedad de FromSoftware / Bandai Namco, fuera de las licencias del proyecto, con aviso en el pie y mecanismo de retirada (LICENSE-IMAGES.md).`
- `DOCUMENTATION.md`, sección **2. Estructura del repositorio**: añadir `public/media/game/`, `src/media.ts`, `src/components/GameImage.tsx`, `LICENSE-IMAGES.md` y `.github/ISSUE_TEMPLATE/` al árbol, cada uno con un comentario corto.
- `README.md`, sección de licencias (o al final si no hay): una línea que enlace a `LICENSE-IMAGES.md`.
- `docs/guia-colaborador.md`: en la parte de campos, añadir un apartado **«Imagen del juego (opcional)»**: qué se puede subir (solo imágenes del juego, preferiblemente `.webp`, menos de 200 KB, nombre igual que el id), que hay que rellenar siempre «Sacada de», y que no se suban imágenes de terceros que no sean del juego (fan art, montajes de otras webs con marca de agua).

## Tests

- `tests/model.test.ts`: casos de `GameImageSchema`:
  - acepta `{ src: "/elden-tool/media/game/margit.webp", source: "https://eldenring.wiki.gg/wiki/Margit" }`;
  - rechaza `src` fuera de la carpeta (`/elden-tool/media/margit.webp`), con mayúsculas (`Margit.webp`) o extensión no permitida (`margit.gif`);
  - rechaza que falte `source`;
  - un nodo zona válido sigue siendo válido con y sin `image`.
- `tests/game-images.test.ts` (nuevo): `collectImageUses` devuelve `[{ collection: "bosses", id: "margit", file: "margit.webp" }]` para unos datos con un boss con imagen, y `[]` si nadie tiene imagen. Construir los datos a partir de los reales (`loadCurated().data`) clonando y añadiendo `image` a un registro.
- `tests/media.test.ts` (nuevo): `gameImageSrc(img, true)` devuelve `img.src`; `gameImageSrc(img, false)` y `gameImageSrc(undefined, true)` devuelven `undefined`.

## Criterios de aceptación

- [ ] `npm run data:schemas` regenerado y `data/schemas/*` al día (la CI lo comprueba).
- [ ] `npm run cms:config` regenerado; en el editor local (`/elden-tool/admin/index.html`) aparece «Imagen del juego (opcional)» en zonas, bosses y NPC, y al subir una imagen de prueba se guarda en `public/media/game/` con la ruta `/elden-tool/media/game/…` (probarlo y **no** dejar la imagen de prueba).
- [ ] Si se añade a mano `image` a un registro con un fichero que no existe, `npm run data:validate` falla y nombra el registro y el fichero; al quitarlo vuelve a pasar.
- [ ] El pie muestra el aviso de imágenes y el enlace «Sol·licitar-ne la retirada» abre el formulario de GitHub (el formulario solo funcionará cuando el fichero esté en `main`).
- [ ] `npm run check` y `npm run build` en verde.
- [ ] Ningún fichero de `data/curated/` modificado.

## Explicación esperada

- Qué es un esquema Zod opcional (`.optional()`) y por qué añadir `image` no rompe los datos que ya existen.
- Por qué la comprobación de que el fichero existe va en el script y no en `integrity.ts` (función pura vs. lectura de disco).
- Qué hace `useState` en `GameImage` (recordar que la carga falló para no volver a pintar la imagen rota).
- Traza con `fichero:línea`: un registro con `image` en un YAML → `scripts/lib/data` lo valida con `GameImageSchema` → `validate-data.ts` comprueba el fichero → `build-data.ts` lo copia a `public/data` → en el futuro `GameImage` lo pinta pasando por `gameImageSrc` y el interruptor.
- Los tres caminos de retirada (una imagen, todas temporalmente, todas definitivamente) y qué fichero toca cada uno.

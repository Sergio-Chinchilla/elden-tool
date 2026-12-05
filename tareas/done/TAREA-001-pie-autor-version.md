# TAREA-001 · Autor y número de versión en el pie de página

Estado: hecha (2026-12-05)
Depende de: ninguna

## Objetivo

El pie de todas las páginas muestra una línea nueva, traducida, con el autor (enlazado a su GitHub) y la versión de la aplicación. En catalán:

> Creat per [Sergio Chinchilla](https://github.com/Sergio-Chinchilla) · Versió 0.1.0

La versión sale **automáticamente** del campo `"version"` de `package.json`: cuando se cambie allí (por ejemplo con `npm version minor`), el pie se actualiza solo en el siguiente `npm run dev` o `npm run build`.

## Contexto

- El pie está en `src/components/Layout.tsx` (elemento `<footer className="footer">`, líneas 36–39). Hoy tiene dos párrafos: `footer.disclaimer` y `footer.credits`.
- Los textos visibles nunca se escriben en el código: van en `data/i18n/ca.json` (referencia de claves), `es.json` y `en.json`. El compilador falla si una clave de `ca.json` falta en otro idioma, y `tests/i18n.test.ts` comprueba que los tres tienen las mismas claves.
- La función `t(key, params)` (de `useI18n()`) sustituye `{nombre}` por `params.nombre`.
- Vite permite inyectar constantes en el código al compilar con la opción `define` de `vite.config.ts`. Vitest usa el mismo fichero de configuración, así que la constante también existe en los tests.

## Fuera de alcance

- No cambiar el número de versión de `package.json` (sigue en `0.1.0`).
- No tocar los otros dos párrafos del pie ni su texto.
- No añadir dependencias.

## Pasos

### 1. `vite.config.ts` — inyectar la versión

Sustituir el contenido completo por:

```ts
/// <reference types="vitest/config" />
import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// La versión de la aplicación sale de package.json y se inyecta como constante global.
const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as {
  version: string;
};

export default defineConfig({
  // GitHub Pages publica el sitio en /<nombre-del-repositorio>/
  base: "/elden-tool/",
  plugins: [react()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  test: {
    include: ["tests/**/*.test.ts", "src/**/*.test.ts"],
    environment: "node",
  },
});
```

### 2. `src/vite-env.d.ts` — declarar la constante para TypeScript

Contenido completo:

```ts
/// <reference types="vite/client" />

/** Versión de la aplicación (campo "version" de package.json), inyectada por Vite al compilar. */
declare const __APP_VERSION__: string;
```

### 3. `src/appInfo.ts` — fichero nuevo con los datos de la aplicación

```ts
/** Datos fijos de la aplicación que se muestran en la interfaz. */
export const APP_VERSION: string = __APP_VERSION__;

export const APP_AUTHOR = {
  name: "Sergio Chinchilla",
  url: "https://github.com/Sergio-Chinchilla",
} as const;
```

### 4. Textos en los tres idiomas

Añadir estas dos claves al final de cada fichero (antes de la `}` final; cuidado con la coma de la línea anterior):

`data/i18n/ca.json`
```json
  "footer.authorLabel": "Creat per",
  "footer.version": "Versió {version}"
```

`data/i18n/es.json`
```json
  "footer.authorLabel": "Creado por",
  "footer.version": "Versión {version}"
```

`data/i18n/en.json`
```json
  "footer.authorLabel": "Made by",
  "footer.version": "Version {version}"
```

### 5. `src/components/Layout.tsx` — mostrar la línea

1. Añadir el import, junto a los demás:
   ```ts
   import { APP_AUTHOR, APP_VERSION } from "../appInfo";
   ```
2. Dentro de `<footer className="footer">`, **después** del párrafo de `footer.credits`, añadir:
   ```tsx
   <p className="footer-meta">
     {t("footer.authorLabel")}{" "}
     <a href={APP_AUTHOR.url} target="_blank" rel="noopener noreferrer">
       {APP_AUTHOR.name}
     </a>
     {" · "}
     {t("footer.version", { version: APP_VERSION })}
   </p>
   ```

### 6. `src/styles.css` — estilo de la línea

Añadir al final del fichero:

```css
.footer-meta {
  margin-top: 0.5rem;
}
```

### 7. `tsconfig.node.json` — que los tests conozcan la constante

Los tests (`tests/`) se comprueban con `tsconfig.node.json`, que no incluye `src/vite-env.d.ts`; sin este cambio `npm run typecheck` falla con *Cannot find name '__APP_VERSION__'* al importar `src/appInfo.ts`. Cambiar solo la línea `"include"`:

```json
  "include": ["vite.config.ts", "scripts", "tests", "src/vite-env.d.ts"]
```

No hacer ningún otro cambio en los `tsconfig`.

### 8. `DOCUMENTATION.md` — documentar el versionado

En la sección **9. Desarrollo, CI y despliegue**, justo después del bloque de comandos (`npm install`, `npm run dev`…), añadir:

```markdown
**Versión de la aplicación.** El número que se ve en el pie sale del campo `"version"` de `package.json` (Vite lo inyecta como `__APP_VERSION__` y se lee desde `src/appInfo.ts`). Para publicar una versión nueva: `npm version patch` (correcciones), `npm version minor` (funciones nuevas) o `npm version major` (cambios incompatibles). Ese comando cambia `package.json` y crea un commit y una etiqueta de git.
```

## Tests

Crear `tests/appInfo.test.ts`:

```ts
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { APP_AUTHOR, APP_VERSION } from "../src/appInfo";
import { translate } from "../src/i18n/translate";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
  version: string;
};

describe("datos de la aplicación", () => {
  it("la versión es la de package.json", () => {
    expect(APP_VERSION).toBe(pkg.version);
  });

  it("el autor enlaza a su GitHub", () => {
    expect(APP_AUTHOR.url).toMatch(/^https:\/\/github\.com\//);
  });

  it("la línea de versión se traduce en los tres idiomas", () => {
    expect(translate("ca", "footer.version", { version: "1.2.3" })).toBe("Versió 1.2.3");
    expect(translate("es", "footer.version", { version: "1.2.3" })).toBe("Versión 1.2.3");
    expect(translate("en", "footer.version", { version: "1.2.3" })).toBe("Version 1.2.3");
  });
});
```

## Criterios de aceptación

- [ ] `npm run check` termina en verde (lint, tipos, validación de datos y tests, incluidos los 3 nuevos).
- [ ] `npm run build` termina en verde.
- [ ] Con `npm run dev`, en `http://localhost:5173/elden-tool/` el pie muestra «Creat per Sergio Chinchilla · Versió 0.1.0» y el nombre es un enlace que se abre en otra pestaña.
- [ ] En Configuració, al cambiar a Español se ve «Creado por … · Versión 0.1.0» y en English «Made by … · Version 0.1.0».
- [ ] Cambiando temporalmente `"version"` en `package.json` a `0.1.1` y reiniciando `npm run dev`, el pie muestra 0.1.1 (después dejarlo en `0.1.0`).
- [ ] No hay textos visibles nuevos fuera de `data/i18n/*.json` (el nombre propio del autor es la única excepción, en `src/appInfo.ts`).

## Explicación esperada

La explicación final para el usuario debe cubrir:

- Qué es `define` en Vite y por qué la versión "aparece" en el código sin importarla (sustitución en tiempo de compilación).
- Para qué sirve `declare const` en un fichero `.d.ts` (solo informa a TypeScript; no genera código).
- Por qué hace falta tocar `tsconfig.node.json` (los tests se comprueban con otra configuración de TypeScript).
- Traza: `package.json` → `vite.config.ts` (lee y define `__APP_VERSION__`) → `src/appInfo.ts` (`APP_VERSION`) → `Layout.tsx` (pinta la línea con `t("footer.version", …)`) → `translate()` sustituye `{version}`.

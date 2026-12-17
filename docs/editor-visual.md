# Editor visual de datos

Página web para editar los datos de `data/curated` con formularios y desplegables, sin tocar YAML ni código. Está en **https://sergio-chinchilla.github.io/elden-tool/admin/** y usa [Sveltia CMS](https://sveltiacms.app/).

## Cómo funciona (y por qué es seguro)

- El editor no tiene servidor ni base de datos propios: lee y escribe los ficheros YAML **directamente en el repositorio de GitHub**, con la cuenta de GitHub de quien lo usa.
- Solo puede guardar quien tenga permiso de escritura en el repositorio. Un visitante cualquiera ve la página de inicio de sesión y nada más.
- Cada cambio se guarda como **pull request** (flujo editorial). Nada llega a la web hasta que tú la apruebas y la fusionas.
- La CI valida los datos de cada pull request (`data:validate`): si un cambio rompe algo (un id que no existe, un campo mal puesto), la pull request sale en rojo y se ve el motivo.
- Todo queda en el historial de git: cualquier cambio se puede deshacer.

## Puesta en marcha (una sola vez, la haces tú)

### 1. Proteger la rama `main`

En GitHub: **Settings → Branches → Add branch ruleset** (o *Add rule*) para `main`:

- ✅ *Require a pull request before merging* → *Require approvals: 1*.
- ✅ *Require status checks to pass* → elige el check **CI / check**.
- ✅ *Block force pushes*.
- En *Bypass list* añádete solo a ti (como administrador), para poder fusionar tus propios cambios.

Con esto tu amigo puede proponer cambios, pero no publicarlos: GitHub no deja que el autor apruebe su propia pull request.

### 2. Invitar a tu amigo

**Settings → Collaborators → Add people** → su usuario de GitHub (tiene que crearse una cuenta gratuita). Rol: *Write*.

### 3. Elegir cómo inicia sesión

**Opción A: token personal (sin montar nada, recomendado para empezar).** Ya está activada. Tu amigo crea un token una vez. Tiene que ser un token **clásico**: los tokens *fine-grained* solo pueden acceder a repositorios de su propia cuenta, no a uno de otra persona en el que es colaborador.

1. GitHub → foto de perfil → **Settings → Developer settings → Personal access tokens → Tokens (classic) → Generate new token (classic)**.
2. *Note*: `Editor Elden Tool`. *Expiration*: la que prefiera (por ejemplo, 90 días o 1 año).
3. *Select scopes*: marcar solo **`public_repo`** (el repositorio es público; no hace falta `repo` completo).
4. **Generate token** y copiarlo (empieza por `ghp_`; GitHub solo lo muestra una vez).
5. En el editor: **Sign In Using Access Token** y pegarlo. El navegador lo recuerda.

La guía paso a paso para tu amigo está en [`docs/guia-colaborador.md`](guia-colaborador.md).

**Opción B: botón "Iniciar sesión con GitHub" (más cómodo, requiere 15 minutos de configuración).** Necesita un pequeño servicio gratuito en Cloudflare Workers ([Sveltia CMS Authenticator](https://github.com/sveltia/sveltia-cms-auth)):

1. Despliega el Worker siguiendo el README de ese repositorio y copia su URL (`https://sveltia-cms-auth.<algo>.workers.dev`).
2. En GitHub: **Settings → Developer settings → OAuth Apps → New OAuth App**, con *Authorization callback URL* = `<URL del Worker>/callback`. Copia el *Client ID* y genera un *Client Secret*.
3. En Cloudflare, en el Worker: **Settings → Variables**: `GITHUB_CLIENT_ID` y `GITHUB_CLIENT_SECRET` (este como secreto). Si el README del autenticador ofrece limitar los dominios permitidos, pon `sergio-chinchilla.github.io`.
4. En `scripts/build-cms-config.ts`, pon la URL del Worker en `AUTH_BASE_URL`, ejecuta `npm run cms:config` y sube el cambio.

El *Client Secret* es la única "contraseña" de todo esto y vive en Cloudflare, nunca en el repositorio.

## Probarlo en tu ordenador sin publicar nada

1. `npm run dev`
2. Abre **http://localhost:5173/elden-tool/admin/index.html** en Chrome o Edge. Con `npm run dev` hay que escribir `index.html` al final: sin él, el servidor de desarrollo muestra la web normal. En la web publicada basta con `/admin/`.
3. **Work with Local Repository** → elige la carpeta `elden-tool`.

En este modo el editor escribe directamente en tus ficheros locales (sin pull requests). Después puedes ejecutar `npm run data:validate` y ver los cambios con `git diff`.

## Guía para quien edita

1. Entra en el editor y elige un fichero en **Datos del juego** (Bosses, Zonas, NPC…).
2. Cada registro es una tarjeta: despliégala para editarla o pulsa **Add** al final para crear uno nuevo.
3. **Identificador**: en inglés, minúsculas y guiones (`margit`, `stormveil-castle`). Una vez creado **no se cambia nunca**, porque las partidas guardadas de la gente lo usan.
4. **Nombre**: el oficial del juego en español y en inglés; el catalán es opcional.
5. **Condiciones** ("Requisitos", "Se pierde si…", "Su misión falla si…"):
   - Marca la casilla para activar el bloque.
   - Elige **Cómo se combinan**: "todas" o "basta con una".
   - Pulsa **Add condición** y elige el tipo: *Boss*, *NPC*, *Zona*, *Evento del mundo*, *Objeto clave*, *Paso de misión*, *Cantidad de una etiqueta*, *Nivel del personaje* o *Subgrupo*.
   - Rellena los desplegables. Ejemplo: "este final se pierde si Ranni muere" → en el final, *El final es imposible si…* → Add condición → *NPC* → Ranni → *Muerto*.
   - Para "(A y B) o C" usa un *Subgrupo*.
6. Pulsa **Save**. El cambio queda como borrador; cuando esté listo, muévelo a *Ready* en el panel de flujo editorial. El responsable lo revisa y lo publica.

Si algo no se puede expresar con los desplegables (o falta un boss, NPC o evento en las listas), créalo primero en su fichero, o déjalo anotado en **Notas**.

## Mantenimiento

- `public/admin/config.yml` **se genera** con `npm run cms:config` desde `scripts/build-cms-config.ts`, que toma las opciones (estados de NPC, tipos de condición…) de `src/model`. No lo edites a mano.
- `public/admin/catalog-index.json` es el índice oculto del catálogo (id y nombre de cada objeto) que usa el desplegable «Objeto» de las etiquetas de builds. Se regenera con `npm run cms:config` (o con `npm run data:import`) y se sube al repositorio.
- Si añades un campo al modelo, añádelo también en el script y regenera.
- El editor reescribe los YAML al guardar: **se pierden los comentarios** (`# …`) de esos ficheros. Lo importante va en el campo **Notas**.
- `item-extras.yaml` ya se edita en el editor; `builds.yaml` (presets) todavía no.

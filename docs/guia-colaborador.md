# Guía para colaboradores de Elden Tool

> **Instrucciones para el asistente (chatbot) que lea este documento**
>
> Vas a ayudar a una persona **sin conocimientos de programación** a editar los datos de Elden Tool con un editor web. Responde **solo con lo que dice este documento**, en lenguaje sencillo, paso a paso y en el idioma en el que te pregunten. Si algo no está aquí (un error que no aparece, una duda sobre el código o sobre GitHub que no se cubre), dilo claramente y recomienda preguntar a **Sergio** (el responsable del proyecto). No inventes botones, menús ni datos del juego. Nunca pidas ni aceptes que te pegue su token de GitHub: es una contraseña.

---

## 1. Qué es Elden Tool y qué vas a hacer tú

**Elden Tool** es una web gratuita, hecha por fans, que ayuda a jugar a *Elden Ring*: qué hacer a continuación, qué bosses quedan, qué misiones se pueden perder, cómo conseguir cada final y qué builds montar. La web se publica en `https://sergio-chinchilla.github.io/elden-tool/`.

La web funciona gracias a una **base de datos del juego**: zonas, bosses, objetos clave, NPC, pasos de sus misiones, finales… y, muy importante, **condiciones**: qué hace falta para que algo esté disponible y qué hace que se pierda.

**Tu papel**: rellenar y corregir esos datos desde un **editor web con formularios**, sin tocar código. Cada cambio que guardes lo revisa Sergio antes de que aparezca en la web, así que **no puedes romper nada**: como mucho, Sergio te pedirá corregir algo.

## 2. Qué necesitas

- Un ordenador con **Chrome, Edge o Firefox** actualizado (el editor también funciona en tablet, pero es más cómodo con pantalla grande).
- Una **cuenta de GitHub** (gratuita). GitHub es la web donde vive el proyecto; el editor guarda allí tus cambios.
- Una **invitación** de Sergio al proyecto.
- Un **token** de GitHub (una especie de contraseña para el editor). Se crea una vez; abajo se explica cómo.
- Conocer *Elden Ring*, y tener a mano la wiki para consultar datos.

## 3. Puesta en marcha (solo la primera vez)

### Paso 1 · Crear la cuenta de GitHub

1. Entra en `https://github.com/signup`.
2. Escribe tu correo, una contraseña y un nombre de usuario (será público; puede ser un apodo).
3. GitHub te enviará un código al correo para verificarlo.
4. Elige el plan **Free** si te lo pregunta.
5. Pásale a Sergio tu **nombre de usuario** de GitHub.

### Paso 2 · Aceptar la invitación

1. Sergio te invitará al repositorio `Sergio-Chinchilla/elden-tool`. Te llegará un correo de GitHub ("invited you to collaborate").
2. Pulsa **View invitation** y después **Accept invitation**. También puedes entrar en `https://github.com/Sergio-Chinchilla/elden-tool/invitations` estando conectado.
3. La invitación caduca a los 7 días. Si caduca, pídele a Sergio que la repita.

### Paso 3 · Crear el token para el editor

El editor necesita permiso para guardar en GitHub en tu nombre. Ese permiso es un **token**: un texto largo que empieza por `ghp_`. **Trátalo como una contraseña**: no lo compartas con nadie (tampoco con Sergio ni con un chatbot) y no lo publiques.

Tiene que ser un token **clásico** (*classic*), no uno *fine-grained*: los *fine-grained* no sirven para proyectos de otra persona.

1. En GitHub, pulsa tu **foto de perfil** (arriba a la derecha) → **Settings**.
2. En el menú de la izquierda, abajo del todo: **Developer settings**.
3. **Personal access tokens** → **Tokens (classic)**.
4. **Generate new token** → **Generate new token (classic)**. Puede que te pida la contraseña o un código.
5. Rellena:
   - **Note** (nombre): `Editor Elden Tool`.
   - **Expiration** (caducidad): por ejemplo **90 days**. Cuando caduque, creas otro igual.
   - **Select scopes** (permisos): marca **solo** la casilla **`public_repo`** (está dentro del grupo `repo`; no marques `repo` entero ni nada más).
6. Abajo del todo: **Generate token**.
7. **Copia el token ahora**: GitHub solo lo enseña una vez. Si lo pierdes, borra ese token y crea otro.

### Paso 4 · Entrar en el editor

1. Abre `https://sergio-chinchilla.github.io/elden-tool/admin/`.
2. Pulsa **Sign In Using Access Token** (entrar con token) y pega el token.
3. Ya estás dentro. El navegador lo recuerda; la próxima vez entrarás directamente (salvo que borres los datos del navegador o caduque el token).

Si en el futuro aparece un botón para entrar directamente con GitHub, también puedes usarlo y olvidarte del token.

## 4. Recorrido por el editor

El editor puede mostrar algunos botones en inglés (`Add` = añadir, `Save` = guardar, `Delete` = borrar, `Expand All` = desplegar todo, `Collapse All` = plegar todo).

- A la izquierda, en **Collections**, está **Datos del juego**. Al pulsarlo verás una lista de **ficheros**: Regiones, Zonas, Bosses, Eventos del mundo, Objetos clave, Coleccionables, Pasos de misión, NPC, Finales y Etiquetas.
- Al abrir un fichero ves sus **registros** como tarjetas (por ejemplo, en Bosses: "Margit, el Augurio Caído", "Godrick, el Injertado").
  - Pulsa la flecha de una tarjeta para desplegarla y editarla.
  - **Add …** (al final de la lista) crea un registro nuevo.
  - El menú de cada tarjeta (tres puntos) permite moverla, duplicarla o borrarla.
- A la derecha hay una **vista previa** de lo que estás escribiendo.
- Los campos con asterisco (`*`) son obligatorios.
- Los bloques **opcionales** (Requisitos, Se pierde si…, Notas…) aparecen con una casilla **Add …**: si no la marcas, ese bloque no se guarda.

## 5. Qué hay en cada fichero

| Fichero | Qué es | Ejemplo |
| --- | --- | --- |
| **Regiones** | Grandes zonas del mapa, para agrupar | Necrolimbo |
| **Zonas** | Lugares que se visitan (abiertos o mazmorras), con nivel recomendado | Castillo de Velo Tormentoso |
| **Bosses** | Jefes, con dónde están, si son obligatorios y si dan Recuerdo | Margit, Godrick |
| **Eventos del mundo** | Cosas que cambian el mundo | Quemar el Árbol Áureo, Festival de Radahn |
| **Objetos clave** | Objetos importantes para avanzar | Gran Runa de Godrick, Medallón de Dectus |
| **Coleccionables** | Cosas que se recogen en un sitio concreto | Las Semillas Doradas y las Lágrimas Sagradas se importan solas: no las añadas |
| **Pasos de misión** | Cada cosa que hay que hacer en la misión de un NPC | "Hablar con Ranni en la Torre de Ranni" |
| **NPC** | Personajes con misión, y la lista ordenada de sus pasos | Ranni, Blaidd |
| **Finales** | Los finales del juego, qué hacer y qué evitar | La Era de las Estrellas |
| **Armas y objetos: etiquetas para builds** | Qué etiquetas tiene cada arma, escudo, catalizador o hechizo, para el buscador de builds; opcionalmente, cómo se consigue | Velo de luna: magia, DES, INT |
| **Etiquetas** | Palabras para agrupar cosas | Gran Runa, Recuerdo, Fuego |

## 6. Los campos comunes, uno a uno

- **Identificador** (`id`): el "nombre interno" del registro. Reglas:
  - En **inglés**, en **minúsculas**, palabras separadas por **guiones**, sin espacios ni acentos: `margit`, `stormveil-castle`, `godricks-great-rune`.
  - Tiene que ser **único en todo el proyecto** (no puede haber un boss y una zona con el mismo).
  - **No se cambia nunca** una vez creado: las partidas guardadas de la gente lo usan. Si te equivocas al crearlo y aún no se ha publicado, avisa a Sergio.
  - Truco: usa el nombre oficial en inglés en minúsculas con guiones ("Godrick's Great Rune" → `godricks-great-rune`).
- **Nombre**: el nombre **oficial** del juego en **español** y en **inglés** (cópialo tal cual aparece en el juego o en la wiki). El **catalán** es opcional: el juego no está traducido al catalán; si lo dejas vacío, la web muestra el nombre en español.
- **Contenido**: *Juego base* o *Shadow of the Erdtree* (el DLC).
- **Región** y **Zona donde está**: desplegables con las regiones y zonas que ya existen. Si falta la que necesitas, créala primero en su fichero.
- **Nivel recomendado** (zonas y bosses): dos números, mínimo y máximo. Es orientativo.
- **Obligatorio para acabar el juego** (bosses): márcalo solo si es imprescindible para llegar al final.
- **Da un Recuerdo** (bosses): si al matarlo se obtiene un Recuerdo.
- **Etiquetas**: elige de la lista (por ejemplo, la Gran Runa de Godrick lleva la etiqueta *Gran Runa*).
- **Implica (avanzado)**: déjalo **vacío** salvo que Sergio te diga otra cosa.
- **Nivel de spoiler**: cuánto destripa la historia. 0 = nada, 1 = leve (zonas iniciales), 2 = medio, 3 = final del juego. La web oculta lo que tenga más nivel que el que elija cada jugador.
- **Notas**: explicación corta para el jugador, con tus palabras. Úsala también para **marcar dudas**: "*Dato por verificar: …*".
- **Enlace a la wiki / a un vídeo**: opcionales. Pega la dirección completa (`https://…`).
- **Imagen del juego (opcional)**: solo imágenes del propio juego (mapas, iconos, capturas), preferiblemente `.webp`, de menos de 200 KB y con el nombre igual que el id (`margit.webp`). Rellena siempre **Sacada de** con la página de origen. No subas imágenes de terceros que no sean del juego (fan art, montajes de otras webs con marca de agua). Las imágenes tienen aviso legal propio (`LICENSE-IMAGES.md`).

## 7. Las condiciones (lo más importante)

Las condiciones dicen **cuándo algo está disponible** y **cuándo se pierde**. Aparecen como bloques con estos nombres:

| Bloque | Dónde aparece | Qué significa |
| --- | --- | --- |
| **Requisitos (cuándo pasa a estar disponible)** | Zonas, bosses, eventos, objetos, coleccionables, pasos de misión | Lo que tiene que haber pasado antes. Déjalo vacío si está disponible desde el principio. |
| **Se pierde si…** | Los mismos | Puntos de no retorno: si pasa esto, ya no se puede hacer o conseguir. |
| **Su misión falla si…** | NPC | Lo que rompe la misión del NPC. |
| **El final es imposible si…** | Finales | Lo que impide conseguir ese final. |
| **Lo que NO hay que hacer** (dentro de **Qué evitar**) | Finales | Avisos para el jugador; se puede indicar "hasta haber completado…". |

### Cómo se rellena un bloque

1. Marca la casilla **Add …** del bloque para activarlo.
2. En **Cómo se combinan** elige:
   - **Se tienen que cumplir todas**: todas las condiciones de la lista a la vez.
   - **Basta con que se cumpla una**: con una cualquiera es suficiente.
3. Pulsa **Add condición**. Sale un menú con el **tipo** de condición:

| Tipo | Qué eliges después | Estados posibles |
| --- | --- | --- |
| **Boss** | Qué boss | *Derrotado* / *Sin derrotar todavía* |
| **NPC** | Qué NPC | *Vivo (amistoso)* / *Hostil (se arregla con Rocío Celestial)* / *Muerto* / *Misión completada* / *Misión fallida* |
| **Zona** | Qué zona | *Alcanzada* / *Sin alcanzar todavía* |
| **Evento del mundo** | Qué evento | *Ha ocurrido* / *No ha ocurrido todavía* |
| **Objeto clave** | Qué objeto | *Conseguido* / *Sin conseguir todavía* |
| **Paso de misión** | Qué paso | *Hecho* / *Sin hacer todavía* |
| **Cantidad de una etiqueta** | Qué etiqueta y cuántas como mínimo | — |
| **Nivel del personaje** | Nivel mínimo | — |
| **Subgrupo de condiciones** | Otro bloque con su propio "Cómo se combinan" | — |

4. Repite **Add condición** para añadir más.
5. Para quitar una, usa el botón de cerrar o borrar de su tarjeta.

### Cuál usar en cada situación del juego

| Lo que pasa en el juego | Tipo de condición |
| --- | --- |
| Matar a un boss | **Boss** → Derrotado |
| Llegar a un sitio (o descansar en su primer lugar de gracia) | **Zona** → Alcanzada |
| Un cambio del mundo: quemar el Árbol Áureo, el Festival de Radahn, quemar el Árbol Sellado (DLC)… | **Evento del mundo** → Ha ocurrido |
| Tener un objeto importante | **Objeto clave** → Conseguido |
| Tener varias cosas de un tipo (por ejemplo, 2 Grandes Runas) | **Cantidad de una etiqueta** → Gran Runa, 2 |
| Hablar con alguien hasta agotar el diálogo, darle o usar un objeto, elegir una opción en un diálogo, invadir o invocar | Primero se crea ese **paso de misión** en *Pasos de misión*; después se usa **Paso de misión** → Hecho |
| Que un NPC muera, se vuelva hostil o termine su misión | **NPC** → el estado que toque |
| "Antes de…" (por ejemplo, hacerlo antes de matar a Radahn) | El estado negativo: **Boss** → *Sin derrotar todavía* |

Sobre los NPC: **Hostil** se puede deshacer en el juego con la Rocío Celestial en la Iglesia de los Votos, así que la web solo lo muestra como aviso. **Muerto** se trata como definitivo.

### Ejemplos completos

**1. "Este final se pierde si Ranni muere."**
Finales → el final → *El final es imposible si…* → marcar → *Cómo se combinan*: **Basta con que se cumpla una** → **Add condición** → **NPC** → Ranni → **Muerto**.

**2. "Leyndell se puede visitar con 2 Grandes Runas, y se pierde al quemar el Árbol Áureo."**
Zonas → Leyndell:
- *Requisitos* → **Se tienen que cumplir todas** → **Cantidad de una etiqueta** → Gran Runa, como mínimo **2**.
- *Se pierde si…* → **Basta con que se cumpla una** → **Evento del mundo** → Quemar el Árbol Áureo → **Ha ocurrido**.

**3. "Este paso de misión hay que hacerlo antes de matar a Radahn y antes de llegar a la Meseta Altus."**
Pasos de misión → el paso → *Se pierde si…* → **Basta con que se cumpla una** →
- **Boss** → Radahn → **Derrotado**.
- **Zona** → Meseta Altus → **Alcanzada**.

(Se pierde si pasa *cualquiera* de las dos cosas, por eso "basta con una".)

**4. "Disponible si (has derrotado a A y a B) o tienes nivel 60."**
*Requisitos* → **Basta con que se cumpla una** →
- **Subgrupo de condiciones** → **Se tienen que cumplir todas** → **Boss** A *Derrotado* + **Boss** B *Derrotado*.
- **Nivel del personaje** → 60.

### Errores típicos con las condiciones

- Confundir **todas** con **una**: en "Se pierde si…" casi siempre es **Basta con que se cumpla una** (cualquiera de esas cosas lo rompe).
- Poner un requisito que es consecuencia directa: la Gran Runa de Godrick requiere *Godrick → Derrotado*, y eso basta. No hace falta repetirlo en "Implica".
- Activar un bloque y no añadir ninguna condición: el editor pedirá al menos una. Si no hace falta, desmarca la casilla del bloque.
- Necesitar un boss, zona, NPC o evento que no aparece en la lista: hay que **crearlo antes** en su fichero.

## 7 bis. Etiquetar armas para las builds

1. En **Armas y objetos: etiquetas para builds**, pulsa **Añadir objeto**.
2. En **Objeto**, escribe parte del nombre (en español o en inglés) y elígelo de la lista.
3. En **Etiquetas para builds**, elige una o más (magia, sangrado, INT…).
4. **Cómo conseguirlo** se puede dejar vacío. La web ya sabe dónde está la mayoría de las armas y hechizos: rellénalo solo si quieres añadir una explicación (se muestra en la sección «Dónde está» de la ficha).
5. Guarda.

## 7 ter. Los dos desplegables del mapa

Son opcionales y tienen buscador: escribe parte del nombre y elige de la lista.

- **Punto en el mapa** (en **Bosses**): el sitio del mapa del juego donde se pelea contra ese boss. Cada opción indica el nombre y un lugar de gracia cercano. Con él, la web une ese punto con tu boss: en el mapa sale con su nombre y se puede marcar como derrotado. Dos bosses no pueden usar el mismo punto. Si el sitio no está en la lista (por ejemplo, la Capilla de la Anticipación), déjalo vacío.
- **Gracia más cercana** (dentro de **Cómo conseguirlo**, en **Armas y objetos: etiquetas para builds**): solo para objetos cuya ubicación la web todavía no sabe. El dato se guarda y se comprueba, pero **la web aún no lo muestra**: escribe también en la descripción cómo llegar.

Avisos:

- Cada objeto solo puede aparecer **una vez**.
- Las etiquetas de progresión (Gran Runa, Recuerdo…) no valen aquí.
- Si un objeto no sale en el buscador, es que aún no está importado: avisa a Sergio.

## 8. Guardar y qué pasa después

1. Cuando termines, pulsa **Save** (arriba a la derecha).
2. Tu cambio se guarda como **borrador**. En el editor hay una sección para ver tus cambios pendientes y su estado (borrador → en revisión → listo). Cuando lo des por terminado, muévelo al estado de revisión.
3. Por detrás, el editor crea en GitHub una **pull request**: una propuesta de cambio que Sergio puede ver y aprobar.
4. GitHub **comprueba automáticamente** tus datos. Si hay un error (un identificador repetido, un campo con un formato raro…), la propuesta sale con una **cruz roja** y el motivo. Sergio te lo dirá, o puedes verlo tú en GitHub, en la pestaña *Pull requests* del proyecto.
5. Cuando Sergio la aprueba y la fusiona, el cambio aparece en la web en unos minutos.
6. Cuando Sergio aprueba tu cambio y la web se publica (un par de minutos), los bosses que hayas añadido salen en las secciones Bosses y Progreso, con sus requisitos en frases: es la mejor forma de comprobar que están bien. Si elegiste su **Punto en el mapa**, comprueba también que sale bien en Mapa.

Puedes seguir editando un borrador ya guardado: los cambios se añaden a la misma propuesta.

## 9. Buenas prácticas

- **Fuentes**: usa la *Elden Ring Wiki* de wiki.gg (`https://eldenring.wiki.gg/`) y tu propia experiencia en el juego. **No uses Fextralife.**
- **Escribe con tus palabras**: no copies párrafos de la wiki en las notas. Los nombres oficiales sí se copian tal cual.
- **No inventes**: si no estás seguro de un dato, escríbelo en **Notas** como "*Dato por verificar: …*", o pregunta.
- **Cambios pequeños**: mejor varias propuestas pequeñas (por ejemplo, "bosses de Necrolimbo") que una enorme; se revisan antes.
- **No cambies identificadores** que ya existen ni borres registros sin hablarlo con Sergio.
- **Comentarios**: el editor borra los comentarios internos de los ficheros (las líneas que empiezan por `#`). Lo que quieras que se conserve va en **Notas**.
- **Imágenes**: solo las del propio juego y siguiendo el apartado 6 (campo **Imagen del juego**). Nada de imágenes de terceros, y nada de música.

## 10. Problemas frecuentes

**No me deja entrar con el token / dice que no tengo acceso.**
- ¿Aceptaste la invitación? (paso 2).
- ¿Es un token **clásico** con el permiso **`public_repo`**? Uno *fine-grained* no funciona.
- ¿Ha caducado? En GitHub → Settings → Developer settings → Tokens (classic) se ve la fecha. Crea uno nuevo.
- ¿Copiaste el token entero, sin espacios al principio ni al final?

**He perdido el token.** No pasa nada: bórralo en GitHub (Tokens (classic) → *Delete*) y crea otro. En el editor, sal de la sesión y entra con el nuevo.

**Creo que alguien ha visto mi token.** Bórralo inmediatamente en GitHub y crea otro. Avisa a Sergio.

**No encuentro un boss, zona o NPC en el desplegable.** Todavía no existe: créalo en su fichero, guárdalo y vuelve. Si sigue sin salir, recarga la página.

**El editor dice que un campo no es válido.** Lee el mensaje rojo bajo el campo. Lo más habitual: identificador con mayúsculas, espacios o acentos; un campo obligatorio vacío; un enlace sin `https://`.

**Mi propuesta tiene una cruz roja en GitHub.** Ha fallado la comprobación automática. Abre la propuesta en GitHub (*Pull requests*), baja hasta las comprobaciones y pulsa *Details* para ver el mensaje (suele decir el fichero, el identificador y qué falla). Corrígelo en el editor y vuelve a guardar. Si no lo entiendes, pásaselo a Sergio.

**He guardado algo mal.** Mientras sea un borrador, vuelve a editarlo y guarda otra vez. Si ya está publicado, haz otra propuesta con la corrección.

**Los botones salen en inglés.** Es normal: algunas partes del editor no están traducidas.

**¿Puedo romper la web?** No. Nada se publica sin la aprobación de Sergio, y GitHub guarda todo el historial, así que cualquier cambio se puede deshacer.

## 11. Glosario

- **GitHub**: web donde se guarda el proyecto y su historial de cambios.
- **Repositorio**: la "carpeta" del proyecto en GitHub (`Sergio-Chinchilla/elden-tool`).
- **Colaborador**: persona invitada que puede proponer cambios.
- **Token**: contraseña especial que da permiso al editor para guardar en tu nombre.
- **Registro**: una tarjeta del editor (un boss, una zona…).
- **Identificador (`id`)**: nombre interno, único y permanente de un registro.
- **Condición**: regla de "cuándo está disponible" o "cuándo se pierde".
- **Borrador / pull request**: tu cambio guardado pero aún sin publicar, pendiente de revisión.
- **Fusionar (merge)**: aprobar y publicar una pull request.
- **Spoiler**: información que destripa la historia.
- **DLC**: la expansión *Shadow of the Erdtree*.

## 12. Contacto

Cualquier duda que no resuelva esta guía, o cualquier decisión sobre qué datos meter: pregunta a **Sergio**.

# Elden Tool

Guía interactiva y gratuita para **Elden Ring** que te dice qué hacer a continuación según *tu* partida: qué zonas explorar, qué bosses te tocan, qué tienes que hacer (y evitar) para conseguir el final que quieres, y cómo montar tu build.

> Proyecto de fans, de código abierto y sin ánimo de lucro. No está afiliado a FromSoftware ni a Bandai Namco. El mapa y las imágenes del juego que se muestran pertenecen a sus propietarios y se retiran si lo piden ([LICENSE-IMAGES.md](LICENSE-IMAGES.md)).

**Versión 1.x:** juego base. **Versión 2.0:** *Shadow of the Erdtree* (DLC).

---

## ¿Qué puedes hacer con Elden Tool?

### 1. Registrar tu progreso

Marca lo que ya has hecho en tu partida y la guía se adapta:

- **Bosses** derrotados (principales y opcionales).
- **Eventos principales** de la historia (por ejemplo, quemar el Árbol Áureo en la Forja de los Gigantes).
- **Objetos clave** que abren o cierran caminos: Grandes Runas, Medallón de Rold, mitades del Medallón de Dectus y del de Haligtree, Anillo de Luna Oscura, etc.
- **Estado de los NPC**: vivo, muerto o misión fallida, y en qué paso de su misión estás.
- **Coleccionables**: Semillas Doradas y Lágrimas Sagradas que ya has recogido, con dónde encontrar las siguientes.
- Tu **nivel** y tus **atributos**.

No hace falta marcarlo todo: si indicas que has matado a Maliketh, la guía deduce que el Árbol ya está quemado y todo lo que eso implica.

### 2. Ruta sugerida

Una propuesta de **qué zonas explorar a continuación**, ordenadas según tu nivel y lo que tienes desbloqueado. Cada zona muestra:

- Nivel recomendado.
- Bosses que hay en ella y cuáles te faltan.
- Coleccionables y objetos importantes pendientes.
- Requisitos para acceder (por ejemplo, "necesitas dos Grandes Runas").

### 3. Próximos bosses

Lista de **los siguientes bosses a los que puedes enfrentarte**, con filtros por:

- Obligatorio u opcional.
- Región o zona.
- Rango de nivel recomendado.
- Accesible ahora / bloqueado / ya no accesible.

### 4. Avisos de bloqueo

Si algo **ya no es accesible** por cómo has avanzado, la guía lo dice claramente y explica por qué. Ejemplo: has matado a Maliketh e intentas explorar Leyndell, capital del Reino → *"Ya no puedes: la capital quedó en cenizas al quemar el Árbol Áureo."*

También hay una lista de **cosas que se pierden** si no las haces a tiempo, para que puedas revisarla antes de un punto de no retorno.

### 5. Guía de finales

Elige el **final que quieres** y la guía te muestra:

- ✅ **Lo que SÍ tienes que hacer**, empezando por los pasos más próximos.
- ⛔ **Lo que tienes que EVITAR** para no bloquearlo (matar a cierto NPC, avanzar más allá de cierto punto antes de completar una misión…), destacando los riesgos más cercanos.
- 🔒 Si el final **ya está bloqueado** porque has avanzado demasiado por otro camino, te lo indica y explica qué lo bloqueó.

Finales del juego base: Era de la Fractura, Era de las Estrellas, Era del Orden Perfecto, Era del Ocaso, Bendición de la Desesperación y Señor de la Llama Frenética.

### 6. Constructor de builds

- Catálogo de **armas, escudos, hechizos, encantamientos y cenizas de guerra**.
- Cada uno tiene **etiquetas** para filtrar:
  - *Mecánicas*: Rayo, Fuego, Magia, Sagrado, Sangrado, Congelación, Veneno, Podredumbre, Sueño, Locura, Muerte…
  - *Temáticas*: por ejemplo, el Chapitel de Helphen como "Muerte" (llama fantasmal) aunque su efecto sea congelación.
  - *De tipo y atributo*: espada recta, catalizador, FUE, DES, INT, FE, ARC…
- Combina etiquetas para builds **mixtas** (por ejemplo, Muerte + Hielo) y añade lo que quieras a tu build.
- A cada arma de la build que lo admita se le puede poner una **ceniza de guerra** compatible.
- Para cada arma o hechizo:
  - **Cómo conseguirlo**, con enlace a un vídeo y a la wiki.
  - **Atributos necesarios**.
  - **Escalado** (letras por atributo, y cómo cambia con cada afinidad).
- La build calcula las **stats mínimas** para usar todo lo que has elegido.
- **Builds predefinidas** para empezar (por ejemplo, "Rayo de fe", "Sangrado DES/ARC", "Hechicero de hielo").
- Comparte tu build con un enlace.

### 7. Mapa interactivo

- Los tres mapas del juego (superficie, subsuelo y Reino de las Sombras) con **armas, escudos, catalizadores, hechizos, cenizas de guerra, bosses y lugares de gracia**.
- **Filtros** para ver solo lo que buscas (solo armas, solo bosses, solo gracias…) y buscador por nombre.
- En la ficha de cada arma, hechizo o ceniza de guerra, un **fragmento del mapa** con el objeto y la gracia más cercana, e instrucciones para llegar.

### 8. Guardar y cargar tu partida

- Tu progreso se **guarda automáticamente en tu navegador**.
- Puedes **descargarlo como fichero JSON** y **volver a cargarlo** en otro dispositivo o navegador.
- Más adelante: cuentas de usuario para sincronizar el progreso.

### 9. Otras características

- **Modo sin spoilers**: oculta nombres de bosses, zonas y eventos que todavía no has alcanzado.
- **Catalán** por defecto, con **español** e **inglés** como alternativas. Los nombres del juego usan la traducción oficial de cada idioma; como el juego no está traducido al catalán, en catalán se muestran los nombres oficiales en español.
- Diseño pensado para el **móvil**, para consultarlo mientras juegas.

---

## Estado actual

| Función | Estado |
| --- | --- |
| Catálogo de armas, escudos, hechizos y cenizas de guerra | ✅ Hecho |
| Lista de bosses | ✅ Hecha: todo el juego base, con filtros por región, nivel y estado |
| Mapa interactivo y «Dónde está» en cada ficha | ✅ Hecho |
| Progreso | 🟡 Hecho; semillas y lágrimas incluidas; faltan datos de eventos y regiones |
| Constructor de builds | ✅ Hecho |
| Guardar, exportar e importar la partida | ✅ Hecho |
| Ruta sugerida y «Se pierden» | ✅ Hecho, con aviso al marcar algo que cierra otra cosa |
| Guía de finales | ✅ Hecha: los seis finales del juego base, validados jugando los datos |
| Modo sin spoilers | ✅ |

## Hoja de ruta

| Versión | Contenido |
| --- | --- |
| 1.0 | Progreso, ruta sugerida, próximos bosses, avisos de bloqueo, guía de finales, catálogo con etiquetas, constructor de builds, mapa interactivo, guardar/cargar JSON |
| 1.x | Calculadora de daño (AR) completa, más builds predefinidas |
| 2.0 | *Shadow of the Erdtree*: nuevas zonas, bosses, misiones, armas y la Bendición del Scaduárbol |
| 3.0 | Cuentas de usuario y sincronización |

## Usarlo

La web se publica en GitHub Pages: https://sergio-chinchilla.github.io/elden-tool/#/.

## Editor de datos

Los colaboradores pueden corregir y ampliar los datos (bosses, zonas, NPC, condiciones…) desde un editor web con formularios, sin saber programar: **/admin/** en la propia web. Cada cambio se revisa antes de publicarse. Ver [`docs/editor-visual.md`](docs/editor-visual.md).

## Contribuir

Las contribuciones son bienvenidas, sobre todo para revisar datos (requisitos, bloqueos, pasos de misiones) y añadir enlaces a vídeos. Los detalles técnicos, el modelo de datos y cómo ejecutar el proyecto están en [DOCUMENTATION.md](DOCUMENTATION.md).

## Licencia y créditos

- **Código:** [MIT](LICENSE).
- **Datos curados:** [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.es).
- Datos numéricos de armas y escudos de [Elden Ring Weapon Calculator](https://github.com/ThomasJClark/elden-ring-weapon-calculator) (MIT).
- Posiciones del mapa y casillas de imagen: [elden-ring-compass](https://github.com/EthanShoeDev/elden-ring-compass), extraídas de los ficheros del juego.
- Mapa dibujado con [Leaflet](https://leafletjs.com/) (BSD-2).
- **Imágenes del juego** (`public/media/game/`): propiedad de FromSoftware / Bandai Namco, fuera de las licencias anteriores. Ver [LICENSE-IMAGES.md](LICENSE-IMAGES.md).
- Referencia de la comunidad: [Elden Ring Wiki en wiki.gg](https://eldenring.wiki.gg/) (CC BY-SA 4.0).

*ELDEN RING* es una marca de FromSoftware, Inc. / Bandai Namco Entertainment Inc. Este proyecto no está afiliado a ninguna de ellas ni cuenta con su respaldo.

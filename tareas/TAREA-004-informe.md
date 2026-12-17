# Informe TAREA-004 · Bosses, NPC y misiones de Necrolimbo, Colina Tormentosa, Península del Llanto y Velo Tormentoso

Fecha: 2026-12-17. Fuente única: eldenring.wiki.gg (una página cada vez). Fextralife no se ha consultado. Todo el texto está redactado con palabras propias.

## Resumen

| Fichero | Antes | Ahora | Añadidos |
| --- | --- | --- | --- |
| `bosses.yaml` | 2 | 32 | 30 (y `margit` y `godrick` completados) |
| `npcs.yaml` | 0 | 17 | 17 |
| `quest-steps.yaml` | 0 | 39 | 39 |
| `events.yaml` | 1 | 2 | 1 (`melina-accord-accepted`; `roundtable-hold-reached` completado) |
| `key-items.yaml` | 1 | 3 | 2 (`spectral-steed-whistle`, `chrysalids-memento`) |

Bosses por zona: `limgrave-west` 12, `limgrave-east` 4, `stormhill` 6 (con Margit), `stormveil-castle` 1 (Godrick), `weeping-peninsula-overworld` 10.

### Decisiones de modelado

- **Lista de bosses**: la de la página *Enemies/Bosses* de wiki.gg. En Velo Tormentoso wiki.gg solo cuenta a Godrick (y a Margit en la puerta): el Espíritu de árbol ulcerado, el Vástago injertado y el Caballero del Crisol del castillo son «enemigos», así que no se han añadido.
- **Cambios respecto a la lista de partida de la tarea**: la Erdtree Burial Watchdog de las Stormfoot Catacombs va en `limgrave-west` (wiki.gg la agrupa en Necrolimbo y dice «al pie de la Colina Tormentosa, al noroeste de la Iglesia de Elleh»), no en `stormhill`. El boss de Patches tiene id `patches-murkwater-cave`, porque `patches` es el id del NPC (los ids son únicos en todo el proyecto).
- **`margit.mandatory` pasa de `true` a `false`** con VERIFICAR: wiki.gg no dice que sea obligatorio y el castillo figura como opcional. Niveles de Margit y Godrick: el rango de su zona (antes eran ilustrativos).
- **Mesa Redonda**: los pasos que ocurren allí no llevan `zone` ni `region` (no es una zona del mapa; en los datos es el evento `roundtable-hold-reached`).
- **Pasos opcionales**: un paso opcional no se pone en `requires` del siguiente si wiki.gg no lo exige (p. ej. `rogier-tell-godrick-defeated` no requiere `rogier-meet-stormveil`; `varre-meet-two-fingers` no requiere `varre-meet-first-step`).
- **Misión que depende de otro NPC**: el primer paso de Edgar (`edgar-talk-after-misbegotten`) requiere el paso de Irina `irina-give-letter-to-edgar` y la derrota del Engendro leonino. La misión de Nepheli falla si muere Gostoc (`failsIf` de `nepheli` con `type: npc, npc: gostoc, state: dead`).
- **«O» real**: `roderika-arrive-roundtable` usa un subgrupo `any`, porque Roderika llega a la Mesa Redonda tanto si le das el recuerdo como si se marcha sola (Godrick vencido o Liurnia alcanzada). `roundtable-hold-reached` usa `mode: any` (Margit, Liurnia o Caelid).
- **Liurnia alcanzada** = cualquiera de `liurnia-south`, `liurnia-east`, `liurnia-west` (descansar en un lugar de gracia de Liurnia).
- **`failsIf`**: solo donde wiki.gg lo dice claramente: `irina` (matarla), `nepheli` (muerte de Gostoc), `yura` (viajar a las Cumbres de los Gigantes).
- Los nombres de lugares sin traducción española confirmada se dejan en inglés dentro de `notes.es` (p. ej. «En las Stormfoot Catacombs.»).

## Todo lo marcado VERIFICAR

### Nombres en español (`VERIFICAR nombre ES.`)

Ninguno de estos nombres se ha podido confirmar con wiki.gg (no tiene versión española). Se ha puesto el mejor candidato.

| Fichero | Ids |
| --- | --- |
| `bosses.yaml` (al final de `notes.es`) | `grafted-scion-chapel-of-anticipation`, `soldier-of-godrick`, `tree-sentinel-limgrave`, `flying-dragon-agheel`, `nights-cavalry-limgrave`, `erdtree-burial-watchdog-stormfoot`, `ulcerated-tree-spirit-fringefolk`, `beastman-of-farum-azula-groveside`, `demi-human-chiefs-coastal-cave`, `grave-warden-duelist-murkwater`, `stonedigger-troll-limgrave-tunnels`, `tibia-mariner-summonwater`, `mad-pumpkin-head-waypoint`, `bloodhound-knight-darriwil`, `guardian-golem-highroad`, `crucible-knight-stormhill-evergaol`, `deathbird-stormhill`, `bell-bearing-hunter-warmasters-shack`, `black-knife-assassin-deathtouched`, `leonine-misbegotten`, `erdtree-avatar-weeping-peninsula`, `ancient-hero-of-zamor-weeping-evergaol`, `nights-cavalry-weeping-peninsula`, `deathbird-weeping-peninsula`, `erdtree-burial-watchdog-impalers`, `cemetery-shade-tombsward`, `runebear-earthbore`, `miranda-the-blighted-bloom-tombsward`, `scaly-misbegotten` |
| `key-items.yaml` (en `notes.es`) | `spectral-steed-whistle`, `chrysalids-memento` |
| `npcs.yaml` (comentario `# VERIFICAR nombre ES`, el esquema de NPC no tiene `notes`) | `bernahl`, `varre`, `boc`, `sellen`, `blaidd`, `yura`, `ranni`, `d-hunter-of-the-dead`, `alexander`, `gostoc`, `rogier`, `irina`, `edgar` |
| `events.yaml` | `melina-accord-accepted`: el nombre es descriptivo, no del juego. |

### Datos

| Fichero | Id | Qué hay que comprobar | Fuente consultada |
| --- | --- | --- | --- |
| `bosses.yaml` | `margit` | Si es obligatorio. Se ha puesto `false`: wiki.gg no lo dice y el castillo figura como opcional. Además, el combate no ocurre si Morgott ya está derrotado: falta un `lostIf` con Morgott cuando exista en los datos. | Margit,_the_Fell_Omen; Stormveil_Castle |
| `bosses.yaml` | `grave-warden-duelist-murkwater` | Zona: wiki.gg solo dice «en un barranco de Necrolimbo». Puesto en `limgrave-west`. | Murkwater_Catacombs |
| `bosses.yaml` | `bloodhound-knight-darriwil` | Zona: wiki.gg solo dice «colina del sur de Necrolimbo». Puesto en `limgrave-east`. | Forlorn_Hound_Evergaol |
| `bosses.yaml` | `guardian-golem-highroad` | Zona: wiki.gg solo dice «junto a la desembocadura norte de un río». Puesto en `limgrave-east`. | Highroad_Cave |
| `bosses.yaml` | `miranda-the-blighted-bloom-tombsward` | Nombre EN: *Enemies/Bosses* y *Tombsward Cave* la llaman así, pero la página de Miranda dice que ese nombre era el del boss de esta cueva en una versión anterior y la dedica al de Perfumer's Grotto. `wikiUrl` apunta a Tombsward_Cave. | Enemies/Bosses; Tombsward_Cave; Miranda_the_Blighted_Bloom |
| `events.yaml` | `roundtable-hold-reached` | (1) Si hace falta haber aceptado antes la oferta de Melina (no se ha puesto). (2) Basta con *enfrentarse* a Margit, aunque se pierda; solo se puede comprobar «derrotado». (3) Si valen otras zonas de Liurnia o Caelid además de `liurnia-south` y `caelid-south`. | Roundtable_Hold; Melina |
| `quest-steps.yaml` | `blaidd-reward-after-darriwil` | Si la recompensa exige haber invocado a Blaidd o basta con vencer a Darriwil. | Blaidd_the_Half-Wolf |
| `quest-steps.yaml` | `ranni-meet-church-of-elleh` | Si Renna solo aparece de noche (wiki.gg no lo dice). | Ranni_the_Witch |
| `quest-steps.yaml` | `gostoc-talk-after-godrick` | En qué sala aparece tras Godrick. | Gatekeeper_Gostoc |
| `quest-steps.yaml` | `nepheli-get-arsenal-charm` | Si Nepheli solo aparece en la Mesa Redonda tras vencer a Godrick (no se ha puesto como requisito). | Nepheli_Loux |
| `quest-steps.yaml` | `irina-give-letter-to-edgar` | Qué ocurre si se vence al Engendro leonino antes de entregar la carta (wiki.gg lo desaconseja sin decir la consecuencia); no hay `lostIf` por ello. | Irina; Castellan_Edgar |

### No anotado en `notes` pero pendiente de decidir

- `npcs.yaml` → `yura.failsIf`: wiki.gg dice «viajar a las Cumbres de los Gigantes». Se ha usado `mountaintops-of-the-giants`; hay que ver si `forbidden-lands` (misma región en nuestros datos) también cuenta.
- `npcs.yaml` → `irina.failsIf`: `dead` significa «la mata el jugador». Irina muere también en la historia; si el jugador marca esa muerte como estado del NPC, la web dirá que la misión ha fallado.
- `failsIf` no puesto (wiki.gg no da condiciones de fallo claras): `bernahl`, `varre`, `kenneth-haight`, `boc`, `sellen`, `patches`, `blaidd`, `ranni`, `d-hunter-of-the-dead`, `alexander`, `roderika`, `gostoc`, `rogier`, `edgar`. En muchas páginas hay diálogos de «si lo atacas» o «muerte», pero no dicen que la misión falle.
- `rogier-meet-stormveil`: Rogier desaparece del castillo si matas al Espíritu de árbol ulcerado de los sótanos antes que a Godrick. No se puede modelar: ese espíritu no es un boss en wiki.gg ni en los datos. Está explicado en las notas.
- Llaves de espada de piedra (Fringefolk Hero's Grave, Weeping Evergaol) e Imbued Sword Key: son consumibles, no objetos clave; solo se mencionan en `notes`.

## NPC cuya misión sigue en otras regiones

Cada uno lleva en `notes` de su último paso escrito «La misión continúa en …; pendiente de añadir.».

| NPC | Último paso escrito | Sigue en |
| --- | --- | --- |
| `bernahl` | `bernahl-meet-warmasters-shack` | Meseta de Altus (Volcano Manor) |
| `varre` | `varre-meet-two-fingers` | Liurnia (Rose Church) |
| `kenneth-haight` | `kenneth-talk-at-fort-haight` | Velo Tormentoso, tras completar la misión de Nepheli (que pasa por Liurnia y requiere a Morgott) |
| `boc` | `boc-give-sewing-needle` | Liurnia |
| `sellen` | `sellen-become-apprentice` | Meseta de Altus (Mt. Gelmir); luego vuelve a Waypoint Ruins y pasa por Witchbane Ruins (Península del Llanto) |
| `patches` | `patches-spare-murkwater` | Liurnia |
| `blaidd` | `blaidd-reward-after-darriwil` | Liurnia (Ranni's Rise) |
| `yura` | `yura-help-against-nerijus` | Liurnia |
| `ranni` | `ranni-meet-church-of-elleh` | Liurnia (Ranni's Rise) |
| `d-hunter-of-the-dead` | `d-accept-gurranq-introduction` | Gurranq; más tarde en la Mesa Redonda, ligado a la misión de Fia |
| `alexander` | `alexander-free-from-hole` | Gael Tunnel y Caelid |
| `roderika` | `roderika-become-spirit-tuner` | Mesa Redonda tras quemar el Árbol Áureo (faltan el evento y Maliketh en los datos) |
| `gostoc` | `gostoc-talk-after-godrick` | Salón del trono de Velo Tormentoso, al terminar la misión de Nepheli |
| `nepheli` | `nepheli-get-arsenal-charm` | Liurnia (Village of the Albinaurics, Four Belfries) |
| `rogier` | `rogier-ask-fia-about-knifeprint` | Liurnia (Black Knife Catacombs, Ranni's Rise) |
| `edgar` | `edgar-find-irina` | Liurnia (Revenger's Shack) |

`irina` termina en la Península (su último paso es la entrega de la carta).

### NPC no añadidos

- **Witch-Hunter Jerren**: wiki.gg lo lista en la Península del Llanto, pero allí solo aparece en Witchbane Ruins dentro de la misión de Sellen, que requiere pasos de otras regiones. Su misión propia empieza en Caelid.
- **Fia, Brother Corhyn, Knight Diallos, Sir Gideon Ofnir, Hewg, Enia**: su misión empieza en la Mesa Redonda, que no es una de las cinco zonas. Hewg, Enia y Fia aparecen solo dentro de pasos de Roderika, Varré y Rogier.
- **Melina, Kalé, Finger Reading Crone, mercaderes, invasores (Nerijus, Anastasia, Henricus)**: sin misión propia en estas zonas. Lo de Melina es el evento `melina-accord-accepted`.

## Páginas de wiki.gg consultadas

https://eldenring.wiki.gg/wiki/Limgrave
https://eldenring.wiki.gg/wiki/Bosses
https://eldenring.wiki.gg/wiki/Enemies/Bosses
https://eldenring.wiki.gg/wiki/Stormveil_Castle
https://eldenring.wiki.gg/wiki/Stormhill
https://eldenring.wiki.gg/wiki/Weeping_Peninsula
https://eldenring.wiki.gg/wiki/Roundtable_Hold
https://eldenring.wiki.gg/wiki/Melina
https://eldenring.wiki.gg/wiki/Margit,_the_Fell_Omen
https://eldenring.wiki.gg/wiki/Godrick_the_Grafted
https://eldenring.wiki.gg/wiki/Grafted_Scion
https://eldenring.wiki.gg/wiki/Ulcerated_Tree_Spirit
https://eldenring.wiki.gg/wiki/Soldier_of_Godrick
https://eldenring.wiki.gg/wiki/Tree_Sentinel
https://eldenring.wiki.gg/wiki/Flying_Dragon_Agheel
https://eldenring.wiki.gg/wiki/Tibia_Mariner
https://eldenring.wiki.gg/wiki/Mad_Pumpkin_Head
https://eldenring.wiki.gg/wiki/Bloodhound_Knight_Darriwil
https://eldenring.wiki.gg/wiki/Night%27s_Cavalry
https://eldenring.wiki.gg/wiki/Deathbird
https://eldenring.wiki.gg/wiki/Bell_Bearing_Hunter
https://eldenring.wiki.gg/wiki/Crucible_Knight
https://eldenring.wiki.gg/wiki/Erdtree_Burial_Watchdog
https://eldenring.wiki.gg/wiki/Grave_Warden_Duelist
https://eldenring.wiki.gg/wiki/Beastman_of_Farum_Azula
https://eldenring.wiki.gg/wiki/Demi-Human_Chief
https://eldenring.wiki.gg/wiki/Guardian_Golem
https://eldenring.wiki.gg/wiki/Stonedigger_Troll
https://eldenring.wiki.gg/wiki/Leonine_Misbegotten
https://eldenring.wiki.gg/wiki/Erdtree_Avatar
https://eldenring.wiki.gg/wiki/Ancient_Hero_of_Zamor
https://eldenring.wiki.gg/wiki/Cemetery_Shade
https://eldenring.wiki.gg/wiki/Runebear
https://eldenring.wiki.gg/wiki/Miranda_the_Blighted_Bloom
https://eldenring.wiki.gg/wiki/Scaly_Misbegotten
https://eldenring.wiki.gg/wiki/Black_Knife_Assassin
https://eldenring.wiki.gg/wiki/Limgrave_Tunnels
https://eldenring.wiki.gg/wiki/Groveside_Cave
https://eldenring.wiki.gg/wiki/Highroad_Cave
https://eldenring.wiki.gg/wiki/Murkwater_Catacombs
https://eldenring.wiki.gg/wiki/Forlorn_Hound_Evergaol
https://eldenring.wiki.gg/wiki/Stormhill_Evergaol
https://eldenring.wiki.gg/wiki/Stormfoot_Catacombs
https://eldenring.wiki.gg/wiki/Fringefolk_Hero%27s_Grave
https://eldenring.wiki.gg/wiki/Tombsward_Cave
https://eldenring.wiki.gg/wiki/Patches
https://eldenring.wiki.gg/wiki/White_Mask_Varr%C3%A9
https://eldenring.wiki.gg/wiki/Kenneth_Haight
https://eldenring.wiki.gg/wiki/Boc_the_Seamster
https://eldenring.wiki.gg/wiki/Sorceress_Sellen
https://eldenring.wiki.gg/wiki/Roderika
https://eldenring.wiki.gg/wiki/Iron_Fist_Alexander
https://eldenring.wiki.gg/wiki/Blaidd_the_Half-Wolf
https://eldenring.wiki.gg/wiki/Bloody_Finger_Hunter_Yura
https://eldenring.wiki.gg/wiki/D,_Hunter_of_the_Dead
https://eldenring.wiki.gg/wiki/Irina
https://eldenring.wiki.gg/wiki/Castellan_Edgar
https://eldenring.wiki.gg/wiki/Gatekeeper_Gostoc
https://eldenring.wiki.gg/wiki/Nepheli_Loux
https://eldenring.wiki.gg/wiki/Sorcerer_Rogier
https://eldenring.wiki.gg/wiki/Ranni_the_Witch
https://eldenring.wiki.gg/wiki/Knight_Bernahl
https://eldenring.wiki.gg/wiki/Spectral_Steed_Whistle (solo para comprobar el enlace)
https://eldenring.wiki.gg/wiki/Godrick%27s_Great_Rune (solo para comprobar el enlace)

# Procedencia de los datos generados

`weapons.json` y `shields.json` se generan con `npm run data:import` a partir de
`public/regulation-vanilla-v1.17.js` de Elden Ring Weapon Calculator
(https://github.com/ThomasJClark/elden-ring-weapon-calculator, commit 3539d87).
No se editan a mano.

Los nombres en español (`name.es`) son los textos oficiales del juego (`WeaponName.fmg`, juego base),
tomados del volcado https://github.com/elden-ring-data/msg (commit 4bbba47). Son propiedad de
FromSoftware / Bandai Namco; se usan solo como nombres de los objetos.

Los objetos del DLC y de algunos parches no están en ese volcado: sus nombres en español salen de
`scripts/lib/names-es-extra.ts` (listados de eliteguias.com, una sola fuente, pendientes de contrastar
con el juego). Los cinco dudosos se dejan en inglés.

Qué hechizos potencia cada catalizador (`boosts`) sale de las columnas `spEffectMsgId0-2` de
`EquipParamWeapon` (regulación 1.17.3, exportado con Smithbox), tomado de
https://github.com/pwalk0119/tarnishedbot (commit 14f0744, `data/processed/EquipParamWeapon.csv`).
Los 22 resultados coinciden con eldenring.wiki.gg. Los textos que se muestran están en `data/i18n`.

`sorceries.json` e `incantations.json` salen del mismo volcado (`EquipParamGoods.csv` y `Magic.csv`):
requisitos, PF, huecos y familia (`groups`, por `subCategory1/2`). Nombres: `GoodsName.fmg` del juego
(inglés y español del juego base; los del DLC, en inglés de Smithbox). La lista coincide con las
categorías Sorceries (84) e Incantations (129) de eldenring.wiki.gg.

`ashes-of-war.json` (116 cenizas de guerra) sale de `EquipParamGem.csv` y `SwordArtsParam.csv` (mismo
commit 14f0744): afinidad (`defaultWepAttr`), PF y tipos de arma (`canMountWep_*`). Qué armas admiten
cenizas (`takesAsh`) es `EquipParamWeapon.gemMountType = 2`. Nombres: `GemName.fmg` (juego base; los
del DLC, en inglés de Smithbox). No se ha podido confirmar que Spinning Weapon se pueda poner en
báculos, así que `canMountWep_Staff` no se importa.

`collectibles.json` (41 Semillas Doradas y 12 Lágrimas Sagradas) sale de los mismos lotes y posiciones
que las ubicaciones; la zona se calcula con los bosses de `data/curated`. Recuento y exclusiones en
`DOCUMENTATION.md` §3.5.

`graces.json`, `boss-markers.json`, `item-locations.json` y `map-tiles.json` se generan con
`npm run data:locations` y `npm run data:tiles` a partir de
https://github.com/EthanShoeDev/elden-ring-compass (commit 43ea226), combinado con los parámetros y
textos del juego ya citados (commits 14f0744 y 4bbba47). Ese repositorio no indica licencia. Las
casillas del mapa (`public/media/game/map/`) son imágenes del juego y se rigen por
`LICENSE-IMAGES.md`.

Licencia de Elden Ring Weapon Calculator:

```
Copyright (c) 2022 Tom Clark <tom@tclark.io>

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

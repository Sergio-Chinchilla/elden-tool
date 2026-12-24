# Informe de TAREA-022

Datos de progresión de Liurnia en adelante: 130 bosses, 5 eventos, 28 objetos clave, 21 NPC, 171 pasos de misión y 6 finales nuevos; 13 zonas con condiciones de acceso o de pérdida.

Comprobado con el motor: los seis finales se completan desde una partida vacía sin bloquearse.

## Marcado VERIFICAR

| Id | Fichero | Qué |
| --- | --- | --- |
| `red-wolf-of-radagon` | bosses | si es imprescindible vencerlo para llegar a Rennala (no se ha puesto como requisito). |
| `death-rite-bird-mountaintops` | bosses | zona (Picos o Campo sacroníveo): el marcador cae junto a la Cueva del Desolado. |
| `frenzied-flame-received` | events | si además hace falta haber vencido a Morgott. |
| `frenzied-flame-removed` | events | que haga falta haber vencido antes a Placidusax. |
| `fia-receive-weathered-dagger` | quest-steps | si exige que el festival esté anunciado. |
| `goldmask-reveal-radagon` | quest-steps | punto de no retorno (la página de la misión no lo señala). |
| `corhyn-offer-tonic` | quest-steps | nombre ES del tónico y del lugar. |
| `boggart-buy-ryas-necklace` | quest-steps | condición exacta de pérdida. |
| `dung-eater-free-from-gaol` | quest-steps | si la capital cinérea impide hacerlo. |
| `dung-eater-defeat-invasion` | quest-steps | nombre ES de la espada. |
| `boggart-loot-body` | quest-steps | nombre ES de Boggart. |
| `blaidd-visit-evergaol` | quest-steps | en qué momento aparece allí (se supone después de entregar la hoja a Ranni). |
| `sellen-receive-primal-glintstone` | quest-steps | si hace falta haber encontrado antes a Lusat. |
| `rogier-question-ranni` | quest-steps | qué ocurre si ya servías a Ranni. |
| `d-give-armor-to-devin` | quest-steps | lugar exacto (se cree en Nokron, junto al acueducto de Siofra). |
| `boc-answer-wish` | quest-steps | se da por perdido si la capital queda en ceniza. |
| `edgar-defeat-revenger` | quest-steps | si exige haber hablado antes con él junto a Irina. |
| `tanith-kill-juno` | quest-steps | si exige haber hecho los dos encargos anteriores. |
| `patches-kill-tragoth` | quest-steps | si Rykard también cierra este paso. |
| `bernahl-invade-vargram` | quest-steps | si aún se puede tras vencer a Rykard. |
| `alexander-free-in-liurnia` | quest-steps | si exige haber vencido a Radahn. |
| `diallos-find-jarburg` | quest-steps | orden exacto entre los pasos de ambos. |

## Dudas sin marca en las notas

- `red-wolf-of-radagon`: no se exige para llegar a Rennala; la wiki no dice si es obligatorio.
- `morgott`, `maliketh` y `malenia` exigen al boss que les cierra el paso (Godfrey dorado, Dúo sacrodermo y Loretta). Es conocimiento del juego: las páginas leídas no lo dicen.
- Las pérdidas por `leyndell-turned-to-ash` de Máscara Dorada, Corhyn y Boc salen de que la capital desaparece; la wiki no las señala.
- La Gran Runa de los Nonatos cuenta para entrar en Leyndell según varias guías; wiki.gg no lo menciona.
- Muchas `wikiUrl` siguen el nombre del artículo y no se han abierto una a una. Una comprobación automática se detuvo casi al principio porque la wiki pidió ir más despacio (429).
- Las descripciones de lugar de algunas mazmorras vienen en parte de conocimiento del juego.

## Decisiones

- Los niveles son los de la zona.
- Elecciones excluyentes: donde solo hay una recompensa (Rya, Millicent) son un solo paso; Sellen y Jerren son dos misiones que se cierran entre sí.
- Los finales piden entrar en Leyndell, no dos portadores concretos: sirven dos Grandes Runas cualesquiera.
- La zona Dragonbarrow pasa a llamarse «Montedrago», su nombre en el juego.

## Posiciones del juego base sin curar

- `boss-1034500800` (Adula, dragón de piedra refulgente): mismo boss que otro marcador.
- `boss-1037510800` (Antigua dragona Lansseax): mismo boss que otro marcador.

## Páginas consultadas (eldenring.wiki.gg)

Academy_Glintstone_Key, Ainsel_River, Alecto,_Black_Knife_Ringleader, Altus_Plateau, Ancestor_Spirit, Ancient_Dragon_Lansseax, Astel,_Naturalborn_of_the_Void, Battlemage_Hugues, Black_Knifeprint, Blackguard_Big_Boggart, Blaidd_the_Half-Wolf, Bloody_Finger_Hunter_Yura, Boc_the_Seamster, Bosses, Brother_Corhyn, Capital_Outskirts, Carian_Inverted_Statue, Castellan_Edgar, Castellan_Jerren, Consecrated_Snowfield, Crumbling_Farum_Azula, Cursemark_of_Death, D,_Hunter_of_the_Dead, Dark_Moon_Ring, Death_Rite_Bird, Deeproot_Depths, Discarded_Palace_Key, Draconic_Tree_Sentinel, Dragonlord_Placidusax, Drawing-Room_Key, Dung_Eater, Elden_Beast, Endings, Enemies/Bosses, Fell_Twin, Fell_Twins, Fia, Fia's_Champions, Fingerslayer_Blade, Forbidden_Lands, Glintstone_Dragon_Adula, Goldmask, Grand_Lift_of_Dectus, Great_Rune_of_the_Unborn, Great_Runes, Gurranq,_Beast_Clergyman, Haligtree_Secret_Medallion_(Left), Hyetta, Iron_Fist_Alexander, Jar-Bairn, Knight_Bernahl, Knight_Diallos, Lake_of_Rot, Latenna, Leyndell,_Ashen_Capital, Leyndell,_Royal_Capital, Lichdragon_Fortissax, Melina, Millicent, Miquella's_Haligtree, Miquella's_Needle, Mohgwyn_Palace, Mountaintops_of_the_Giants, Mt._Gelmir, Nepheli_Loux, Nokron,_Eternal_City, Onyx_Lord, Patches, Preceptor_Seluvis, Ranni_the_Witch, Red_Wolf_of_Radagon, Redmane_Castle, Regal_Ancestor_Spirit, Rennala, Roderika, Rold_Medallion, Rya, Sage_Gowry, Seedbed_Curse, Sellia,_Town_of_Sorcery, Shabriri, Smithing_Master_Hewg, Sorcerer_Rogier, Sorceress_Sellen, Spiritcaller_Cave, Starscourge_Radahn, Subterranean_Shunning-Grounds, Tanith,_Volcano_Manor_Proprietress, Thops, Three_Fingers, Twinned_Set, Unalloyed_Gold_Needle, Unsightly_Catacombs, War_Counselor_Iji, Weathered_Dagger, White_Mask_Varré.

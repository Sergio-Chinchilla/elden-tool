/**
 * Importa la salida de erdb (https://github.com/EldenRingDatabase/erdb) y la normaliza
 * en data/generated/*.json según GeneratedItemSchema (src/model/catalog.ts).
 *
 * Pendiente de la fase 4. Pasos previstos:
 *   1. Generar con erdb los JSON de armas, escudos, hechizos, encantamientos y cenizas
 *      de guerra (fijando la versión del juego) y dejarlos en data/raw/ (ignorado por git).
 *   2. Convertir nombres a ids kebab-case en inglés estables y añadir el nombre en español.
 *   3. Extraer requisitos, escalado por afinidad, daño base, acumulación de estados,
 *      coste de PM y ranuras, y las curvas CalcCorrectGraph.
 *   4. Validar cada registro con GeneratedItemSchema antes de escribir.
 */
console.error("import-erdb: todavía no está implementado (fase 4 del plan de trabajo).");
process.exit(1);

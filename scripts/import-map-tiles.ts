/**
 * Descarga las casillas (teselas) del mapa en public/media/game/map/<mapa>/<zoom>/<fila>/<columna>.webp
 * y escribe data/generated/map-tiles.json con la lista de las que existen.
 *
 * Uso: npm run data:tiles  (solo hace falta una vez; las casillas se suben al repositorio)
 * Son imágenes del juego: ver LICENSE-IMAGES.md. Fuente: elden-ring-compass.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { MAP_SIZE, type MapId, type MapTiles } from "../src/model";
import { GENERATED_DIR, ROOT } from "./lib/data";

const COMMIT = "43ea2265e0fc4afdbba4443eb3c21d2eec8c0556";
const BASE = `https://raw.githubusercontent.com/EthanShoeDev/elden-ring-compass/${COMMIT}/packages/data/images/map-tiles`;
const SOURCES: [MapId, string][] = [
  ["surface", "M00"],
  ["underground", "M01"],
  ["shadow", "M10"],
];
/** La resolución completa es el zoom 6; con el 5 (2 m por píxel) el repositorio crece 13 MB en vez de 45. */
const MAX_ZOOM = 5;
const TILE = 256;
const PARALLEL = 16;
const OUT = join(ROOT, "public", "media", "game", "map");

async function main() {
  const jobs: { map: MapId; tile: string; url: string }[] = [];
  for (const [map, source] of SOURCES) {
    for (let zoom = 0; zoom <= MAX_ZOOM; zoom++) {
      const side = Math.ceil(MAP_SIZE / 2 ** (6 - zoom) / TILE);
      for (let row = 0; row < side; row++)
        for (let column = 0; column < side; column++) {
          const tile = `${zoom}/${row}/${column}`;
          jobs.push({ map, tile, url: `${BASE}/${source}/base/${tile}.webp` });
        }
    }
  }

  const found = new Set<string>();
  let next = 0;
  let downloaded = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const { map, tile, url } = jobs[next++]!;
      const path = join(OUT, map, `${tile}.webp`);
      if (!existsSync(path)) {
        const response = await fetch(url);
        if (response.status === 404) continue; // océano vacío: esa casilla no existe
        if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, Buffer.from(await response.arrayBuffer()));
        downloaded++;
      }
      if (readFileSync(path).length > 0) found.add(`${map}:${tile}`);
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, worker));

  const index: MapTiles[] = SOURCES.map(([map]) => ({
    id: map,
    tiles: jobs.filter((j) => j.map === map && found.has(`${map}:${j.tile}`)).map((j) => j.tile),
  }));
  writeFileSync(
    join(GENERATED_DIR, "map-tiles.json"),
    `[\n${index.map((m) => JSON.stringify(m)).join(",\n")}\n]\n`,
  );
  console.log(`✔ ${downloaded} casillas descargadas`);
  for (const m of index) console.log(`  ${m.id}: ${m.tiles.length} casillas`);
}

main().catch((e: unknown) => {
  console.error(`✖ ${(e as Error).message}`);
  process.exit(1);
});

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

import { DataManifestSchema, MapDataSchema, type MapData } from "../model";

let cached: Promise<MapData> | undefined;

async function download(): Promise<MapData> {
  const base = `${import.meta.env.BASE_URL}data/`;
  const get = async (file: string): Promise<unknown> => {
    const response = await fetch(base + file);
    if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
    return response.json();
  };
  const manifest = DataManifestSchema.parse(await get("manifest.json"));
  return MapDataSchema.parse(await get(manifest.files.map));
}

/** Descarga los datos del mapa la primera vez que hacen falta; después devuelve los mismos. */
export function loadMapData(): Promise<MapData> {
  cached ??= download().catch((error: unknown) => {
    cached = undefined; // si falla, la próxima vez se vuelve a intentar
    throw error;
  });
  return cached;
}

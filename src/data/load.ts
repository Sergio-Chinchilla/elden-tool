import { z } from "zod";
import {
  CatalogItemSchema,
  DataManifestSchema,
  EndingSchema,
  NpcSchema,
  PresetBuildSchema,
  ProgressNodeSchema,
  RegionSchema,
  TagSchema,
  type CatalogItem,
  type Ending,
  type Npc,
  type PresetBuild,
  type ProgressNode,
  type Region,
  type Tag,
} from "../model";

export interface GameData {
  dataVersion: string;
  regions: Region[];
  nodes: ProgressNode[];
  npcs: Npc[];
  endings: Ending[];
  tags: Tag[];
  items: CatalogItem[];
  builds: PresetBuild[];
}

const baseUrl = `${import.meta.env.BASE_URL}data/`;

async function fetchJson<S extends z.ZodType>(file: string, schema: S): Promise<z.infer<S>> {
  const response = await fetch(baseUrl + file);
  if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
  return schema.parse(await response.json());
}

/** Descarga public/data (manifest + una petición por colección, en paralelo). */
export async function loadGameData(): Promise<GameData> {
  const manifest = await fetchJson("manifest.json", DataManifestSchema);
  const f = manifest.files;
  const [regions, nodes, npcs, endings, tags, items, builds] = await Promise.all([
    fetchJson(f.regions, z.array(RegionSchema)),
    fetchJson(f.nodes, z.array(ProgressNodeSchema)),
    fetchJson(f.npcs, z.array(NpcSchema)),
    fetchJson(f.endings, z.array(EndingSchema)),
    fetchJson(f.tags, z.array(TagSchema)),
    fetchJson(f.items, z.array(CatalogItemSchema)),
    fetchJson(f.builds, z.array(PresetBuildSchema)),
  ]);
  return { dataVersion: manifest.dataVersion, regions, nodes, npcs, endings, tags, items, builds };
}

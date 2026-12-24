import { z } from "zod";

/** public/data/manifest.json: qué fichero (con hash) contiene cada colección. */
export const DataManifestSchema = z.object({
  dataVersion: z.string(),
  files: z.object({
    regions: z.string(),
    nodes: z.string(),
    npcs: z.string(),
    endings: z.string(),
    tags: z.string(),
    items: z.string(),
    builds: z.string(),
    map: z.string(),
  }),
});
export type DataManifest = z.infer<typeof DataManifestSchema>;

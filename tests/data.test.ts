import { describe, expect, it } from "vitest";
import { checkIntegrity } from "../src/model";
import { loadCurated, loadGenerated } from "../scripts/lib/data";

describe("datos del repositorio", () => {
  it("cumplen los esquemas y la integridad referencial", () => {
    const curated = loadCurated();
    const generated = loadGenerated();
    expect([...curated.errors, ...generated.errors]).toEqual([]);
    expect(checkIntegrity(curated.data, generated.data)).toEqual([]);
  });
});

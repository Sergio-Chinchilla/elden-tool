import { describe, expect, it } from "vitest";
import { stripEditorNotes } from "../scripts/lib/editor-notes";

describe("stripEditorNotes", () => {
  it("corta las notas desde «VERIFICAR» hasta el final, también en listas y objetos anidados", () => {
    const data = [
      { id: "a", notes: { es: "Al final de la cueva. VERIFICAR nombre ES.", en: "End of the cave." } },
      { id: "b", acquisition: { description: { es: "En un cofre. VERIFICAR: cuál.", en: "In a chest." } } },
    ];
    expect(stripEditorNotes(data)).toEqual([
      { id: "a", notes: { es: "Al final de la cueva.", en: "End of the cave." } },
      { id: "b", acquisition: { description: { es: "En un cofre.", en: "In a chest." } } },
    ]);
    expect(data[0]!.notes!.es).toContain("VERIFICAR");
  });

  it("quita el campo si el texto queda vacío", () => {
    expect(stripEditorNotes({ id: "a", notes: { es: "VERIFICAR zona.", en: "VERIFICAR" } })).toEqual({
      id: "a",
    });
  });

  it("conserva una descripción que se quedaría vacía, porque el esquema la exige", () => {
    const data = { description: { es: "VERIFICAR", en: "In a chest." } };
    expect(stripEditorNotes(data)).toEqual(data);
  });

  it("quita solo el catalán, que es opcional, si es lo único que queda vacío", () => {
    expect(stripEditorNotes({ notes: { es: "Uno.", en: "One.", ca: "VERIFICAR" } })).toEqual({
      notes: { es: "Uno.", en: "One." },
    });
  });

  it("no toca otros campos", () => {
    const data = { name: { es: "VERIFICAR", en: "x" }, notes: undefined, level: [1, 2] };
    expect(stripEditorNotes(data)).toEqual(data);
  });
});

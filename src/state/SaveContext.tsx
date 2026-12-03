import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { SaveFile } from "../model";
import { createEmptySave, loadFromStorage, parseSave, saveToStorage } from "../storage/save";

interface SaveState {
  save: SaveFile;
  /** false si el navegador no deja guardar: la interfaz avisa de que hay que exportar. */
  storageAvailable: boolean;
  update: (change: (save: SaveFile) => SaveFile) => void;
  replace: (save: SaveFile) => void;
}

const SaveContext = createContext<SaveState | null>(null);
const DEBOUNCE_MS = 400;

function initialSave(dataVersion: string): SaveFile {
  const parsed = parseSave(loadFromStorage());
  return parsed.ok ? parsed.save : createEmptySave(dataVersion);
}

export function SaveProvider({ dataVersion, children }: { dataVersion: string; children: ReactNode }) {
  const [save, setSave] = useState(() => initialSave(dataVersion));
  const [storageAvailable, setStorageAvailable] = useState(true);
  const first = useRef(true);

  // Guardado automático con debounce (no se guarda en el primer render).
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const timer = setTimeout(() => setStorageAvailable(saveToStorage(save)), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [save]);

  const value: SaveState = {
    save,
    storageAvailable,
    update: (change) =>
      setSave((current) => ({ ...change(current), dataVersion, updatedAt: new Date().toISOString() })),
    replace: (next) => setSave(next),
  };
  return <SaveContext.Provider value={value}>{children}</SaveContext.Provider>;
}

export function useSave(): SaveState {
  const ctx = useContext(SaveContext);
  if (!ctx) throw new Error("useSave debe usarse dentro de <SaveProvider>");
  return ctx;
}

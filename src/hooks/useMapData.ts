import { useEffect, useState } from "react";
import { loadMapData } from "../data/loadMap";
import type { MapData } from "../model";

export type MapDataState = { status: "loading" } | { status: "error" } | { status: "ready"; data: MapData };

/** Datos del mapa para un componente: cargando, error o listos. */
export function useMapData(): MapDataState {
  const [state, setState] = useState<MapDataState>({ status: "loading" });
  useEffect(() => {
    let alive = true;
    loadMapData()
      .then((data) => alive && setState({ status: "ready", data }))
      .catch((error: unknown) => {
        console.error(error);
        if (alive) setState({ status: "error" });
      });
    return () => {
      alive = false;
    };
  }, []);
  return state;
}

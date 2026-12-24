/**
 * Piezas de Leaflet compartidas por el mapa grande y los fragmentos de las fichas.
 *
 * Coordenadas: los datos van en píxeles del mapa completo (10496 × 10496), que es el zoom 6.
 * Con CRS.Simple, en el zoom 0 una unidad es un píxel, así que se divide entre 2^6. La latitud
 * de Leaflet crece hacia arriba y la y de la imagen hacia abajo: por eso cambia de signo.
 */
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { GAME_IMAGES_ENABLED } from "../media";
import { MAP_SIZE, type MapData, type MapId } from "../model";

const FULL_ZOOM = 6;
const TILE_ZOOM = 5;
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 7;

export const toLatLng = (x: number, y: number): L.LatLng => L.latLng(-y / 2 ** FULL_ZOOM, x / 2 ** FULL_ZOOM);

export const MAP_BOUNDS = L.latLngBounds(toLatLng(0, MAP_SIZE), toLatLng(MAP_SIZE, 0));

/** Capa de imagen: solo pide las casillas que existen, para no llenar la consola de errores 404. */
export function tileLayer(data: MapData, map: MapId): L.TileLayer {
  const existing = new Set(GAME_IMAGES_ENABLED ? data.tiles.find((t) => t.id === map)?.tiles : []);
  const Tiles = L.TileLayer.extend({
    createTile(this: L.TileLayer, coords: L.Coords, done: L.DoneCallback) {
      if (!existing.has(`${coords.z}/${coords.y}/${coords.x}`)) {
        const empty = document.createElement("div");
        setTimeout(() => done(undefined, empty), 0);
        return empty;
      }
      return (
        L.TileLayer.prototype as unknown as {
          createTile(c: L.Coords, d: L.DoneCallback): HTMLElement;
        }
      ).createTile.call(this, coords, done);
    },
  }) as unknown as new (url: string, options: L.TileLayerOptions) => L.TileLayer;
  return new Tiles(`${import.meta.env.BASE_URL}media/game/map/${map}/{z}/{y}/{x}.webp`, {
    minZoom: 0,
    minNativeZoom: 0,
    maxNativeZoom: TILE_ZOOM,
    maxZoom: MAX_ZOOM,
    noWrap: true,
    bounds: MAP_BOUNDS,
  });
}

/** Colores de cada capa (mismos en la leyenda, el mapa y los fragmentos). Clases en styles.css. */
export const LAYER_COLORS: Record<string, string> = {
  weapon: "#ff7a5c",
  shield: "#6fb7ff",
  catalyst: "#c79bff",
  spell: "#5fe0c0",
  ash: "#b8e05f",
  upgrade: "#ffa726",
  boss: "#ff3d5a",
  grace: "#ffe27a",
};

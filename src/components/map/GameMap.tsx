import L from "leaflet";
import { useEffect, useRef } from "react";
import type { MapData, MapId } from "../../model";
import type { Pin } from "../../map/pins";
import { LAYER_COLORS, MAP_BOUNDS, MAX_ZOOM, MIN_ZOOM, tileLayer, toLatLng } from "../../map/leaflet";

interface Props {
  data: MapData;
  map: MapId;
  pins: Pin[];
  /** Pin marcado: el mapa se mueve hasta él y lo rodea con un anillo. */
  selected?: Pin;
  onSelect: (pin: Pin) => void;
  nameOf: (pin: Pin) => string;
  label: string;
}

/**
 * Mapa grande. Leaflet dibuja y mueve el mapa por su cuenta, fuera de React: cada `useEffect`
 * le pasa solo lo que ha cambiado (imagen, puntos o selección).
 */
export function GameMap({ data, map, pins, selected, onSelect, nameOf, label }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const leaflet = useRef<L.Map | null>(null);
  const pinLayer = useRef<L.LayerGroup | null>(null);
  // Siempre la última versión de las funciones, sin volver a dibujar los puntos cuando cambian.
  const latest = useRef({ onSelect, nameOf });
  useEffect(() => {
    latest.current = { onSelect, nameOf };
  });

  // Crear el mapa al montar y destruirlo al salir de la página.
  useEffect(() => {
    const instance = L.map(container.current!, {
      crs: L.CRS.Simple,
      zoomSnap: 0.5,
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
      maxBounds: MAP_BOUNDS.pad(0.1),
      preferCanvas: true, // un solo lienzo para miles de puntos
      attributionControl: false,
    });
    instance.fitBounds(MAP_BOUNDS);
    pinLayer.current = L.layerGroup().addTo(instance);
    leaflet.current = instance;
    return () => {
      instance.remove();
      leaflet.current = null;
    };
  }, []);

  // Imagen de fondo del mapa elegido, encuadrada en la zona con lugares de gracia (sin tanto océano).
  useEffect(() => {
    const instance = leaflet.current!;
    const layer = tileLayer(data, map).addTo(instance);
    const land = data.graces.filter((g) => g.map === map).map((g) => toLatLng(g.x, g.y));
    instance.fitBounds(land.length > 0 ? L.latLngBounds(land) : MAP_BOUNDS, {
      padding: [20, 20],
      animate: false,
    });
    return () => {
      layer.remove();
    };
  }, [data, map]);

  // Puntos visibles.
  useEffect(() => {
    const instance = leaflet.current!;
    const group = pinLayer.current!;
    // De lejos, puntos pequeños para que no se tapen; de cerca, grandes para poder pulsarlos.
    const radiusOf = (pin: Pin) => {
      const size = pin.layer === "boss" ? 8 : pin.layer === "grace" ? 5 : 6;
      return size * Math.min(1.25, Math.max(0.5, instance.getZoom() / 5));
    };
    const drawn: [Pin, L.CircleMarker][] = [];
    group.clearLayers();
    // Las gracias primero: quedan debajo y no tapan lo demás.
    const ordered = [...pins].sort((a, b) => Number(b.layer === "grace") - Number(a.layer === "grace"));
    for (const pin of ordered) {
      const marker = L.circleMarker(toLatLng(pin.x, pin.y), {
        radius: radiusOf(pin),
        color: "#14110b",
        weight: 1.5,
        fillColor: LAYER_COLORS[pin.layer],
        fillOpacity: pin.defeated ? 0.35 : 0.95,
      })
        .bindTooltip(() => document.createTextNode(latest.current.nameOf(pin)) as unknown as HTMLElement)
        .on("click", () => latest.current.onSelect(pin))
        .addTo(group);
      drawn.push([pin, marker]);
    }
    const resize = () => drawn.forEach(([pin, marker]) => marker.setRadius(radiusOf(pin)));
    instance.on("zoomend", resize);
    return () => {
      instance.off("zoomend", resize);
    };
  }, [pins]);

  // Selección: anillo y desplazamiento.
  useEffect(() => {
    const instance = leaflet.current!;
    if (!selected || selected.map !== map) return;
    const at = toLatLng(selected.x, selected.y);
    const ring = L.circleMarker(at, {
      radius: 14,
      color: "#ffffff",
      weight: 3,
      fill: false,
      interactive: false,
    }).addTo(instance);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    instance.setView(at, Math.max(instance.getZoom(), 5), { animate: !still });
    return () => {
      ring.remove();
    };
  }, [selected, map]);

  return <div ref={container} className="game-map" role="application" aria-label={label} />;
}

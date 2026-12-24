import L from "leaflet";
import { useEffect, useRef } from "react";
import type { Grace, ItemPlace, MapData } from "../../model";
import { LAYER_COLORS, MAX_ZOOM, tileLayer, toLatLng } from "../../map/leaflet";

interface Props {
  data: MapData;
  place: ItemPlace;
  grace: Grace;
  itemName: string;
  graceName: string;
  /** Color del punto del objeto (el de su capa en el mapa grande). */
  color: string;
  label: string;
}

/** Texto puesto como nodo (no como HTML): un nombre nunca puede inyectar código. */
const textNode = (text: string) => {
  const span = document.createElement("span");
  span.textContent = text;
  return span;
};

/** Fragmento del mapa que siempre enseña el objeto y su gracia de referencia, con sus nombres. */
export function PlaceSnippet({ data, place, grace, itemName, graceName, color, label }: Props) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const instance = L.map(container.current!, {
      crs: L.CRS.Simple,
      maxZoom: MAX_ZOOM,
      attributionControl: false,
      // Con la rueda o un dedo se desplaza la página, no el mapa; quedan los botones + y −.
      scrollWheelZoom: false,
      dragging: !L.Browser.mobile,
    });
    tileLayer(data, place.map).addTo(instance);

    const target = toLatLng(place.x, place.y);
    const from = toLatLng(grace.x, grace.y);
    L.polyline([from, target], { color: "#ffffff", weight: 2, dashArray: "4 6", opacity: 0.85 }).addTo(
      instance,
    );
    // Etiquetas en vertical, centradas en su punto: la del punto más al norte (menor y) va arriba
    // y la otra abajo, para que no se pisen ni se corten por los lados en pantallas estrechas.
    const graceOnTop = grace.y <= place.y;
    const vertical = (onTop: boolean, gap: number): L.TooltipOptions => ({
      direction: onTop ? "top" : "bottom",
      offset: [0, onTop ? -gap : gap],
    });
    L.circleMarker(from, {
      radius: 7,
      color: "#14110b",
      weight: 2,
      fillColor: LAYER_COLORS.grace,
      fillOpacity: 1,
    })
      .bindTooltip(textNode(graceName), {
        permanent: true,
        ...vertical(graceOnTop, 8),
        className: "map-label map-label-grace",
      })
      .addTo(instance);
    L.circleMarker(target, { radius: 9, color: "#ffffff", weight: 2.5, fillColor: color, fillOpacity: 1 })
      .bindTooltip(textNode(itemName), {
        permanent: true,
        ...vertical(!graceOnTop, 10),
        className: "map-label",
      })
      .addTo(instance);

    // Encuadre: los dos puntos dentro, sin acercarse demasiado. El margen lateral cubre media etiqueta
    // (11rem de ancho máximo) y el vertical, la etiqueta que va encima o debajo del punto.
    instance.fitBounds(L.latLngBounds([from, target]), { padding: [100, 70], maxZoom: 5 });
    return () => {
      instance.remove();
    };
  }, [data, place, grace, itemName, graceName, color]);

  return <div ref={container} className="place-map" role="img" aria-label={label} />;
}

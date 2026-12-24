/**
 * Instrucciones para llegar a un sitio, a partir de la gracia de referencia.
 * Devuelve claves de traducción y parámetros; el componente las traduce.
 */
import type { MessageKey } from "../i18n/translate";
import type { ItemPlace } from "../model";

export interface Instruction {
  key: MessageKey;
  params: Record<string, string | number>;
}

/** Por debajo de esto no tiene sentido dar un rumbo. */
export const NEXT_TO = 25;

export interface PlaceTexts {
  graceName: string;
  /** Rumbo ya traducido («al nordeste»). */
  directionName: string;
  whoName?: string;
}

export function describePlace(place: ItemPlace, texts: PlaceTexts): Instruction[] {
  const steps: Instruction[] = [{ key: "place.start", params: { grace: texts.graceName } }];

  if (place.distance < NEXT_TO) steps.push({ key: "place.nextTo", params: {} });
  else {
    // Redondeo a 10 m: el mapa no da más precisión útil.
    const distance = Math.round(place.distance / 10) * 10;
    steps.push({ key: "place.walk", params: { distance, direction: texts.directionName } });
  }
  if (place.indoors) steps.push({ key: "place.indoors", params: {} });

  const who = texts.whoName;
  switch (place.source) {
    case "pickup":
      steps.push({ key: "place.pickup", params: {} });
      break;
    case "reward":
      steps.push(who ? { key: "place.rewardFrom", params: { who } } : { key: "place.reward", params: {} });
      break;
    case "remembrance":
      steps.push({ key: "place.remembrance", params: { who: who ?? "" } });
      break;
    case "shop":
      steps.push({ key: "place.shop", params: { who: who ?? "" } });
      break;
    case "drop": {
      const chance = Math.round((place.chance ?? 0) * 1000) / 10;
      steps.push(
        who ? { key: "place.dropFrom", params: { who, chance } } : { key: "place.drop", params: { chance } },
      );
      break;
    }
  }
  if (place.approx) steps.push({ key: "place.approx", params: {} });
  return steps;
}

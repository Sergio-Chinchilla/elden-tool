import type { MessageKey } from "./i18n";

/** Secciones de la guía: una sola lista para el menú, las rutas y las tarjetas de la portada. */
export const SECTIONS: { path: string; titleKey: MessageKey; descriptionKey: MessageKey }[] = [
  { path: "progress", titleKey: "nav.progress", descriptionKey: "section.progress" },
  { path: "route", titleKey: "nav.route", descriptionKey: "section.route" },
  { path: "bosses", titleKey: "nav.bosses", descriptionKey: "section.bosses" },
  { path: "map", titleKey: "nav.map", descriptionKey: "section.map" },
  { path: "endings", titleKey: "nav.endings", descriptionKey: "section.endings" },
  { path: "missables", titleKey: "nav.missables", descriptionKey: "section.missables" },
  { path: "weapons", titleKey: "nav.weapons", descriptionKey: "section.weapons" },
  { path: "spells", titleKey: "nav.spells", descriptionKey: "section.spells" },
  { path: "ashes", titleKey: "nav.ashes", descriptionKey: "section.ashes" },
  { path: "builds", titleKey: "nav.builds", descriptionKey: "section.builds" },
];

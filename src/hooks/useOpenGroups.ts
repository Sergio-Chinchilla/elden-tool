import { useState } from "react";
import { readOpen, writeOpen } from "../progress/openGroups";

/**
 * Qué grupos plegables están abiertos. Sin filtro, solo el primero con algo disponible, y se recuerda
 * lo que el usuario abre o cierra; con filtro (`filter` no vacío) se abren todos y no se recuerda nada.
 */
export function useOpenGroups(tab: string, filter: string, findFirst: () => string | undefined) {
  // El primero se fija al entrar, para que al marcar no se cierre solo el grupo en el que se trabaja.
  const [first, setFirst] = useState(() => ({ tab, id: findFirst() }));
  if (first.tab !== tab) setFirst({ tab, id: findFirst() });

  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const stateKey = (group: string) => `${tab}:${filter}:${group}`;
  const isOpen = (group: string) =>
    toggled[stateKey(group)] ?? (filter !== "" || (readOpen(tab, group) ?? group === first.id));
  const setOpen = (ids: string[], open: boolean) => {
    if (filter === "") ids.forEach((group) => writeOpen(tab, group, open));
    setToggled((t) => ({ ...t, ...Object.fromEntries(ids.map((group) => [stateKey(group), open])) }));
  };
  return { isOpen, setOpen };
}

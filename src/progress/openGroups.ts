/** Recuerdo de qué grupos ha abierto o cerrado el usuario, mientras dure la pestaña del navegador. */
const key = (tab: string, group: string) => `elden-tool:open:${tab}:${group}`;

export function readOpen(tab: string, group: string): boolean | undefined {
  try {
    const value = sessionStorage.getItem(key(tab, group));
    return value === null ? undefined : value === "1";
  } catch {
    return undefined;
  }
}

export function writeOpen(tab: string, group: string, open: boolean): void {
  try {
    sessionStorage.setItem(key(tab, group), open ? "1" : "0");
  } catch {
    // Sin almacenamiento (modo privado): no se recuerda y ya está.
  }
}

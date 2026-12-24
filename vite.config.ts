/// <reference types="vitest/config" />
import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

// La versión de la aplicación sale de package.json y se inyecta como constante global.
const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as {
  version: string;
};

/** Solo para probar el interruptor: compila como si GAME_IMAGES_ENABLED fuera false. */
const noGameImages = (): Plugin => ({
  name: "no-game-images",
  enforce: "pre",
  transform(code, id) {
    if (!id.replaceAll("\\", "/").endsWith("/src/media.ts")) return;
    const flag = /GAME_IMAGES_ENABLED = (true|false)/;
    if (!flag.test(code)) this.error("src/media.ts ya no declara GAME_IMAGES_ENABLED");
    return code.replace(flag, "GAME_IMAGES_ENABLED = false");
  },
});

export default defineConfig(({ mode }) => ({
  // GitHub Pages publica el sitio en /<nombre-del-repositorio>/
  base: "/elden-tool/",
  plugins: mode === "no-images" ? [noGameImages(), react()] : [react()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  test: {
    include: ["tests/**/*.test.ts", "src/**/*.test.ts"],
    environment: "node",
  },
}));

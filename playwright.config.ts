import { defineConfig, devices } from "@playwright/test";

/** Puerto propio de `vite preview`; el segundo sirve el build sin imágenes del juego. */
const PORT = 4173;
const NO_IMAGES_PORT = 4174;
const url = (port: number) => `http://localhost:${port}/elden-tool/`;
const preview = (port: number, outDir: string) => ({
  command: `npx vite preview --outDir ${outDir} --port ${port} --strictPort --bypass-lock`,
  url: url(port),
  reuseExistingServer: false,
});

const desktop = { ...devices["Desktop Chrome"], viewport: { width: 1300, height: 900 } };
const mobile = { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 }, hasTouch: true };

// Los dos builds los hace `npm run test:e2e` antes de llamar a Playwright.
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : [["list"]],
  use: { baseURL: url(PORT), trace: "retain-on-failure" },
  webServer: [preview(PORT, "dist"), preview(NO_IMAGES_PORT, "dist-no-images")],
  projects: [
    { name: "escritorio", use: desktop, testIgnore: "images-off.spec.ts" },
    { name: "movil", use: mobile, testIgnore: "images-off.spec.ts" },
    {
      name: "sin-imagenes",
      use: { ...desktop, baseURL: url(NO_IMAGES_PORT) },
      testMatch: "images-off.spec.ts",
    },
  ],
});

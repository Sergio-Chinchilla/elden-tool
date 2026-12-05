import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { APP_AUTHOR, APP_VERSION } from "../src/appInfo";
import { translate } from "../src/i18n/translate";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
  version: string;
};

describe("datos de la aplicación", () => {
  it("la versión es la de package.json", () => {
    expect(APP_VERSION).toBe(pkg.version);
  });

  it("el autor enlaza a su GitHub", () => {
    expect(APP_AUTHOR.url).toMatch(/^https:\/\/github\.com\//);
  });

  it("la línea de versión se traduce en los tres idiomas", () => {
    expect(translate("ca", "footer.version", { version: "1.2.3" })).toBe("Versió 1.2.3");
    expect(translate("es", "footer.version", { version: "1.2.3" })).toBe("Versión 1.2.3");
    expect(translate("en", "footer.version", { version: "1.2.3" })).toBe("Version 1.2.3");
  });
});

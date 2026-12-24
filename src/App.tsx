import { Suspense, lazy, useEffect, useState, type ReactElement } from "react";
import { HashRouter, Route, Routes } from "react-router-dom";
import { loadGameData, type GameData } from "./data/load";
import { I18nProvider, translate } from "./i18n";
import { DEFAULT_LANGUAGE } from "./model";
import { Layout } from "./components/Layout";
import { AshPage } from "./pages/AshPage";
import { AshesPage } from "./pages/AshesPage";
import { BossesPage } from "./pages/BossesPage";
import { ProgressPage } from "./pages/ProgressPage";
import { SpellPage } from "./pages/SpellPage";
import { SpellsPage } from "./pages/SpellsPage";
import { WeaponPage } from "./pages/WeaponPage";
import { WeaponsPage } from "./pages/WeaponsPage";
import { BuildsPage } from "./pages/BuildsPage";
import { EndingsPage } from "./pages/EndingsPage";
import { HomePage } from "./pages/HomePage";
import { MissablesPage } from "./pages/MissablesPage";
import { RoutePage } from "./pages/RoutePage";
import { PlaceholderPage } from "./pages/PlaceholderPage";
import { SECTIONS } from "./sections";
import { SettingsPage } from "./pages/SettingsPage";
import { GameDataContext } from "./state/GameDataContext";
import { MarkProvider } from "./state/MarkContext";
import { SaveProvider, useSave } from "./state/SaveContext";
import { SpoilerProvider } from "./state/SpoilerContext";

/** El mapa lleva Leaflet: se descarga solo al entrar en él. */
const MapPage = lazy(() => import("./pages/MapPage").then((m) => ({ default: m.MapPage })));

/** Secciones ya implementadas; el resto muestra «En construcción». */
const PAGES: Record<string, ReactElement> = {
  progress: <ProgressPage />,
  route: <RoutePage />,
  bosses: <BossesPage />,
  endings: <EndingsPage />,
  missables: <MissablesPage />,
  map: (
    <Suspense fallback={null}>
      <MapPage />
    </Suspense>
  ),
  weapons: <WeaponsPage />,
  spells: <SpellsPage />,
  ashes: <AshesPage />,
  builds: <BuildsPage />,
};

type LoadState = { status: "loading" } | { status: "error" } | { status: "ready"; data: GameData };

export function App() {
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    loadGameData()
      .then((data) => setState({ status: "ready", data }))
      .catch((error: unknown) => {
        console.error(error);
        setState({ status: "error" });
      });
  }, []);

  if (state.status !== "ready") {
    return (
      <main className="centered" aria-live="polite">
        {translate(DEFAULT_LANGUAGE, state.status === "loading" ? "common.loading" : "common.loadError")}
      </main>
    );
  }

  return (
    <GameDataContext.Provider value={state.data}>
      <SaveProvider dataVersion={state.data.dataVersion}>
        <LocalizedApp />
      </SaveProvider>
    </GameDataContext.Provider>
  );
}

function LocalizedApp() {
  const { save } = useSave();
  return (
    <I18nProvider language={save.settings.language}>
      <SpoilerProvider>
        <MarkProvider>
          <HashRouter>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<HomePage />} />
                {SECTIONS.map(({ path, titleKey, descriptionKey }) => (
                  <Route
                    key={path}
                    path={path}
                    element={
                      PAGES[path] ?? <PlaceholderPage titleKey={titleKey} descriptionKey={descriptionKey} />
                    }
                  />
                ))}
                <Route path="weapons/:id" element={<WeaponPage />} />
                <Route path="spells/:id" element={<SpellPage />} />
                <Route path="ashes/:id" element={<AshPage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="*" element={<HomePage />} />
              </Route>
            </Routes>
          </HashRouter>
        </MarkProvider>
      </SpoilerProvider>
    </I18nProvider>
  );
}

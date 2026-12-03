import { useEffect, useState } from "react";
import { HashRouter, Route, Routes } from "react-router-dom";
import { loadGameData, type GameData } from "./data/load";
import { I18nProvider, translate } from "./i18n";
import { DEFAULT_LANGUAGE } from "./model";
import { Layout } from "./components/Layout";
import { HomePage } from "./pages/HomePage";
import { PlaceholderPage } from "./pages/PlaceholderPage";
import { SettingsPage } from "./pages/SettingsPage";
import { GameDataContext } from "./state/GameDataContext";
import { SaveProvider, useSave } from "./state/SaveContext";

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
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="progress" element={<PlaceholderPage titleKey="nav.progress" />} />
            <Route path="route" element={<PlaceholderPage titleKey="nav.route" />} />
            <Route path="bosses" element={<PlaceholderPage titleKey="nav.bosses" />} />
            <Route path="endings" element={<PlaceholderPage titleKey="nav.endings" />} />
            <Route path="missables" element={<PlaceholderPage titleKey="nav.missables" />} />
            <Route path="builds" element={<PlaceholderPage titleKey="nav.builds" />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<HomePage />} />
          </Route>
        </Routes>
      </HashRouter>
    </I18nProvider>
  );
}

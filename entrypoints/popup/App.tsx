import { useEffect, useState } from "react";

import Header from "./components/Header";
import Navigation from "./components/Navigation";
import Footer from "./components/Footer";

import CapturePage from "./pages/CapturePage";
import ConsolePage from "./pages/ConsolePage";
import HistoryPage from "./pages/HistoryPage";
import SettingsPage from "./pages/SettingsPage";

import type { TabType, ThemeType, CaptureOptionsType } from "./types";
import NetworkPage from "./pages/NetworkPage";

const defaultOptions: CaptureOptionsType = {
  screenshot: true,
  consoleLogs: true,
  networkRequests: true,
  browserInfo: true,
};

function getInitialTheme(): ThemeType {
  return localStorage.getItem("bugsnap-theme") === "light" ? "light" : "dark";
}

function getInitialOptions(): CaptureOptionsType {
  try {
    const saved = localStorage.getItem("bugsnap-capture-options");

    if (!saved) {
      return defaultOptions;
    }

    return {
      ...defaultOptions,
      ...JSON.parse(saved),
    };
  } catch {
    return defaultOptions;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>("capture");

  const [theme, setTheme] = useState<ThemeType>(getInitialTheme);

  const [options, setOptions] = useState<CaptureOptionsType>(getInitialOptions);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;

    localStorage.setItem("bugsnap-theme", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("bugsnap-capture-options", JSON.stringify(options));
  }, [options]);

  function handleToggleTheme() {
    setTheme((previous) => (previous === "dark" ? "light" : "dark"));
  }

  function handleChangeOption(key: keyof CaptureOptionsType) {
    setOptions((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));
  }

  return (
    <div className="flex min-h-[570px] flex-col bg-background text-foreground">
      <Header theme={theme} onToggleTheme={handleToggleTheme} />

      <Navigation activeTab={activeTab} onChange={setActiveTab} />

      <main className="flex-1 p-5">
        {activeTab === "capture" && (
          <CapturePage options={options} onChangeOption={handleChangeOption} />
        )}

        {activeTab === "console" && <ConsolePage />}
        {activeTab === "network" && <NetworkPage />}
        {activeTab === "history" && (
          <HistoryPage onCreateReport={() => setActiveTab("capture")} />
        )}

        {activeTab === "settings" && (
          <SettingsPage theme={theme} onToggleTheme={handleToggleTheme} />
        )}
      </main>

      <Footer />
    </div>
  );
}

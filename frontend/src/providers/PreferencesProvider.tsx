"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { preferencesKey, parsePreferences, type Preferences } from "@/lib/utils/preferences";
import { useFeedback } from "./FeedbackProvider";

const defaults = parsePreferences(null);
const Context = createContext<{
  values: Preferences;
  update: (key: keyof Preferences, value: string) => void;
}>({ values: defaults, update: () => {} });

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [values, setValues] = useState<Preferences | null>(null);
  const notify = useFeedback();
  useEffect(() => {
    function load(event?: StorageEvent) {
      if (event?.key && event.key !== preferencesKey) return;
      try {
        setValues(parsePreferences(localStorage.getItem(preferencesKey)));
      } catch {
        /* Session-only preferences */
      }
    }
    load();
    window.addEventListener("storage", load);
    return () => window.removeEventListener("storage", load);
  }, []);
  useEffect(() => {
    if (!values) return;
    const preferences = values;
    const media = window.matchMedia("(prefers-color-scheme: light)");
    function apply() {
      const root = document.documentElement.dataset;
      const theme =
        preferences.theme === "System" ? (media.matches ? "Light" : "Dark") : preferences.theme;
      if (root.theme !== theme) {
        // Apply background and text together so links don't fade through low contrast.
        root.switchingTheme = "";
        root.theme = theme;
        window.getComputedStyle(document.body).getPropertyValue("color");
        delete root.switchingTheme;
      }
      root.motion = preferences.reduceMotion;
      root.readingSize = preferences.readingSize;
      root.readingWidth = preferences.readingWidth;
    }
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [values]);
  function update(key: keyof Preferences, value: string) {
    const next = parsePreferences(JSON.stringify({ ...values, [key]: value }));
    setValues(next);
    try {
      localStorage.setItem(preferencesKey, JSON.stringify(next));
    } catch {
      notify({
        message: "Preferences apply to this session only. Browser storage is unavailable.",
        error: true,
      });
    }
  }
  return (
    <Context.Provider value={{ values: values ?? defaults, update }}>{children}</Context.Provider>
  );
}

export const usePreferences = () => useContext(Context);

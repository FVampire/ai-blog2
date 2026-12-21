"use client";

import React, {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
} from "react";

import { usePathname } from "next/navigation";

import { type Mode, type Skin, skinIds, skins } from "../lib/site-theme";

interface ThemePreference {
  skin: Skin;
  mode: Mode;
}

const ThemeContext = createContext<
  ThemePreference & {
    selectSkin: (skin: Skin) => void;
    selectMode: (mode: Mode) => void;
  }
>({
  skin: "notebook",
  mode: "light",
  selectSkin: () => undefined,
  selectMode: () => undefined,
});

function readPreference(): ThemePreference {
  const root = document.documentElement.dataset;
  let skin = root.skin;
  let mode = root.notebookMode;
  try {
    skin = localStorage.getItem("site-skin") ?? "notebook";
    const savedMode = localStorage.getItem("site-theme");
    mode =
      savedMode === "dark" || savedMode === "light"
        ? savedMode
        : matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light";
  } catch {
    // The selection still works in memory if cookies/storage are blocked.
  }
  return {
    skin: skinIds.find((id) => id === skin) ?? "notebook",
    mode: mode === "dark" ? "dark" : "light",
  };
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const isAdmin = usePathname().startsWith("/admin");
  const [preference, setPreference] = useState<ThemePreference | null>(null);

  useLayoutEffect(() => {
    setPreference(readPreference());
    const sync = (event: StorageEvent) => {
      if (
        !event.key ||
        event.key === "site-skin" ||
        event.key === "site-theme"
      ) {
        setPreference(readPreference());
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  useLayoutEffect(() => {
    if (!preference) return;
    const root = document.documentElement.dataset;
    const skin = isAdmin ? "notebook" : preference.skin;
    if (skin === "notebook") delete root.skin;
    else root.skin = skin;
    root.notebookMode = preference.mode;
    root.theme = skins[skin].mode ?? preference.mode;
  }, [isAdmin, preference]);

  const { skin, mode } = preference ?? { skin: "notebook", mode: "light" };
  function update(next: ThemePreference, key: "skin" | "mode") {
    setPreference(next);
    try {
      localStorage.setItem(
        key === "skin" ? "site-skin" : "site-theme",
        next[key],
      );
    } catch {
      // Storage is optional.
    }
  }

  return (
    <ThemeContext.Provider
      value={{
        skin,
        mode,
        selectSkin: (skin) => update({ skin, mode }, "skin"),
        selectMode: (mode) => update({ skin, mode }, "mode"),
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

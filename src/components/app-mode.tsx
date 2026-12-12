"use client";

import { createContext, useContext, type ReactNode } from "react";

/**
 * Whether the screens beneath are the paired app or the demo, and where
 * their links go (add-demo-mode, task 3.3/3.4). The same components serve
 * both; the demo layout provides the demo's values, so a demo screen
 * never navigates into the paired app by accident.
 */
export interface AppMode {
  demo: boolean;
  routes: {
    home: string;
    newEntry: string;
    entry: (id: string) => string;
  };
  /** Ends the demo; only set in demo mode. */
  endDemo?: () => Promise<void>;
}

const PAIRED: AppMode = {
  demo: false,
  routes: {
    home: "/",
    newEntry: "/entries/new",
    entry: (id) => `/entries/${id}`,
  },
};

export const DEMO_ROUTES: AppMode["routes"] = {
  home: "/demo/case",
  newEntry: "/demo/entries/new",
  entry: (id) => `/demo/entries/${id}`,
};

const AppModeContext = createContext<AppMode>(PAIRED);

export function AppModeProvider({ value, children }: { value: AppMode; children: ReactNode }) {
  return <AppModeContext.Provider value={value}>{children}</AppModeContext.Provider>;
}

export function useAppMode(): AppMode {
  return useContext(AppModeContext);
}

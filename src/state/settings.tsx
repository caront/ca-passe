import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

const KEY = 'ca-passe/settings/v1';

export interface Settings {
  /** Where the home screen's search bar sits: under the title, or docked at the bottom above the keyboard. */
  searchBar: 'top' | 'bottom';
  /** The welcome screens were completed or skipped (see `useOnboarding`). */
  welcomed: boolean;
}

const DEFAULTS: Settings = { searchBar: 'top', welcomed: false };

function parse(raw: string | null): Settings {
  const data = (raw ? JSON.parse(raw) : {}) as Partial<Settings>;
  return { searchBar: data.searchBar === 'bottom' ? 'bottom' : 'top', welcomed: data.welcomed === true };
}

interface SettingsStore {
  settings: Settings;
  set: (patch: Partial<Settings>) => void;
}

const Context = createContext<SettingsStore | null>(null);

/**
 * Display preferences, on the device. Children render once they are read, so the home screen never
 * flashes the wrong layout; meanwhile the native splash stays up (see `AnimatedSplash`).
 */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then(parse, () => DEFAULTS).then(setSettings, () => setSettings(DEFAULTS));
  }, []);

  if (!settings) return null;

  const store: SettingsStore = {
    settings,
    set: (patch) => {
      const next = { ...settings, ...patch };
      setSettings(next);
      // A preference that fails to save only comes back to its default next launch.
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
    },
  };
  return <Context.Provider value={store}>{children}</Context.Provider>;
}

export function useSettings(): SettingsStore {
  const store = useContext(Context);
  if (!store) throw new Error('useSettings must be used inside <SettingsProvider>');
  return store;
}

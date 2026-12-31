import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { addEntry, parseHistory, type HistoryEntry } from '../domain/history';
import { pruneLabelPhotos } from '../services/labelPhotos';

const KEY = 'ca-passe/history/v2';

// Distributes Omit over each union member.
type NewEntry = HistoryEntry extends infer E ? (E extends HistoryEntry ? Omit<E, 'at'> : never) : never;

interface HistoryStore {
  history: HistoryEntry[];
  record: (entry: NewEntry) => void;
  clear: () => void;
}

const Context = createContext<HistoryStore | null>(null);

/** Search history, stored on the device only. A storage error never blocks the app. */
export function HistoryProvider({ children }: { children: ReactNode }) {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        const stored = raw ? parseHistory(JSON.parse(raw)) : [];
        // Entries recorded while reading go ahead of the stored history.
        setHistory((early) => early.reduceRight((list, e) => addEntry(list, e), stored));
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  // Write only after the initial read, so the stored history is never overwritten.
  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(KEY, JSON.stringify(history)).catch(() => {});
    pruneLabelPhotos(history.flatMap((e) => (e.kind === 'label' ? [e.id] : [])));
  }, [history, loaded]);

  // Stable: screens call them inside an effect.
  const record = useCallback((entry: NewEntry) => setHistory((prev) => addEntry(prev, { ...entry, at: Date.now() } as HistoryEntry)), []);
  const clear = useCallback(() => setHistory([]), []);

  const store: HistoryStore = { history, record, clear };

  return <Context.Provider value={store}>{children}</Context.Provider>;
}

export function useHistory(): HistoryStore {
  const store = useContext(Context);
  if (!store) throw new Error('useHistory must be used inside HistoryProvider.');
  return store;
}

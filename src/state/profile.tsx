import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { ALLERGEN_IDS, type AllergenId } from '../domain/allergens';
import { canon } from '../domain/text';
import { findStandard, isProfileEmpty, type Profile } from '../domain/verdict';

// v2: allergen ids in English. Change the version with the ids: an unknown id is dropped, and the allergy with it.
const KEY = 'ca-passe/profile/v2';
const EMPTY: Profile = { allergens: [], custom: [] };

function parse(raw: string | null): Profile {
  if (!raw) return EMPTY;
  const data = JSON.parse(raw) as Partial<Profile>;
  return {
    allergens: ALLERGEN_IDS.filter((id) => data.allergens?.includes(id)),
    custom: (data.custom ?? []).filter((c) => typeof c === 'string'),
  };
}

interface ProfileStore {
  profile: Profile;
  /** No verdict may be shown until this is `ready`. */
  status: 'loading' | 'ready' | 'error';
  saveFailed: boolean;
  toggle: (id: AllergenId) => void;
  addCustom: (term: string) => void;
  removeCustom: (term: string) => void;
  replace: (profile: Profile) => void;
  clear: () => void;
}

/** The changes a screen can make to a profile, saved or draft. */
function edits(profile: Profile, update: (next: Profile) => void): Pick<ProfileStore, 'toggle' | 'addCustom' | 'removeCustom'> {
  return {
    toggle: (id) => update({
      ...profile,
      allergens: profile.allergens.includes(id) ? profile.allergens.filter((x) => x !== id) : [...profile.allergens, id],
    }),
    addCustom: (input) => {
      const term = input.trim();
      if (!canon(term)) return;
      const standard = findStandard(term);
      if (standard.length > 0) update({ ...profile, allergens: [...new Set([...profile.allergens, ...standard])] });
      else if (!profile.custom.some((c) => canon(c) === canon(term))) update({ ...profile, custom: [...profile.custom, term] });
    },
    removeCustom: (term) => update({ ...profile, custom: profile.custom.filter((c) => c !== term) }),
  };
}

const Context = createContext<ProfileStore | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile>(EMPTY);
  const [status, setStatus] = useState<ProfileStore['status']>('loading');
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => { setProfile(parse(raw)); setStatus('ready'); })
      .catch(() => setStatus('error'));
  }, []);

  const update = (next: Profile) => {
    setProfile(next);
    setStatus('ready');
    AsyncStorage.setItem(KEY, JSON.stringify(next)).then(() => setSaveFailed(false), () => setSaveFailed(true));
  };

  const store: ProfileStore = {
    profile, status, saveFailed,
    ...edits(profile, update),
    replace: update,
    clear: () => update(EMPTY),
  };

  return <Context.Provider value={store}>{children}</Context.Provider>;
}

/**
 * Inside it, `useProfile` reads and changes a new empty profile kept in memory: nothing is saved.
 * For the first setup only, never around a screen that shows verdicts.
 */
export function DraftProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile>(EMPTY);
  const store: ProfileStore = {
    profile, status: 'ready', saveFailed: false,
    ...edits(profile, setProfile),
    replace: setProfile,
    clear: () => setProfile(EMPTY),
  };
  return <Context.Provider value={store}>{children}</Context.Provider>;
}

export function useProfile(): ProfileStore {
  const store = useContext(Context);
  if (!store) throw new Error('useProfile must be used inside <ProfileProvider>');
  return store;
}

/** The profile when a verdict may be shown (loaded and not empty), otherwise `null`. */
export function useJudgeableProfile(): Profile | null {
  const { profile, status } = useProfile();
  return status === 'ready' && !isProfileEmpty(profile) ? profile : null;
}

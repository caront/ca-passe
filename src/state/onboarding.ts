import { useEffect } from 'react';
import { isProfileEmpty, type Profile } from '../domain/verdict';
import { useHistory } from './history';
import { useProfile } from './profile';
import { useSettings } from './settings';

/**
 * Welcome screens: shown on first launch and after erasing everything, until `finish`.
 * Not shown when the saved profile can't be read: the home screen must say so instead.
 */
export function useOnboarding() {
  const { profile, status, replace, clear: clearProfile } = useProfile();
  const { clear: clearHistory } = useHistory();
  const { settings, set } = useSettings();
  return {
    needed: status === 'ready' && !settings.welcomed && isProfileEmpty(profile),
    /** An empty profile is allowed: home then keeps asking for a profile, and gives no verdict. */
    finish: (chosen: Profile) => {
      if (!isProfileEmpty(chosen)) replace(chosen);
      set({ welcomed: true });
    },
    /** Erases the profile and history, back to the welcome. Display settings are kept. */
    restart: () => {
      clearProfile();
      clearHistory();
      set({ welcomed: false });
    },
  };
}

/** Profiles made before the welcome existed: without this, unchecking everything would bring it up. */
export function useMarkWelcomed() {
  const { profile, status } = useProfile();
  const { settings, set } = useSettings();
  const missing = status === 'ready' && !settings.welcomed && !isProfileEmpty(profile);
  useEffect(() => { if (missing) set({ welcomed: true }); }, [missing, set]);
}

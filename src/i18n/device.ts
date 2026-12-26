import { getLocales } from 'expo-localization';
import { setLocale } from './index';

// iOS restarts the app when the language changes, so reading it once at startup is enough there.
setLocale(getLocales()[0]?.languageCode);

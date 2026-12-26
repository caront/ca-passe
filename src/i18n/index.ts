import { I18n, type TranslateOptions } from 'i18n-js';
import en from './locales/en.json';
import fr from './locales/fr.json';

/**
 * Translations, kept free of native modules so `src/domain/` and the Node tests can use them.
 * The device language is applied by `./device`, imported by the root layout.
 */
export const LOCALES = ['fr', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export const i18n = new I18n({ fr, en });
i18n.defaultLocale = 'fr';
i18n.locale = 'fr';
i18n.enableFallback = true;

export const t = (key: string, options?: TranslateOptions): string => i18n.t(key, options);

export function setLocale(languageCode: string | null | undefined) {
  i18n.locale = LOCALES.find((l) => l === languageCode) ?? 'en';
}

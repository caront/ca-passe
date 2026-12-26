import type { Level } from '../domain/verdict';
import { t } from '../i18n';
import type { IconName } from './icons';

/** Pastel palette. Text stays dark (`ink`) on every color: contrast ≥ 7:1. */
export const palette = {
  mint: '#D6F6DD', periwinkle: '#DAC4F7', cotton: '#F4989C', oak: '#EBD2B4', blue: '#ACECF7',
};

export const color = {
  ink: '#1E1B2E', soft: '#5B5670', line: '#ECE6F1', bg: '#FBF8F5', card: '#FFFFFF',
  /** Primary action: filled button, checked box. */
  accent: '#1E1B2E',
  /** Soft surface: chips, selection. */
  accentSoft: '#EFE6FB',
  danger: '#9E1F2A',
};

export const gradient = {
  header: `linear-gradient(160deg, ${palette.mint} 0%, ${palette.blue} 55%, ${palette.periwinkle} 100%)`,
  rainbow: `linear-gradient(90deg, ${palette.mint}, ${palette.periwinkle}, ${palette.cotton}, ${palette.oak}, ${palette.blue})`,
};

export const radius = { sm: 10, md: 16, lg: 24, pill: 999 };

/** Soft shadow, tinted purple rather than black. */
export const shadow = { boxShadow: '0 6px 20px rgba(76, 52, 120, 0.10)' } as const;

export const LEVELS: Record<Level, { bg: string; fg: string; icon: IconName }> = {
  non: { bg: palette.cotton, fg: color.ink, icon: 'non' },
  attention: { bg: palette.oak, fg: color.ink, icon: 'attention' },
  confirmer: { bg: palette.periwinkle, fg: color.ink, icon: 'confirmer' },
  ok: { bg: palette.mint, fg: color.ink, icon: 'ok' },
};

/** Verdict word in the app language ("Non", "A priori, oui"…). */
export const levelWord = (level: Level) => t(`levels.${level}`);

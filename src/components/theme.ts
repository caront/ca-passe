import type { Level } from '../domain/verdict';
import type { IconName } from './icons';

/** Palette pastel. Le texte reste foncé (`ink`) sur toutes les couleurs : contraste ≥ 7:1. */
export const palette = {
  mint: '#D6F6DD', periwinkle: '#DAC4F7', cotton: '#F4989C', oak: '#EBD2B4', blue: '#ACECF7',
};

export const color = {
  ink: '#1E1B2E', soft: '#5B5670', line: '#ECE6F1', bg: '#FBF8F5', card: '#FFFFFF',
  /** Action principale : bouton plein, case cochée. */
  accent: '#1E1B2E',
  /** Surface douce : puces, sélection. */
  accentSoft: '#EFE6FB',
  danger: '#9E1F2A',
};

export const gradient = {
  header: `linear-gradient(160deg, ${palette.mint} 0%, ${palette.blue} 55%, ${palette.periwinkle} 100%)`,
  rainbow: `linear-gradient(90deg, ${palette.mint}, ${palette.periwinkle}, ${palette.cotton}, ${palette.oak}, ${palette.blue})`,
};

export const radius = { sm: 10, md: 16, lg: 24, pill: 999 };

/** Ombre douce, teintée de violet plutôt que noire. */
export const shadow = { boxShadow: '0 6px 20px rgba(76, 52, 120, 0.10)' } as const;

export const LEVELS: Record<Level, { word: string; bg: string; fg: string; icon: IconName }> = {
  non: { word: 'Non', bg: palette.cotton, fg: color.ink, icon: 'non' },
  attention: { word: 'Attention', bg: palette.oak, fg: color.ink, icon: 'attention' },
  confirmer: { word: 'À confirmer', bg: palette.periwinkle, fg: color.ink, icon: 'confirmer' },
  ok: { word: 'A priori, oui', bg: palette.mint, fg: color.ink, icon: 'ok' },
};

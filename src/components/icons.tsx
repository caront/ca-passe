import { memo } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { PHOSPHOR, type PhosphorWeight } from './phosphor';

/** Icônes Phosphor (https://phosphoricons.com). Pour en ajouter une : `scripts/gen-icons.mjs`. */
export type IconName = keyof typeof PHOSPHOR;

export const Icon = memo(function Icon({ name, size = 22, color = '#1E1B2E', weight = 'regular', style }: {
  name: IconName; size?: number; color?: string; weight?: PhosphorWeight; style?: StyleProp<ViewStyle>;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 256 256" style={style} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {PHOSPHOR[name][weight].map(([d, background], i) => (
        <Path key={i} d={d} fill={color} opacity={background ? 0.25 : 1} />
      ))}
    </Svg>
  );
});

import { Link, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { PressableScale } from './ui';

/**
 * Pressable link that opens its screen with a hero effect: the pressed element grows into the matching
 * `Link.AppleZoomTarget` (product photo or colored verdict block), and shrinks back on return.
 * Native zoom transition, iOS 18+; the usual push elsewhere.
 *
 * `hero`: the part that grows (a product thumbnail), drawn before `children`. Without it, the whole link grows.
 */
export function ZoomLink({ href, hero, children, style, scaleTo, onPress }: {
  href: Href; hero?: ReactNode; children: ReactNode; style?: StyleProp<ViewStyle>; scaleTo?: number; onPress?: () => void;
}) {
  // Link's slot rejects arrays of styles.
  const flat = StyleSheet.flatten(style);
  if (hero) {
    return (
      <Link href={href} onPress={onPress} asChild>
        <PressableScale scaleTo={scaleTo} accessibilityRole="button" style={flat}>
          <Link.AppleZoom><View collapsable={false}>{hero}</View></Link.AppleZoom>
          {children}
        </PressableScale>
      </Link>
    );
  }
  return (
    <Link href={href} onPress={onPress} asChild>
      <Link.AppleZoom>
        <PressableScale scaleTo={scaleTo} accessibilityRole="button" style={flat}>{children}</PressableScale>
      </Link.AppleZoom>
    </Link>
  );
}

export const foodHref = (id: string): Href => ({ pathname: '/aliment/[id]', params: { id } });

/** Photographed ingredient list, found in the history by its id. */
export const labelHref = (id: string): Href => ({ pathname: '/produit/etiquette', params: { id } });

/** Name, brand and photo are only a preview, shown while the product page loads: never used for a verdict. */
export const productHref = (p: { code: string; name: string; brand: string; imageUrl?: string }): Href =>
  ({ pathname: '/produit/[code]', params: { code: p.code, name: p.name, brand: p.brand, ...(p.imageUrl && { image: p.imageUrl }) } });

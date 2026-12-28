import { createContext, useContext } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Set around verdict and message screens shown inside a sheet: where their Back button goes. Null on a full page. */
export const SheetContext = createContext<{ onBack: () => void } | null>(null);
export const useSheet = () => useContext(SheetContext);

/** Space to leave above a header: the status bar, or the grabber in a sheet. */
export function useTopInset() {
  const { top } = useSafeAreaInsets();
  return useSheet() ? 16 : top;
}

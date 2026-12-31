import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { rowsForProduct } from '../../domain/ingredientRows';
import { isProfileEmpty, verdictForProduct, type Product } from '../../domain/verdict';
import { fetchProduct, shownIngredients } from '../../services/openFoodFacts';
import { canReadText } from '../../services/ocr';
import { useHistory } from '../../state/history';
import { useProfile } from '../../state/profile';
import { t } from '../../i18n';
import { Button } from '../ui';
import { goBack } from './BackButton';
import { IngredientList } from './IngredientList';
import { InfoBlock } from './InfoBlock';
import { MessageScreen } from './MessageScreen';
import { useSheet } from './sheet';
import { VerdictScreen } from './VerdictScreen';

type State = { kind: 'loading' } | { kind: 'missing' } | { kind: 'error' } | { kind: 'ready'; product: Product };

/** Fetches a packaged product and shows its verdict: on its own page, or in the scanner's sheet after a scan. */
export function ProductView({ code, name, brand, preview, onScanLabel }: {
  code: string;
  /** Known before the product loads when it comes from a list. Never used for a verdict. */
  name?: string; brand?: string; preview?: string;
  /** Offered when the product or its ingredients are unknown: the label itself can still be read (not in Expo Go). */
  onScanLabel: () => void;
}) {
  const inSheet = useSheet() !== null;
  const scan = { label: t('label.scan'), onPress: onScanLabel };
  const { profile, status } = useProfile();
  const [attempt, setAttempt] = useState(0);
  // The result is tied to its request: a new code or retry falls back to loading without calling setState in the effect.
  const key = `${code}#${attempt}`;
  const [result, setResult] = useState<{ key: string; state: State } | null>(null);
  const state: State = result?.key === key ? result.state : { kind: 'loading' };

  useEffect(() => {
    const controller = new AbortController();
    const done = (s: State) => { if (!controller.signal.aborted) setResult({ key, state: s }); };
    fetchProduct(code, controller.signal).then(
      (product) => done(product ? { kind: 'ready', product } : { kind: 'missing' }),
      () => done({ kind: 'error' }),
    );
    return () => controller.abort();
  }, [code, key]);

  // Only found products go into history; never their verdict.
  const { record } = useHistory();
  const found = state.kind === 'ready' ? state.product : null;
  useEffect(() => {
    if (found) record({ kind: 'product', code: found.code, name: found.name, brand: found.brand, imageUrl: found.imageUrl });
  }, [found, record]);

  if (state.kind === 'loading' || status === 'loading') return <MessageScreen title={name || t('product.loading')} subtitle={brand} imageUrl={preview} busy />;
  if (state.kind === 'missing') {
    const search = { label: t('common.newSearch'), onPress: goBack };
    return (
      <MessageScreen
        icon="package" title={t('product.unknownTitle')}
        body={canReadText ? `${t('product.unknownBody')} ${t('product.unknownScan')}` : t('product.unknownBody')}
        action={canReadText ? scan : search} secondary={canReadText ? search : undefined}
      />
    );
  }
  if (state.kind === 'error') return <MessageScreen icon="offline" title={t('product.errorTitle')} body={t('product.errorBody')} action={{ label: t('common.retry'), onPress: () => setAttempt((n) => n + 1) }} />;

  const { product } = state;
  const openProfile = () => {
    if (inSheet) router.back();
    router.navigate('/allergies');
  };
  if (isProfileEmpty(profile)) {
    return <MessageScreen icon="shield" title={product.name} subtitle={product.brand} imageUrl={preview ?? product.imageUrl} body={t('common.profileFirst')} action={{ label: t('common.fillProfile'), onPress: openProfile }} />;
  }

  const verdict = verdictForProduct(product, profile);
  const ingredients = shownIngredients(product);
  const rows = rowsForProduct(product, ingredients, profile, verdict);
  const readable = product.ingredientsFr.trim() !== '' || product.ingredientsEn.trim() !== '';
  return (
    <VerdictScreen
      name={product.name}
      subtitle={product.brand}
      imageUrl={product.imageUrl ?? preview}
      previewUrl={preview}
      verdict={verdict}
      note={t('product.note', { code: product.code })}
    >
      {!readable && canReadText && <Button {...scan} />}
      {!product.soldInCanada && <InfoBlock icon="info" title={t('product.foreignTitle')} text={t('product.foreignText')} />}
      {rows.length > 0 ? <IngredientList title={t('product.ingredients')} rows={rows} />
        : ingredients !== '' && <InfoBlock icon="package" title={t('product.ingredients')} text={ingredients} />}
    </VerdictScreen>
  );
}

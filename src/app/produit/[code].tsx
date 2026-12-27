import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { goBack } from '../../components/verdict/BackButton';
import { InfoBlock } from '../../components/verdict/InfoBlock';
import { MessageScreen } from '../../components/verdict/MessageScreen';
import { VerdictScreen } from '../../components/verdict/VerdictScreen';
import { isProfileEmpty, verdictForProduct, type Product } from '../../domain/verdict';
import { fetchProduct, shownIngredients } from '../../services/openFoodFacts';
import { useHistory } from '../../state/history';
import { useProfile } from '../../state/profile';
import { t } from '../../i18n';

type State = { kind: 'loading' } | { kind: 'missing' } | { kind: 'error' } | { kind: 'ready'; product: Product };

export default function ProductScreen() {
  // `name`, `brand`, `image`: preview from the list, absent after a scan (see `productHref`).
  const { code, name, brand, image } = useLocalSearchParams<{ code: string; name?: string; brand?: string; image?: string }>();
  // The route can be opened by an outside link: only load photos from Open Food Facts.
  const preview = image?.startsWith('https://images.openfoodfacts.org/') ? image : undefined;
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
  if (state.kind === 'missing') return <MessageScreen icon="package" title={t('product.unknownTitle')} body={t('product.unknownBody')} action={{ label: t('common.newSearch'), onPress: goBack }} />;
  if (state.kind === 'error') return <MessageScreen icon="offline" title={t('product.errorTitle')} body={t('product.errorBody')} action={{ label: t('common.retry'), onPress: () => setAttempt((n) => n + 1) }} />;

  const { product } = state;
  if (isProfileEmpty(profile)) {
    return <MessageScreen icon="shield" title={product.name} subtitle={product.brand} imageUrl={preview ?? product.imageUrl} body={t('common.profileFirst')} action={{ label: t('common.fillProfile'), onPress: () => router.navigate('/allergies') }} />;
  }

  const ingredients = shownIngredients(product);
  return (
    <VerdictScreen
      name={product.name}
      subtitle={product.brand}
      imageUrl={product.imageUrl ?? preview}
      previewUrl={preview}
      verdict={verdictForProduct(product, profile)}
      note={t('product.note', { code: product.code })}
    >
      {!product.soldInCanada && <InfoBlock icon="info" title={t('product.foreignTitle')} text={t('product.foreignText')} />}
      {ingredients !== '' && <InfoBlock icon="package" title={t('product.ingredients')} text={ingredients} />}
    </VerdictScreen>
  );
}

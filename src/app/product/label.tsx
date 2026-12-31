import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { InfoBlock } from '../../components/verdict/InfoBlock';
import { IngredientList } from '../../components/verdict/IngredientList';
import { MessageScreen } from '../../components/verdict/MessageScreen';
import { VerdictScreen } from '../../components/verdict/VerdictScreen';
import { rowsForLabel } from '../../domain/ingredientRows';
import { productFromLabel } from '../../domain/label';
import { verdictForLabel } from '../../domain/labelVerdict';
import { isProfileEmpty } from '../../domain/verdict';
import { t } from '../../i18n';
import { labelPhoto } from '../../services/labelPhotos';
import { useHistory } from '../../state/history';
import { useProfile } from '../../state/profile';

/**
 * Product page of a photographed ingredient list. The text comes from the history, never from the route:
 * an outside link can't open a verdict on a made-up label.
 */
export default function LabelScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile, status } = useProfile();
  const { history, record } = useHistory();
  const text = history.flatMap((e) => (e.kind === 'label' && e.id === id ? [e.text] : [])).at(0);

  // Back to the front of the history, like any product opened again.
  useEffect(() => {
    if (text !== undefined) record({ kind: 'label', id, text });
  }, [id, text, record]);

  if (status === 'loading') return <MessageScreen title={t('label.name')} busy />;
  if (text === undefined) {
    return <MessageScreen icon="package" title={t('label.name')} body={t('label.empty')} action={{ label: t('label.scan'), onPress: () => router.replace('/scanner') }} />;
  }
  const photo = labelPhoto(id);
  if (isProfileEmpty(profile)) {
    return <MessageScreen icon="shield" title={t('label.name')} imageUrl={photo} body={t('common.profileFirst')} action={{ label: t('common.fillProfile'), onPress: () => router.navigate('/allergies') }} />;
  }

  const product = productFromLabel(text);
  const verdict = verdictForLabel(text, profile);
  const rows = rowsForLabel(text, profile, verdict);
  return (
    <VerdictScreen name={product.name} imageUrl={photo} largeImage verdict={verdict} note={t('label.note')}>
      {rows.length > 0 && <IngredientList title={t('label.ingredients')} rows={rows} />}
      <InfoBlock icon="package" title={t('label.text')} text={product.ingredientsFr} />
    </VerdictScreen>
  );
}

import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { goBack } from '../../components/verdict/BackButton';
import { InfoBlock } from '../../components/verdict/InfoBlock';
import { MessageScreen } from '../../components/verdict/MessageScreen';
import { VerdictScreen } from '../../components/verdict/VerdictScreen';
import { FOOD_BY_ID, foodBase, foodName } from '../../domain/foods';
import { isProfileEmpty, verdictForFood } from '../../domain/verdict';
import { useHistory } from '../../state/history';
import { useProfile } from '../../state/profile';
import { t } from '../../i18n';

const RECORD_DELAY_MS = 800;

export default function FoodScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile, status } = useProfile();
  const food = FOOD_BY_ID.get(id);
  const { record } = useHistory();
  const foodId = food?.id;

  // Recorded once the hero effect is over, or on leaving earlier: history changes the home screen's
  // suggestions, which would remove the chip that is still growing into this screen.
  useEffect(() => {
    if (!foodId) return;
    let done = false;
    const save = () => { if (!done) { done = true; record({ kind: 'food', id: foodId }); } };
    const timer = setTimeout(save, RECORD_DELAY_MS);
    return () => { clearTimeout(timer); save(); };
  }, [foodId, record]);

  if (!food) return <MessageScreen icon="food" title={t('food.notFound')} action={{ label: t('common.newSearch'), onPress: goBack }} />;
  if (status === 'loading') return <MessageScreen title={foodName(food)} busy />;
  if (isProfileEmpty(profile)) {
    return <MessageScreen icon="shield" title={foodName(food)} body={t('common.profileFirst')} action={{ label: t('common.fillProfile'), onPress: () => router.navigate('/allergies') }} />;
  }

  return (
    <VerdictScreen
      name={foodName(food)}
      verdict={verdictForFood(food, profile)}
      note={food.kind === 'nature' ? t('food.noteNature') : t('food.noteRecipe')}
    >
      {foodBase(food) !== '' && <InfoBlock icon="food" title={t('food.usualRecipe')} text={foodBase(food)} />}
    </VerdictScreen>
  );
}

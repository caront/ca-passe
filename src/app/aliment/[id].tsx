import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { goBack } from '../../components/verdict/BackButton';
import { InfoBlock } from '../../components/verdict/InfoBlock';
import { MessageScreen } from '../../components/verdict/MessageScreen';
import { VerdictScreen } from '../../components/verdict/VerdictScreen';
import { FOOD_BY_ID, foodName } from '../../domain/foods';
import { isProfileEmpty, verdictForFood } from '../../domain/verdict';
import { useHistory } from '../../state/history';
import { useProfile } from '../../state/profile';
import { t } from '../../i18n';

export default function FoodScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile, status } = useProfile();
  const food = FOOD_BY_ID.get(id);
  const { record } = useHistory();
  const foodId = food?.id;

  useEffect(() => { if (foodId) record({ kind: 'food', id: foodId }); }, [foodId, record]);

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
      {food.base !== '' && <InfoBlock icon="food" title={t('food.usualRecipe')} text={food.base} />}
    </VerdictScreen>
  );
}

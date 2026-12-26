import { router, useLocalSearchParams } from 'expo-router';
import { goBack, InfoBlock, MessageScreen, VerdictScreen } from '../../components/VerdictScreen';
import { FOOD_BY_ID } from '../../domain/foods';
import { isProfileEmpty, verdictForFood } from '../../domain/verdict';
import { useProfile } from '../../state/profile';

export default function FoodScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile, status } = useProfile();
  const food = FOOD_BY_ID.get(id);

  if (!food) return <MessageScreen icon="food" title="Aliment introuvable" action={{ label: 'Nouvelle recherche', onPress: goBack }} />;
  if (status === 'loading') return <MessageScreen title={food.name} busy />;
  if (isProfileEmpty(profile)) {
    return <MessageScreen icon="shield" title={food.name} body="Choisis d’abord tes allergies pour avoir une réponse." action={{ label: 'Remplir mon profil', onPress: () => router.navigate('/allergies') }} />;
  }

  return (
    <VerdictScreen
      name={food.name}
      verdict={verdictForFood(food, profile)}
      note={food.kind === 'nature' ? 'Valable pour l’aliment nature. S’il est emballé ou en vrac, vérifie l’étiquette et les « peut contenir ».' : 'Basé sur une recette type. Au restaurant, demande aussi si la friteuse ou la surface de cuisson est partagée.'}
    >
      {food.base !== '' && <InfoBlock icon="food" title="Recette habituelle" text={food.base} />}
    </VerdictScreen>
  );
}

import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { goBack, InfoBlock, MessageScreen, VerdictScreen } from '../../components/VerdictScreen';
import { isProfileEmpty, verdictForProduct, type Product } from '../../domain/verdict';
import { fetchProduct } from '../../services/openFoodFacts';
import { useProfile } from '../../state/profile';

type State = { kind: 'loading' } | { kind: 'missing' } | { kind: 'error' } | { kind: 'ready'; product: Product };

export default function ProductScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const { profile, status } = useProfile();
  const [attempt, setAttempt] = useState(0);
  // Le résultat est lié à sa requête : un nouveau code ou un nouvel essai repart en chargement sans setState dans l'effet.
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

  if (state.kind === 'loading' || status === 'loading') return <MessageScreen title="Lecture de la fiche…" busy />;
  if (state.kind === 'missing') return <MessageScreen icon="package" title="Produit inconnu" body="Ce produit n’est pas dans Open Food Facts. Fie-toi à l’étiquette." action={{ label: 'Nouvelle recherche', onPress: goBack }} />;
  if (state.kind === 'error') return <MessageScreen icon="offline" title="Fiche inaccessible" body="Vérifie ta connexion, puis réessaie. En attendant, fie-toi à l’étiquette." action={{ label: 'Réessayer', onPress: () => setAttempt((n) => n + 1) }} />;

  const { product } = state;
  if (isProfileEmpty(profile)) {
    return <MessageScreen icon="shield" title={product.name} body="Choisis d’abord tes allergies pour avoir une réponse." action={{ label: 'Remplir mon profil', onPress: () => router.navigate('/allergies') }} />;
  }

  const ingredients = product.ingredientsFr || product.ingredientsEn || product.ingredientsOther;
  return (
    <VerdictScreen
      name={product.name}
      subtitle={product.brand}
      imageUrl={product.imageUrl}
      verdict={verdictForProduct(product, profile)}
      note={`Fiche Open Food Facts, remplie par des bénévoles : elle peut être incomplète ou dépassée. Vérifie l’étiquette, surtout les « peut contenir ». Code ${product.code}.`}
    >
      {!product.soldInCanada && <InfoBlock icon="info" title="Produit d’un autre pays" text="Cette fiche n’est pas marquée comme vendue au Canada. La recette d’ici peut être différente." />}
      {ingredients !== '' && <InfoBlock icon="package" title="Ingrédients" text={ingredients} />}
    </VerdictScreen>
  );
}

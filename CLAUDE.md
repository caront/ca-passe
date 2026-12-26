@AGENTS.md

# Ça passe ? — contexte

POC d'une app personnelle d'allergies alimentaires. Interface en français (Québec), tutoiement, avec une version anglaise selon la langue du téléphone.

## Règles à ne pas casser

1. **L'absence d'information n'est jamais un « oui ».** Fiche vide, langue non lue, allergie inconnue, plat cuisiné → `confirmer`.
2. Un plat (`kind: 'recette'`) ne renvoie jamais `ok`.
3. La recherche Open Food Facts (`search.openfoodfacts.org`) ne renvoie pas les allergènes, même demandés dans `fields`. Aucun verdict dans la liste de résultats : toujours passer par `fetchProduct`.
4. Pas de recherche Open Food Facts à chaque frappe : 10 recherches/min et 15 fiches/min par IP.
5. Aucun verdict tant que le profil n'est pas chargé (`status === 'ready'`).
6. FODMAP et autres intolérances (`group: 'fodmap' | 'intolerance'`) : les traces ne comptent pas, et une allergie personnalisée (« pomme ») ne crée jamais de « même famille » vers eux. Un aliment nature absent de `FODMAP` et `OTHER_INTOLERANCES` (dans `foods.ts`) est réputé faible : tout nouvel aliment doit y être classé.

Les tests de `tests/verdict.test.ts` couvrent 1 et 2. Un code scanné à la clé de contrôle fausse est refusé (`tests/barcode.test.ts`) : une lecture ratée donnerait le verdict d'un autre produit. Toute modification de `domain/` passe par eux.

## Structure

- `src/domain/` : logique pure, sans React. `allergens.ts` (mots-clés, faux amis), `foods.ts` (base locale), `verdict.ts` (moteur + recherche), `text.ts`, `barcode.ts` (clé de contrôle, UPC-E → UPC-A), `suggest.ts` (recherche « quoi cocher » de l'écran Allergies), `history.ts` (historique borné à 15, suggestions d'aliments proches).
- `src/i18n/` : textes de l'interface (i18n-js). `locales/fr.json` et `locales/en.json` (mêmes clés, vérifié par `tests/i18n.test.ts`), `app/*.json` pour le nom et la permission caméra iOS. `index.ts` sans module natif (utilisable dans `domain/` et les tests) ; `device.ts` applique la langue du téléphone (français si `fr`, sinon anglais). Tout nouveau texte affiché passe par `t()`.
- `src/services/openFoodFacts.ts` : API.
- `src/state/profile.tsx` : allergies, enregistrées avec AsyncStorage sur l'appareil.
- `src/state/history.tsx` : historique (aliments ouverts, produits trouvés, recherches de produits), sur l'appareil. Jamais de verdict stocké : il est recalculé avec le profil du moment, et seulement pour la base locale.
- `src/components/` : `theme.ts` (palette pastel, texte toujours `ink` pour le contraste), `ui.tsx` (PressableScale, Appear, Button, CheckMark, SearchField, VerdictBadge, haptique), `icons.tsx` + `phosphor.ts` (icônes Phosphor ; `npm run icons` après avoir ajouté un nom dans `scripts/gen-icons.mjs`), `verdict/` (écrans aliment/produit : `VerdictScreen`, `VerdictHero`, `ProductPhoto`, `ReasonList`, `InfoBlock`, `MessageScreen`, `BackButton`/`goBack`), `search/` (sections de l'écran Chercher : `SearchHeader`, `RecentList`, `SuggestionChips`, `FoodResults`, `PackagedResults`, styles partagés). `profile/` (sections de l'écran Mon profil : `ProfileHeader`, `Finder`, `GroupSection`, `CheckRow`, `CustomAllergies`, groupes et styles partagés). Verdict affiché seulement via `useJudgeableProfile()` (`state/profile.tsx`), qui applique la règle 5.
- Animations : Reanimated (`.set()`/`.get()` sur les shared values, exigé par le lint React Compiler). Elles suivent « Réduire les animations » du système.
- `src/app/` : écrans Expo Router. `(tabs)/index`, `(tabs)/allergies`, `aliment/[id]`, `produit/[code]`, `scanner` (expo-camera, remplacé par `produit/[code]` au premier code valide).

## Limites connues

- Les noms d'aliments de la base locale et leurs recettes restent en français dans l'interface anglaise, et la recherche d'aliments ne comprend que le français.

- Base locale non validée ; à relire avant tout usage par d'autres personnes.
- La détection par mots-clés ne comprend pas les négations, sauf « sans gluten » et quelques cas de `ignore`. Elle se trompe donc vers le « non ».
- Les allergies en texte libre ne sont pas traduites : un produit avec ingrédients en anglais seulement reste `confirmer`.
- Contact Open Food Facts : `EXPO_PUBLIC_OFF_CONTACT` dans `.env`. Sans lui, le User-Agent n'a pas de contact.
- FODMAP : classement par aliment repris de mémoire des seuils Monash, à faire valider par un ou une nutritionniste. Les produits ne donnent pas de quantité : un ingrédient FODMAP nommé donne « non », même à la fin de la liste.
- Autres intolérances : histamine, caféine, glutamate. Pas de salicylates ni d'amines autres que l'histamine : leur détection par mots-clés n'est pas fiable.

## Suite possible

Historique et favoris, gravité par allergie, plusieurs profils, icône et écran de démarrage.

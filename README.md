# Ça passe ?

POC React Native (Expo SDK 58, TypeScript). On choisit ses allergies, on cherche un aliment, l'app répond : **Non**, **Attention**, **À confirmer** ou **A priori, oui**.

## Lancer

```bash
npm install
npx expo start
```

Scanne le code QR avec Expo Go, ou appuie sur `i` (simulateur iOS), `a` (Android) ou `w` (navigateur).

```bash
npm test            # moteur de verdict
npm run typecheck
```

## D'où viennent les réponses

- **Aliments et plats courants** : base locale écrite à la main, `src/domain/foods.ts`. Elle marche hors ligne, mais aucun professionnel ne l'a validée.
- **Produits emballés** : [Open Food Facts](https://world.openfoodfacts.org) (licence ODbL), données remplies par des bénévoles.

L'app est un aide-mémoire. L'étiquette et la personne qui cuisine ont toujours le dernier mot.

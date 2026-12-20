# Les Serrures

Jeu de réflexion mobile (iOS et Android) : on allume toutes les serrures d'une porte pour l'ouvrir. Chaque monde ajoute une règle qui se découvre en jouant.

## Pile

React Native + Expo SDK 58, TypeScript strict, Expo Router, Skia (dessin), Reanimated (animations), i18next (FR/EN), SQLite clé-valeur (sauvegarde locale), EAS Build/Submit.

## Architecture

| Dossier | Rôle |
| --- | --- |
| `src/domain` | Logique pure et testée : moteur, solveur, progression |
| `src/data` | Niveaux en JSON (`levels.json`, `daily.json`) |
| `src/services` | Sauvegarde, sons, vibrations |
| `src/state` | État de l'app et d'une partie |
| `src/components` | Plateau et porte (Skia), composants d'interface |
| `src/i18n` | Un fichier JSON par langue |
| `src/theme` | La seule source des couleurs, tailles et typographies |
| `scripts` | Génération et vérification des niveaux, synthèse des sons |

## Commandes

```bash
npm run check          # lint + types + tests
npm run build:levels -- <levels.json v4>   # reconstruit les 32 niveaux et leurs records
npm run gen:daily -- 2026-12-19 400        # génère les Portes du jour
npx tsx scripts/gen-sounds.ts              # recrée les sons
npx eas-cli build -p all --profile simulator   # builds de test (simulateur / émulateur)
```

## Règles

- Aucune couleur hors de `src/theme` (le lint le refuse).
- Aucun texte en dur : tout passe par `src/i18n/locales`.
- Chaque niveau est vérifié par le solveur dans les tests (record exact).

Voir [CHANGELOG.md](CHANGELOG.md) pour les versions.

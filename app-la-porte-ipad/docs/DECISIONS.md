# Choix techniques de La porte

Un choix par ligne : ce qui a été retenu, pourquoi, et la page officielle consultée (vérifiée le 30/12/2026).
À compléter à chaque nouveau choix.

| Choix | Raison | Source officielle |
| --- | --- | --- |
| Expo SDK 58, React Native, un seul code pour iPhone, iPad et Android | Une seule base à tester et à faire évoluer ; montée de SDK = lot dédié | [Upgrade Expo SDK](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/) |
| Builds avec `eas build --local` sur un Mac GitHub, envoi avec `eas submit` | Pas d'abonnement Expo payant ; même résultat qu'un build EAS | [Local builds](https://docs.expo.dev/build-reference/local-builds/), [EAS Submit](https://docs.expo.dev/submit/introduction/) |
| iOS construit avec Xcode 26 ou plus récent | Exigé par Apple pour tout envoi depuis le 28/04/2026 | [Apple, upcoming requirements](https://developer.apple.com/news/upcoming-requirements/) |
| Android cible l'API 36 | Exigé par Google Play pour les nouvelles apps et mises à jour depuis le 31/08/2026 | [Target API level](https://developer.android.com/google/play/requirements/target-sdk) |
| TypeScript en mode strict | Erreurs repérées avant l'essai sur téléphone | [Using TypeScript](https://docs.expo.dev/guides/typescript/) |
| Écrans par fichiers (expo-router) ; geste de retour coupé sur l'écran de jeu | Le glisser sur les anneaux ne doit pas quitter la porte | [Stack](https://docs.expo.dev/router/advanced/stack/) |
| Textes : un JSON par langue (i18next), langue du téléphone, sinon anglais | Ajouter une langue = un fichier, aucun texte en dur | [Localization](https://docs.expo.dev/guides/localization/) |
| Animations des anneaux et des battants avec Reanimated (worklets) | Fluides, calculées hors du fil JavaScript | [react-native-reanimated](https://docs.expo.dev/versions/latest/sdk/reanimated/) |
| Progression gardée dans un fichier local (expo-file-system), aucune donnée envoyée | Rien à déclarer côté confidentialité ; marche hors ligne | [FileSystem](https://docs.expo.dev/versions/latest/sdk/filesystem/) |
| Icône et écran de démarrage par expo-splash-screen, fondu vers l'accueil | Méthode prévue par Expo, la même sur les deux plateformes | [Splash screen and app icon](https://docs.expo.dev/develop/user-interface/splash-screen-and-app-icon/) |
| ESLint (config Expo) + Prettier ; couleurs uniquement dans `src/theme.ts` | Code homogène ; la palette ne se disperse pas | [Using ESLint and Prettier](https://docs.expo.dev/guides/using-eslint/) |
| Ref mise à jour dans un effet, jamais pendant l'affichage | Règle React (signalée par ESLint) | [useRef](https://react.dev/reference/react/useRef) |
| Tests Jest (jest-expo) sur la logique pure : moteur, 36 portes, indice, progression | Chaque porte reste ouvrable et « min » reste exact | [Unit testing with Jest](https://docs.expo.dev/develop/unit-testing/) |
| Indice : résolution du système des courroies modulo 8, plus courte solution | Instantané sur toutes les portes (avant : jusqu'à 16 s) ; vérifié contre l'exploration complète par les tests | Calcul maison, pas de source externe |
| Dependabot chaque lundi, correctifs Expo groupés, pas de version majeure Expo / React Native | Mises à jour sûres sans casser le SDK | [Dependabot options](https://docs.github.com/en/code-security/dependabot/working-with-dependabot/dependabot-options-reference) |
| Plantages : aucun outil ajouté dans l'app ; lecture des rapports Apple (TestFlight) et Google (Android vitals) | Pas de donnée supplémentaire collectée | Rapports des consoles Apple et Google |

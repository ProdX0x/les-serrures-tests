# Versions

## v1.0.8 (25/12, en cours : saccades et difficultés signalées par Stéphane)

- Fluidité : la vérification d'impasse après chaque pas travaille par tranches 7 fois plus petites (200 états), pour ne jamais occuper le téléphone plus d'une image ; plus d'à-coups sur les grands plateaux du monde 6.
- Indice instantané : chaque porte (et les 400 portes du jour) garde un plus court chemin calculé à l'avance (champ « sol », tools/solutions.ts). Sur ce chemin, l'indice répond tout de suite ; ailleurs, la recherche est découpée et ne fige plus l'écran (avant : jusqu'à plusieurs secondes figées sur le monde 6, sans réponse). Si la position est trop loin : « Trop loin du chemin : annule quelques pas ou recommence. »

- Ordre des portes revu au solveur (choix de Stéphane, carte du 25/12) : plus de porte nettement plus facile que celle d'avant. Monde 2 : 2-1, 2-3, 2-2, 2-4, 2-6, 2-5 ; monde 3 : 3-1, 3-5, 3-4, 3-3, 3-2, 3-6 ; monde 4 : 4-3, 4-1, 4-2, 4-4, 4-5, 4-6 ; monde 6 : 6-7, 6-3, 6-5, 6-2, 6-4, 6-1, 6-6, 6-8. Les portes elles-mêmes, leurs records et la progression ne changent pas.
- Accueil : libellés Porte du jour / Mondes / Souvenirs plus grands (15 pt, emblèmes 52 pt) ; la pastille « ★ 0 » devient « 🔑 n / 40 » (portes ouvertes).
- Mondes : mondes fermés lisibles (texte clair, cadenas doré, « Ouvre encore N portes du monde précédent », tutoiement comme partout) ; 4 portes par ligne, tuiles plus grandes.
- Plateau : message en texte simple sans cadre (on le prenait pour un bouton) ; indice = flèche dorée dans la case conseillée ; sur iPad, en-tête et touches 30 % plus grands.
- Porte ouverte : texte de la clé en 15 pt crème (au lieu de 13 pt gris).
- Réglages : volet à la hauteur de son contenu (plus de ligne coupée). Carnet sur iPad : grande feuille au lieu du petit volet.
- Textes : sur tablette, les tailles propres à un écran sont aussi agrandies de 15 %.

## v1.0.7 (24/12, demandé par Stéphane : « développer l'application sur iPad »)

- iPad (et tablettes Android) : l'app s'installe comme une vraie app iPad. Le décor occupe tout l'écran, le contenu reste dans une colonne centrée (760 pt au plus) pour que le plateau, les boutons et les cadres gardent leurs proportions ; textes 15 % plus grands sur grand écran.
- Orientation portrait conservée sur iPad, en plein écran (requireFullScreen, exigé par Apple pour une app iPad qui ne tourne pas).

## v1.0.6 (23/12, demandé par Stéphane : « plusieurs niveaux en plus, monter en difficulté »)

- Nouveau monde 6 « Le Seuil » : 8 portes expertes sur plateaux 7×7, toutes les règles à la fois (formes, rouges qui refusent, poussée). Records de 36 à 56 pas (le monde 5 culminait à 36). Ouvert après 4 portes du monde 5.
- Chaque porte est vérifiée par le solveur du jeu (solution exacte au nombre de pas du record) ; générateur reproductible : tools/generer-monde.ts.
- Textes FR/EN du monde 6 : nom, consigne, règle et clé du Carnet des souvenirs. L'accueil compte désormais 6 mondes et 40 portes.
- Android : sur l'écran « Porte ouverte ! », le titre passait sous la barre d'état (heure, batterie) ; marges du système désormais appliquées (défaut présent depuis la 1.0.4).

## v1.0.5 (23/12, lot de finitions Android demandé par Stéphane)

- Android : flèches de la croix de direction agrandies (les triangles Material n'occupaient qu'un tiers de leur case).
- Identifiant Android : net.steves.lesserrures (nouvelle règle de Stéphane du 23/12). iPhone : com.stevesaul.lesserrures gardé (exception du passé, décision de Stéphane du 23/12, fiche App Store existante).
- Android : réglage `edgeToEdgeEnabled` retiré d'app.json (Android 16 impose le plein écran, Expo le signalait comme obsolète).

## v1.0.4 (22/12, accord TestFlight de Stéphane)

- Réglages : ligne « Confidentialité » qui ouvre la politique de confidentialité dans un navigateur intégré (règle Apple 5.1.1), lisible par VoiceOver (rôle lien + indice).
- Construite avec Xcode 27.3 (SDK iOS 27).

## v1.0.3 (22/12, envoyée sur TestFlight avec l'accord de Stéphane)

- Construite avec Xcode 27.3 (SDK iOS 27, exigé par Apple à partir d'avril 2027) ; scénarios complets verts sur iPhone simulé.
- Carnet des souvenirs : mini-animations peintes avec les dalles, le cube et la porte du plateau.

## v1.0.2 (21/12, validée par Stéphane, envoyée sur TestFlight)

- Plateau : ligne d'étoiles retirée (elles ne bougeaient pas en jeu et doublonnaient l'écran de victoire) ; « n / 3 serrures » retiré (la plaque des formes le montre déjà).
- Compteur : « N pas », plus « record : N pas » quand la porte a déjà été ouverte.
- La place libérée revient au plateau.

## v1.0.1 (20/12, envoyée sur TestFlight avec l'accord de Stéphane)

- Choc : le plateau ne tremble plus ; élan du cube, seule la pièce touchée (mur, forme, porte) tremble ; vibration gardée ; Reduce Motion = éclat doré.
- Impasse signalée après chaque geste (solveur en arrière-plan, plafond 60 000 états) : message rouge, Annuler illuminé, Recommencer, son et vibration distincts ; le geste reste permis.
- Carnet des souvenirs (remplace le carnet des clés) : par monde « Ce que j'ai appris » (règle + mini-animation) et « La clé » ; page écrite à la 1re utilisation réelle de la règle ; icône livre sur le plateau qui ouvre le carnet en volet.
- Porte refusée : les serrures éteintes clignotent.

## v1.0.0 (en cours, non publiée)

- Première version de l'app mobile : 5 mondes, 32 portes, Porte du jour, carnet des clés.
- Glisser au doigt, toucher une case voisine, croix de direction en option.
- Plateau et porte dessinés par le téléphone (Skia), cérémonie d'ouverture.
- Sons doux coupés par défaut, vibrations légères, réglages natifs.
- Sauvegarde locale, 100 % hors ligne, français et anglais.
- Tests sur simulateur iPhone 16 et émulateur Android (machines GitHub gratuites, scénarios Maestro, captures).
- Corrigé après la 1re passe simulateur : un coup de doigt rapide sur le plateau compte pour un pas.
- « Record égalé » remplacé par « Chemin parfait » quand la porte est ouverte au plus court.
- Android : nom de l'app traduit au bon format (le build échouait).
- 19/12 : build 1.0.0 (6) envoyé sur TestFlight (test interne, avec l'accord de Stéphane). Fiche store non remplie.

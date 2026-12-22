# Dowog — état

PWA de mobilité pour Paul et un ami. Site statique sans build ni dépendance, données en `localStorage`
sur chaque téléphone (pas de backend, pas de compte).
En ligne : https://paulgrvd.github.io/dowog/ (GitHub Pages, dépôt public PaulGrvd/dowog, branche `main` ;
chaque push sur `main` republie). Paul a autorisé Claude à publier ce site (2026-12-21).

## Fait (au 2026-12-22)
- Trois pages : Exercices (bibliothèque par zone), Ma séance (type, sport si activation, durée, séance,
  lecteur), Profil (zones en travail, entretien, réglages, protocole, historique).
- Bibliothèque : 75 étirements et 31 mouvements d'activation (`js/data.js`), chacun avec un personnage animé
  (`js/figure.js`, postures dans `js/poses.js`). Matériel indiqué (`GEAR`).
- Moteur (`js/engine.js`, tout en secondes tenues par côté) :
  - 3 zones « en travail » (les plus prioritaires) reçoivent l'essentiel du temps pour atteindre 5 à 10 min
    par semaine ; une zone à 10 min laisse sa place ; au plus 4 min par zone et par séance.
  - Niveaux : zone très raide = niveau 1 seulement, raide ou correcte = jusqu'au 2, souple = jusqu'au 3.
  - Zone exclue (douleur) : aucun exercice qui la touche. Exercices écartés par l'utilisateur (`banned`).
  - Activation : dynamique uniquement, ordonnée pour finir debout.
  - Préparation : 15 s au changement de position, 10 s sinon, 8 s pour changer de côté.
- Lecteur : gros chrono, bips sur les 5 dernières secondes, voix (nom, côté, changement de côté), +15 s,
  passer l'exercice, figure figée pendant la tenue et retournée pour le second côté, reprise d'une séance
  interrompue (rechargement, app fermée), geste retour géré dans l'app, tient sans défiler sur petit écran.
- Mesure : chaque passage de tests est gardé (`state.tests`), progression par zone, rappel après 4 semaines,
  tests illustrés et repris là où on s'est arrêté.
- Mesures d'amplitude venues d'ailleurs (`js/measures.js`, `MEASURES` dans `js/data.js`) : saisie en % par
  articulation, gauche et droite, dans Profil > Mes mesures, ou préremplie par un lien `#mesures=…` (rien n'est
  enregistré sans validation). Elles fixent le score des zones couvertes (mesure la plus faible) et priment sur
  l'autotest. Score global et par groupe = moyennes simples (diffère de l'app d'origine).
- Mesures personnelles sous code : `js/sealed.js` contient des mesures chiffrées (AES-GCM, clé dérivée du code,
  `js/vault.js`). Dans Profil > Mes mesures, le code remplit le formulaire. Ajouter quelqu'un :
  `npm run seal -- "AAAA-MM-JJ;id:g,d;…" [CODE]` puis `npm run stamp`. Le code n'est stocké nulle part.
  Le dépôt est public : ne jamais y mettre de mesures en clair (le commit a100291 en contient dans un test).
- Par sport (CrossFit, Course, Golf, Vélo, Hyrox) : ce que le sport demande, niveau estimé sur 10 et zones
  limitantes, dans Profil > Ma mobilité par sport. Textes rédigés pour Dowog.
- Données : export / import en fichier, partage de la semaine, demande de stockage persistant.
- Protocole affiché avec son niveau de preuve (Établi, Probable, Choix de Dowog, Non couvert). Sources :
  ACSM 2011 (citée de mémoire), Thomas 2018, Ingram 2025, Behm 2016, Warneke 2025, lues sur résumés.
- Hors ligne : `sw.js` sert un jeu de fichiers versionné d'un bloc ; l'app se recharge seule sur une nouvelle
  version, hors séance et hors tests.

## Commandes
- `npm test` : tests du moteur, du stockage et de la version publiée.
- `npm run stamp` : à lancer avant chaque publication (calcule le nom du cache dans `sw.js` ; le test
  « release » échoue si on l'oublie). Tout nouveau fichier `js/` doit être ajouté à `ASSETS` dans `sw.js`.
- `npm run serve` : serveur local sur http://localhost:8080 (à arrêter après usage).
- `npm run videos` : liste des clips de `videos/` (aucun clip aujourd'hui).
- Icône : illustration fournie par Paul, redimensionnée dans `icons/` (192 et 512 px).

## Reste à faire (audit du 2026-12-22)
- Jamais testé sur un vrai téléphone : son et voix en mode silencieux sur iPhone, écran maintenu allumé en
  app installée, geste retour Android, installation.
- Figures encore peu lisibles ou fausses : mollet / soléaire, rotations
  (cou, buste), vues de dessus, flexions avant (buste sur les jambes), pigeon, héros, passages au bâton.
- Tests : toujours une autoévaluation à 4 niveaux (pas de mesure en cm, pas de gauche / droite séparés) ; il
  manque la rotation de hanche et l'épaule bras levé.
- Contenu : zones discutables (sphinx et cobra en « bas du dos », orteils retournés en « mollets »), trous
  (grand dorsal, rotation interne de hanche, TFL), pas de renforcement en amplitude ni de contracter-relâcher.
- Produit : pas de programme sur plusieurs semaines, pas de ressenti en fin de séance, rien de partagé entre
  les deux utilisateurs au-delà du message « Partager ma semaine ».
- Aucun test automatique de `js/app.js` (lecteur, reprise, geste retour) : vérifié par captures seulement.
- Technique : pas de CI (un push publie même si les tests échouent), rendu par remplacement complet du DOM,
  pas de `.envrc`.

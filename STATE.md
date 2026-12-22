# Dowog — état

PWA d'étirements pour Paul et un ami. Site statique sans build ni dépendance, données en `localStorage`
sur chaque téléphone (pas de backend, pas de compte).

## Fait (2026-12-22)
- Auto-évaluation : 11 tests notés 0 à 3, un par zone ; ajustement manuel Moins / Auto / Plus.
- Deux types de séance : Quotidienne (étirements tenus, 6/15/20 min, selon les priorités) et Activation
  (mouvements dynamiques, 3/6/12 min, selon le sport : CrossFit, course, golf, vélo ; `SPORTS` et
  `ACTIVATIONS` dans `js/data.js`).
- Animations : les 75 étirements et les 31 mouvements d'activation ont un personnage articulé animé, dessiné
  en SVG par `js/figure.js` à partir des postures de `js/poses.js`. Étirements : mise en position, tenue,
  retour. Activation : va-et-vient (`loop`) ou enchaînement de positions (`seq`). Léger, hors ligne.
- Vidéos : l'app lit `videos/<id exercice>.mp4` (5 s, muet, en boucle) quand le fichier existe, sinon lien de
  recherche YouTube. Après ajout de clips : `npm run videos` (régénère `js/videos.js`). Les clips ne sont
  pas gardés hors ligne. Aucun clip : un clip, s'il existe, passe avant l'animation.
- Génération de séance quotidienne pondérée par les priorités, équilibrée sur 7 jours glissants
  (les zones peu prioritaires reviennent de temps en temps), rotation selon l'historique, exercices de
  niveau 3 réservés aux zones notées 2 ou 3 (`js/engine.js`, testé par `npm test`).
- Lecteur minuté : préparation, tenue, changement de côté, vibration, flash visuel, écran maintenu allumé ;
  bip à chacune des 5 dernières secondes d'un mouvement (3 pendant la préparation), chrono qui passe en
  orange ; gros chrono lisible de loin, barre de séance, pause sans redémarrer l'animation, fenêtre
  intégrée pour arrêter ; pause automatique quand on quitte l'app ; chaque exercice terminé est
  enregistré aussitôt.
- Interface refaite pour la salle (2026-12-22) : vignettes dans la liste, onglets à icônes, transitions.
- Trois pages : Exercices (tous, par zone, étirements ou activation), Ma séance (parcours en étapes :
  type, sport si activation, durée, puis la séance et « Commencer »), Profil (mobilité, réglages et
  historique des 10 dernières séances).
- Revue et QA indépendantes passées ; constats mineurs laissés : un exercice à deux côtés compte même si
  le premier côté a été sauté ; l'ordre par position mélange chaise et sol ; fraîcheur plafonnée à 30 jours.
- Bibliothèque : 75 étirements et 31 mouvements d'activation (`js/data.js`), dont 8 d'ouverture de hanche
  ajoutés le 2026-12-22 (zones adducteurs, fessiers, fléchisseurs de hanche).
- Protocole fondé sur la littérature (2026-12-22), constantes dans `js/engine.js` : au plus 4 min par zone et
  par séance (`SESSION_ZONE_CAP`), dose visée de 5 à 10 min par zone sur 7 jours (`WEEKLY_DOSE`), 5 jours
  actifs par semaine (`WEEKLY_DAYS_GOAL`) ; activation en dynamique uniquement. Sources affichées dans le
  Profil : ACSM 2011, Thomas 2018, Ingram 2025, Behm 2016, Warneke 2025 (résumés vérifiés, pas les textes
  complets ; la référence ACSM n'a pas été revérifiée en ligne).
- Profil : carte des 7 derniers jours, dose hebdomadaire par zone (toucher une zone pour Moins/Auto/Plus),
  protocole et sources, historique. Ma séance : même carte, choix illustrés par une animation.
- Hors ligne par service worker (`sw.js`).

## Commandes
- `npm test` : tests du moteur.
- `npm run serve` : serveur local sur http://localhost:8080 (à arrêter après usage).
- `npm run icons` : régénère les icônes.
- `npm run videos` : met à jour la liste des clips présents dans `videos/`.

## Prochaines actions
- En ligne : https://paulgrvd.github.io/dowog/ (GitHub Pages, dépôt public PaulGrvd/dowog, branche `main` ;
  chaque push sur `main` republie). Paul a autorisé Claude à publier ce site (2026-12-21).
- Clips vidéo IA abandonnés pour l'instant (Higgsfield : offre payante requise, 5 à 35 crédits par clip).
- Tester sur iPhone et Android réels (son, vibration, écran allumé, installation).
- À chaque mise en ligne d'une nouvelle version, incrémenter `CACHE` dans `sw.js`.
- Pas encore de `.envrc`.

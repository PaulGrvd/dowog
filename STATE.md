# Dowog — état

PWA d'étirements pour Paul et un ami. Site statique sans build ni dépendance, données en `localStorage`
sur chaque téléphone (pas de backend, pas de compte).

## Fait (2026-12-21)
- Auto-évaluation : 11 tests notés 0 à 3, un par zone ; ajustement manuel Moins / Auto / Plus.
- Génération de séance (10, 15, 20, 30 min) pondérée par les priorités, équilibrée sur 7 jours glissants
  (les zones peu prioritaires reviennent de temps en temps), rotation selon l'historique, exercices de
  niveau 3 réservés aux zones notées 2 ou 3 (`js/engine.js`, testé par `npm test`).
- Lecteur minuté : préparation, tenue, changement de côté, bips, vibration, flash visuel, écran maintenu
  allumé ; pause automatique quand on quitte l'app ; chaque exercice terminé est enregistré aussitôt.
- Revue et QA indépendantes passées ; constats mineurs laissés : un exercice à deux côtés compte même si
  le premier côté a été sauté ; l'ordre par position mélange chaise et sol ; fraîcheur plafonnée à 30 jours.
- Bibliothèque de 71 exercices (`js/data.js`) ; lien vidéo = recherche YouTube, champ `video` pour épingler une URL.
- Hors ligne par service worker (`sw.js`).

## Commandes
- `npm test` : tests du moteur.
- `npm run serve` : serveur local sur http://localhost:8080 (à arrêter après usage).
- `npm run icons` : régénère les icônes.

## Prochaines actions
- En ligne : https://paulgrvd.github.io/dowog/ (GitHub Pages, dépôt public PaulGrvd/dowog, branche `main` ;
  chaque push sur `main` republie). Paul a autorisé Claude à publier ce site (2026-12-21).
- Tester sur iPhone et Android réels (son, vibration, écran allumé, installation).
- À chaque mise en ligne d'une nouvelle version, incrémenter `CACHE` dans `sw.js`.
- Pas encore de `.envrc`.

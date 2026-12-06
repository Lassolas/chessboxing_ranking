# Historique des poids officiels

Une entrée par version de `model/weights.json`, la plus récente en haut. Chaque
entrée dit ce qui change, pourquoi, et le score sur les résultats réels
(`report.md` de validation, privé (dépôt chessboxing_scores), Brier : plus bas = mieux, pile ou face = 0,250).
`npm test` échoue si la version de `model/weights.json` n'a pas d'entrée ici.

## 2026.12-istanbul

- **Date :** 4 décembre 2026 (commits `eb5ef4f`, `3382d5c`).
- **Changements :** rounds de boxe (dont décision) poids ×2 ; `boxPace` 4 → 8 ;
  échecs poids ×0,3 au R1 et ×0,7 ensuite ; continuation des échecs en 5 rounds
  R1 ×0,35 et autres ×0,15, en 7 rounds R1 ×1 et autres ×0,4 ; 9 et 11 rounds
  extrapolés avec la règle du 7 rounds. Étoiles pondérées par la population
  (`population`).
- **Pourquoi :** 82 combats seniors des Mondiaux WCBO d'Istanbul (45 notés) :
  la boxe pesait deux fois plus que prévu et les parties se terminent plus tôt
  sous le stress. Détail : [calibrations/2026-12-istanbul.md](calibrations/2026-12-istanbul.md).
- **Validation (worlds-2026, 45 combats notés) :** Brier 0,127 (0,148 avec la
  version précédente). Sur les 18 combats ajoutés après le réglage : 0,108
  contre 0,116.

## 2026.09-expert (version précédente, avant ce fichier)

- **Date :** 27 septembre 2026 (dernier commit `383aa55`).
- Modèle ajusté sur la table de probabilités par round, puis réglé à la main
  sur le jeu de test expert (`tests/expert-cases.json`) : longueur des parties
  selon le niveau, arrêts en boxe selon le niveau et l'écart, pénalité des
  débutants en boxe, avantage des blancs.
- Les valeurs sont dans l'historique git de `src/model.js` (commit `383aa55`).

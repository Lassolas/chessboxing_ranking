# Poids officiels du modèle

`model/weights.json` est **la seule source** des poids du modèle de combat et
des étoiles. Le site (`src/model.js`, `src/grid.js`), le fichier autonome
(`export/chessboxing_model.js`) et la validation lisent tous ce fichier. Aucun
poids ne doit être écrit en dur ailleurs.

| Fichier | Rôle |
|---|---|
| `model/weights.json` | Poids officiels + `version`, `date`, `summary`, `calibration` |
| `model/CHANGELOG.md` | Une entrée par version : quoi, pourquoi, score de validation |
| `model/calibrations/` | Le rapport détaillé de chaque recalibrage |
| `validation/` | Résultats réels (un dossier par tournoi) et rapport généré |
| `export/chessboxing_model.js` | Copie autonome pour d'autres projets (générée) |

## Contenu de `weights.json`

- `formats` : pour 5, 7, 9 et 11 rounds, un `[type, a, k]` par round
  (`a` = poids de l'écart de niveau, `k` = taux de « le combat continue » ;
  le dernier round boxe à `k = 0` est la décision aux points), et
  `minExpectedRounds` (seuil d'arrêt précoce affiché par le site).
- `level` : ajustements selon le niveau moyen et les écarts
  (voir `docs/probability-model.md`, section 4).
- `population` : population estimée qui pondère les étoiles (section 7).
- `scales` : bornes des échelles (échecs 0–7 = 800–2400 ELO, boxe 0–5).

## Changer les poids

1. Modifier `model/weights.json` et lui donner une **nouvelle `version`**
   (`AAAA.MM-sujet`, par ex. `2027.03-paris-open`), avec `date`, `summary`
   et, s'il y a un rapport de calibrage, `calibration`.
2. Ajouter l'entrée `## <version>` en haut de `model/CHANGELOG.md` :
   ce qui change, pourquoi, sur quelles données.
3. `npm run validate` : rejoue tous les résultats réels, réécrit
   `report.md` et `reference.json` (privés, dépôt chessboxing_scores), et affiche le Brier
   avant / après. Reporter ce score dans le CHANGELOG.
4. `npm run export` : remet le fichier autonome à jour.
5. `npm test`, puis commit et push. Les tests tournent aussi sur GitHub
   (« Model checks ») et **avant chaque déploiement** : le site n'est pas
   publié si l'un d'eux échoue.

`npm test` échoue si :
- les poids ont changé sans nouvelle `version` ;
- la version n'a pas d'entrée dans `model/CHANGELOG.md` ;
- `report.md` ou `reference.json` (privés) ne correspondent pas
  aux poids et aux données actuels (il faut relancer `npm run validate`) ;
- le fichier autonome n'est plus synchronisé ou ne donne plus exactement les
  résultats du site ;
- un cas du jeu de test expert (`tests/expert-cases.json`) sort de sa plage.

## Ajouter des résultats réels

Voir `validation/README.md` : un dossier par tournoi, puis `npm run validate`.
Ajouter des données sans toucher aux poids ne demande pas de nouvelle version,
mais le rapport doit être régénéré et commité (sinon `npm test` échoue).

## Réutiliser le calcul ailleurs

Copier `export/chessboxing_model.js` (un seul fichier, sans dépendance) :
`pWin`, `winBreakdown`, `stars`, `starsFromElo`. Sa constante `MODEL_VERSION`
indique la version des poids embarqués.

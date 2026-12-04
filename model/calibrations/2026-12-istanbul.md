# Modèle de combat : recalibrage d'après Istanbul 2026

> Rapport de la version de poids `2026.12-istanbul` ([model/weights.json](../weights.json), historique dans [CHANGELOG.md](../CHANGELOG.md)). Les constantes citées plus bas (`ROUND_CONFIGS`, `LEVEL`) vivent désormais dans `model/weights.json`.

Calcul du 3 décembre 2026, mis à jour le 4 décembre avec 59 évaluations (17 ajoutées). Base : les seniors des Championnats du monde WCBO d'Istanbul (17 au 21 novembre 2026). Il y a 82 combats réels, résultats tirés des streams, sans forfaits ni exhibitions. Parmi eux, 45 combats opposent deux combattants notés (Elo + niveau de boxe sur l'échelle de l'app).

Le modèle de départ est `pWinNeutral` / `sideProbs` de `src/model.js`. Les changements ne touchent que des constantes (`ROUND_CONFIGS`, `LEVEL.boxPace`) : aucune formule ne change.

## 1. Paramètres finaux

### `LEVEL`

```js
const LEVEL = {
  chessLength: .2, chessGap: .5,
  boxStoppage: .4,
  boxPace: 8,        // avant : 4
  boxGap: .9, noviceGap: 1.5, whiteEdge: .1
};
```

### `ROUND_CONFIGS` : `[type, poids a, continuation k0]`

```js
const ROUND_CONFIGS = {
  '5': [
    ['c', 0.159, 91],      // avant ['c', .53, 260]     poids ×0,3  k0 ×0,35
    ['b', 2.1378, 8.077],  // avant ['b', 1.0689, 8.077] poids ×2
    ['c', 0.63, 3],        // avant ['c', .9, 20]       poids ×0,7  k0 ×0,15
    ['b', 2.339, 15.236],  // avant ['b', 1.1695, 15.236] poids ×2
    ['c', 0.98, 0.072],    // avant ['c', 1.4, .48]     poids ×0,7  k0 ×0,15
    ['b', 5.08, 0]         // avant ['b', 2.54, 0]      poids ×2 (décision)
  ],
  '7': [
    ['c', 0.12, 80.207],   // avant ['c', .4, 80.207]   poids ×0,3  k0 ×1
    ['b', 2.1378, 8.077],  // poids ×2
    ['c', 0.399, 24],      // avant ['c', .57, 60]      poids ×0,7  k0 ×0,4
    ['b', 2.339, 15.236],  // poids ×2
    ['c', 0.567, 3.852],   // avant ['c', .81, 9.63]    poids ×0,7  k0 ×0,4
    ['b', 2.7468, 15],     // avant ['b', 1.3734, 15]   poids ×2
    ['c', 0.819, 0.25676], // avant ['c', 1.17, .6419]  poids ×0,7  k0 ×0,4
    ['b', 3.4, 0]          // avant ['b', 1.7, 0]       poids ×2 (décision)
  ],
  // 9 et 11 rounds : NON testés (aucun combat de ce format à Istanbul).
  // Extrapolation proposée, même règle que le 7 rounds :
  // échecs R1 poids ×0,3 et k0 ×1 ; autres échecs poids ×0,7 et k0 ×0,4 ; boxe poids ×2.
  '9': [['c',.075,320],['b',2.1378,8.077],['c',.252,32],['b',2.339,15.236],['c',.357,5.12],['b',2.7468,15],['c',.511,1.024],['b',3.2,45],['c',.728,.208],['b',3.8,0]],
  '11': [['c',.06,1280],['b',2.1378,8.077],['c',.203,102.4],['b',2.339,15.236],['c',.35,20.64],['b',2.7468,15],['c',.406,4],['b',3.2,45],['c',.581,.8],['b',3.8,55],['c',.833,.2],['b',4.4,0]]
};
```

Règle générale :

| Élément | Changement |
|---|---|
| Poids des rounds de boxe (dont la décision) | ×2 |
| `boxPace` | 4 → 8 |
| Poids des échecs au R1 | ×0,3 |
| Poids des autres rounds d'échecs | ×0,7 |
| Continuation k0 des échecs, 5 rounds | R1 ×0,35, autres ×0,15 |
| Continuation k0 des échecs, 7 rounds | R1 ×1, autres ×0,4 |

`chessLength`, `chessGap`, `boxStoppage`, `boxGap`, `noviceGap` et `whiteEdge` ne changent pas.

### Population de la Carte des chances d'or

Ces cibles concernent les compétiteurs après sélection.

- **Elo :** moyenne 1 540, avec 80 % entre 1 220 et 1 870. Inchangé.
- **Boxe :** médiane 2,9 (avant 2,4), moyenne 3,17 (avant 2,55), avec 80 % entre 2,3 et 4,4 (avant 2,0 à 3,2).
- **Corrélation échecs-boxe :** −0,51. Inchangée.

Dans la reconstruction utilisée ici : boxe = 1,8 + 1,1 × exp(0,661 z), via une copule gaussienne avec l'Elo ~ N(1540, 257).

## 2. Justification des changements

1. **Boxe ×2.** Le meilleur boxeur a gagné 28 combats notés sur 42, alors que le modèle d'avant n'en attendait que 21,2. Les 8 champions seniors des grandes catégories ont tous 3,5 ou plus en boxe. Ils ont un peu plus d'Elo que les autres (1 730 contre 1 640) mais surtout une boxe bien plus haute (3,9 contre 3,1). Sur les 27 premiers combats notés, la validation croisée (on retire un combat à la fois et on le prédit avec les autres) choisit ×2 à chaque fois. Avec les 45 combats, le vainqueur seul pousserait même vers ×2,5–3.
2. **`boxPace` ×2.** Ce réglage compense le point 1. Sans lui, la boxe ×2 prédit 51 % d'arrêts sur les combats notés, contre 35 % en réalité. Avec lui, on revient à environ 40 %.
3. **Population plus forte en boxe.** L'ancienne carte prévoyait 21 % de combats finis en boxe et 16 % au R2, contre 34 % et 30 % en réalité. Avec les vraies notes, le modèle de combat seul prévoyait déjà environ 37 % d'arrêts : l'écart venait donc de la population supposée. Les 59 seniors notés sont en moyenne à 3,2 en boxe, avec une médiane de 3,0, ce qui confirme la cible de 2,9 pour la population.
4. **Échecs sous stress (poids ×0,3 au R1, ×0,7 ensuite).** En réalité, les parties se terminent tôt : 39 % des combats en 5 rounds au R3, contre 23 % dans le modèle. Accélérer seulement les fins de partie dégrade la prédiction du vainqueur (Brier de 0,119 à 0,130 sur 45 combats, par rapport à la boxe seule), parce que le plus fort aux échecs gagne alors trop vite. Les fins précoces viennent de bourdes et de coups illégaux (stress au R1, fatigue et coups après la boxe), pas de l'écart d'Elo. Baisser le poids de l'Elo ramène le Brier à 0,127 et les surprises au niveau réel. Le coût : un peu de précision sur le vainqueur par rapport à la boxe seule (0,127 contre 0,119), en échange d'une forme de combat juste.

   Plafond au R1 : à Istanbul, 7 % des combats en 5 rounds se sont terminés au R1 (5 sur 67), mais c'est une aberration (coups illégaux, bourdes isolées) qu'on ne veut pas faire apprendre au modèle. La continuation du R1 est donc réglée pour rester sous 3 % (×0,35 donne 2 %). Les autres réglages ont été recalés avec cette contrainte : les parties se décident un peu plus vite après la boxe (×0,15).
5. **Finales à part pour la continuation au R1.** Le R1 du 7 rounds a déjà une continuation basse (80 contre 260). Avec ×0,1, 20 % des finales s'arrêteraient au R1, alors qu'il y en a 0 sur 14 en réalité. Le R1 est donc gardé à ×1 en 7 rounds, et le modèle final y prévoit 2,4 %.

**Réglage re-vérifié le 4 décembre avec les 59 évaluations.** Une nouvelle recherche sur toute la grille ne trouve qu'un gain négligeable (vraisemblance +1,4, Brier 0,123 contre 0,127). Les paramètres restent donc ceux de la section 1.

## 3. Modèle vs Istanbul

### Validation hors échantillon

Les 18 combats notés grâce aux évaluations du 4 décembre n'ont pas servi au réglage. Le modèle final y fait mieux que celui d'avant : Brier 0,108 contre 0,116, et vraisemblance −6,64 contre −7,18. Le favori gagne 16 fois sur 18 dans les deux cas.

### Les 45 combats notés et la forme des combats

| Mesure | Modèle d'avant | Modèle final | Istanbul |
|---|---|---|---|
| Favori vainqueur (45 combats notés) | 36, attendu 33,5 | 38, attendu 34,4 | |
| Brier par combat (pile ou face 0,25) | 0,148 | 0,127 | |
| Meilleur boxeur vainqueur (42) | 21,2 attendus | 23,5 attendus | 28 |
| Plus fort Elo vainqueur (43) | 28,0 attendus | 25,3 attendus | 24 |
| Favoris ≥ 80 % : réussite | 16/17 (89 % prévus) | 20/21 (89 %) | |
| Favoris 65–80 % : réussite | 13/17 (72 %) | 10/13 (71 %) | |
| Favoris 50–65 % : réussite | 7/11 (57 %) | 8/11 (58 %) | |
| **5 rounds, fin au R1 (échecs)** | 1 % | 2 % | 7 % (aberration, plafond 3 %) |
| Fin au R2 (boxe) | 16 % | 33 % | 30 % |
| Fin au R3 (échecs) | 23 % | 38 % | 39 % |
| Fin au R4 (boxe) | 5 % | 3 % | 3 % |
| Fin au R5 (échecs) | 50 % | 23 % | 21 % |
| Décision | 5 % | 0,5 % | 0 % |
| Surprises en 5 rounds | 22 % | 22 % | 20 % (9 sur 45 combats notés) |
| **Finales en 7 rounds, fin en boxe (arrêt + décision)** | 31 % | 43 % | 43 % (6 sur 14) |
| Surprises en finale | 25 % | 23 % | |
| Victoires des Blancs à niveau égal | 52,6 % | 53,3 % | 52 % (43 sur 82) |

Les répartitions des fins de combat sont celles du modèle appliqué à la population de la carte (ancienne population pour l'ancien modèle, nouvelle pour le final). Les chiffres d'Istanbul couvrent tous les combats seniors.

### Carte des chances d'or (54 seniors notés, 8 grandes catégories)

| | Ancienne carte | Carte finale | Istanbul |
|---|---|---|---|
| Ors attendus | 20,9 | 9,2 | 8 |
| Finales attendues | 27,9 | 18,0 | 16 |
| Médailles attendues | 37,9 | 31,2 | 32 |
| Favori de la carte champion | 3 catégories sur 8 | 4 sur 8 | |
| Brier des parts d'or par catégorie (hasard 0,124) | 0,107 | 0,093 | |

Par profil, en nombre attendu (médaille / finale / or) :

| Profil | Ancienne carte | Carte finale | Istanbul |
|---|---|---|---|
| Boxeur (24 ; 1 330 Elo, boxe 3,7) | 14,6 / 9,9 / 7,4 | 12,3 / 7,0 / 3,9 | 14 / 9 / 5 |
| Équilibré (18 ; 1 800, 3,0) | 13,4 / 10,0 / 7,4 | 10,9 / 6,4 / 3,3 | 12 / 5 / 3 |
| Échecs (12 ; 2 060, 2,6) | 10,0 / 8,0 / 6,1 | 7,9 / 4,6 / 2,0 | 6 / 2 / 0 |

Chances des profils types de la carte (médaille / finale / or) :

| Profil type | Ancienne carte | Carte finale |
|---|---|---|
| Moyen (1 540 Elo, boxe 2,5) | 48 / 18 / 5 % | 34 / 8,5 / 1,4 % |
| Boxeur (1 350, 3,3) | 47 / 18 / 7 % | 36 / 10 / 2,5 % |
| Équilibré (1 730, 2,9) | 74 / 48 / 28 % | 57 / 27 / 8,7 % |
| Échecs (1 920, 2,1) | 76 / 52 / 29 % | 52 / 21 / 5,2 % |

## 4. Limites

- **Peu de données.** Il y a 45 combats où les deux combattants sont notés, et 54 seniors notés dans les grandes catégories, presque tous des hommes. Les notes ont été saisies après le tournoi (le 24 novembre, plus 17 le 4 décembre). Les combattants notés sont plutôt ceux qui sont allés loin (32 médaillés sur 54).
- **Réglé surtout sur les mêmes données.** Seuls les 18 combats ajoutés le 4 décembre forment un vrai test hors échantillon, et il est favorable. Il faut revérifier au prochain tournoi, avec des notes saisies avant les combats.
- **Formats 9 et 11 rounds non testés.** Leurs valeurs sont une simple extrapolation de la règle du 7 rounds.
- **Écarts restants.** Le meilleur boxeur gagne encore plus souvent que prévu (28 contre 23,5). Les profils échecs restent surestimés (7,9 médailles et 2 ors attendus, contre 6 et 0 en réalité). Les fins au R1 sont volontairement sous le réel (2 % contre 7 %).
- **Population reconstruite.** Les scripts d'origine (population.py, sim_population.py) n'étaient pas accessibles. Avec l'ancien modèle, la population reconstruite redonne l'ancienne carte à environ 2 points près.

Code et données : fichiers du projet, `wcbo-2026/model_check/` (`sim/model2.py` pour le modèle paramétré, `sim/carte.py` pour la population et le tableau de 8, `sim/allnums.py` pour les chiffres de la section 3, `sim/refit.py` pour la nouvelle recherche de réglage, `evaluations_seniors.csv` pour les évaluations).

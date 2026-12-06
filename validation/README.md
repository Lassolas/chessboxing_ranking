# Résultats réels de validation

**Les données sont privées** (elles contiennent les évaluations des
combattants) : elles sont dans le dépôt privé `chessboxing_scores`, dossier
`validation/`, à cloner à côté de celui-ci (ou chemin dans
`CBX_VALIDATION_DIR`). Sans elles, `npm test` saute la validation (cas de la CI).

Chaque sous-dossier de ce dossier privé est un tournoi. `npm run validate` rejoue chaque combat
avec les poids officiels (`model/weights.json`) et écrit :

- `report.md` : scores (Brier, log-loss, favoris, calibration, fins
  de combat) et **explication combat par combat** (pourquoi le favori, fin la
  plus probable, résultat réel, surprises) ;
- `reference.json` : les mêmes scores en machine, avec la version et
  l'empreinte des poids. `npm test` vérifie qu'ils sont à jour.

Seuls les combats où les deux combattants ont un Elo **et** un niveau de boxe
comptent. Les couleurs ne sont pas connues : chaque combat est calculé couleurs
non tirées.

## Ajouter un tournoi

Créer `chessboxing_scores/validation/<annee>-<tournoi>/` avec deux fichiers CSV (séparateur
virgule, pas de virgule dans les champs) :

**`fighters.csv`**

| Colonne | Contenu |
|---|---|
| `fighter_id` | Identifiant anonyme (`F001`…) |
| `category` | Catégorie de poids |
| `elo` | Elo échecs (vide si non noté) |
| `box` | Niveau de boxe 0–5 (vide si non noté) |

**`fights.csv`**

| Colonne | Contenu |
|---|---|
| `fight_id` | Identifiant du combat |
| `category`, `stage` | Catégorie, tour (`last16`, `quarter`, `semi`, `final`) |
| `format` | Nombre de rounds de combat : 5, 7, 9 ou 11 |
| `a`, `b` | `fighter_id` des deux combattants |
| `winner` | `A` ou `B` |
| `method` | Libre (Checkmate, Time, TKO…) |
| `end_round` | Round de la fin (1 = premier round d'échecs ; décision = format + 1), vide si inconnu |
| `ended_by` | `chess`, `boxing` ou `decision`, vide si inconnu |

Puis `npm run validate`, vérifier le rapport, ajouter une ligne au CHANGELOG si
les données changent l'analyse, `npm test`, commit et push.

**Pas de vrais noms dans le repo** (il est public). La table identifiant ↔ nom
reste en local dans `validation/<tournoi>/names.private.csv`, ignoré par git.

## worlds-2026

Championnats du monde WCBO, Istanbul, 17 au 21 novembre 2026 : 82 combats
seniors (hommes et femmes) sans forfaits ni exhibitions, résultats tirés des
streams et des tableaux. Les 5 rounds sont les tours jusqu'aux demies, les
finales en 7 rounds. 59 seniors ont été notés après le tournoi (24 novembre et
4 décembre 2026), d'où 45 combats notés. Le combat WC26-054 a un vainqueur mais
pas de fin connue (fin non diffusée).

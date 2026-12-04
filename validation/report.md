# Validation des poids officiels

<!-- Fichier généré par `npm run validate` : ne pas modifier à la main. -->

- **Version des poids :** `2026.12-istanbul` (2026-12-04), empreinte `95ff4b44adc99eaf`
- **Résumé :** Recalibrage sur les Championnats du monde WCBO d'Istanbul 2026 (boxe x2, boxPace 4->8, échecs sous stress).
- **Calibrage :** [model/calibrations/2026-12-istanbul.md](../model/calibrations/2026-12-istanbul.md)
- **Poids :** [model/weights.json](../model/weights.json), historique dans [model/CHANGELOG.md](../model/CHANGELOG.md)

Le modèle du site (`src/model.js`) est rejoué sur chaque résultat réel de `validation/`, couleurs non tirées.

## worlds-2026

82 combats, dont **45 où les deux combattants sont notés** (seuls ceux-là comptent).

### Scores

| Mesure | Valeur |
|---|---|
| Brier par combat (pile ou face = 0,250 ; plus bas = mieux) | 0.127 |
| Log-loss par combat (pile ou face = 0,693) | 0.411 |
| Favori vainqueur | 38 sur 45 (attendu 34.4) |
| Surprises | 7 |
| Meilleur boxeur vainqueur | 28 sur 42 (attendu 23.5) |
| Plus fort Elo vainqueur | 24 sur 43 (attendu 25.3) |

### Calibration

| Tranche | Combats | Favori gagne | Attendu |
|---|---|---|---|
| Favori à 50-65 % | 11 | 8 | 6.4 |
| Favori à 65-80 % | 13 | 10 | 9.2 |
| Favori à 80-100 % | 21 | 20 | 18.7 |

### Comment les combats se terminent

| Fin | Modèle | Réel |
|---|---|---|
| Échecs | 28.4 | 28 |
| Boxe (arrêt) | 15.3 | 16 |
| Décision aux points | 0.3 | 0 |

**5 rounds** (36 combats notés, fin connue)

| Round | Modèle | Réel |
|---|---|---|
| R1 | 2 % | 6 % (2) |
| R2 | 31 % | 36 % (13) |
| R3 | 46 % | 36 % (13) |
| R4 | 3 % | 0 % (0) |
| R5 | 18 % | 22 % (8) |
| Décision | 0 % | 0 % (0) |

**7 rounds** (8 combats notés, fin connue)

| Round | Modèle | Réel |
|---|---|---|
| R1 | 2 % | 0 % (0) |
| R2 | 30 % | 25 % (2) |
| R3 | 12 % | 0 % (0) |
| R4 | 7 % | 13 % (1) |
| R5 | 24 % | 50 % (4) |
| R6 | 2 % | 0 % (0) |
| R7 | 21 % | 13 % (1) |
| Décision | 2 % | 0 % (0) |

### Combat par combat

A et B : identifiant, Elo / boxe. « Pourquoi » donne les écarts qui font le favori. P(fin) = probabilité que le combat se termine aux échecs / en boxe / à la décision. Les noms ne sont pas publiés (identifiants dans `fighters.csv`).

| Combat | Catégorie | Tour | Rounds | A | B | Pourquoi | P(A gagne) | P(fin) échecs / boxe / déc. | Fin la plus probable | Réel | |
|---|---|---|---|---|---|---|---|---|---|---|---|
| WC26-004 | Men -57 | quarter | 5 | F016 · 2100 / 2.3 | F057 · 1410 / 3 | boxe B +0.7, échecs A +690 | **83 %** | 84 % / 16 % / 0 % | A échecs R3 (74 %) | A, échecs R3 | ok |
| WC26-005 | Men -57 | semi | 5 | F005 · 1120 / 4 | F004 · 1810 / 2.9 | boxe A +1.1, échecs B +690 | **46 %** | 55 % / 45 % / 0 % | B échecs R3 (50 %) | A, échecs R1 | ⚠️ surprise |
| WC26-006 | Men -57 | semi | 5 | F016 · 2100 / 2.3 | F065 · 1810 / 3 | boxe B +0.7, échecs A +290 | **71 %** | 81 % / 19 % / 1 % | A échecs R3 (44 %) | A, échecs R3 | ok |
| WC26-007 | Men -57 | final | 7 | F005 · 1120 / 4 | F016 · 2100 / 2.3 | boxe A +1.7, échecs B +980 | **85 %** | 16 % / 84 % / 0 % | A boxe R2 (79 %) | A, boxe R2 | ok |
| WC26-008 | Men -61 | quarter | 5 | F002 · 1530 / 2.3 | F077 · 1430 / 2 | échecs A +100 | **68 %** | 93 % / 6 % / 1 % | A échecs R5 (47 %) | A, échecs R5 | ok |
| WC26-009 | Men -61 | quarter | 5 | F081 · 1720 / 2.5 | F098 · 1680 / 3.9 | boxe B +1.4 | **14 %** | 25 % / 75 % / 0 % | B boxe R2 (63 %) | B, boxe R2 | ok |
| WC26-010 | Men -61 | quarter | 5 | F041 · 1870 / 3.2 | F043 · 920 / 3.6 | boxe B +0.4, échecs A +950 | **91 %** | 90 % / 10 % / 0 % | A échecs R3 (86 %) | B, boxe R2 | ⚠️ surprise |
| WC26-011 | Men -61 | semi | 5 | F086 · 2060 / 3.5 | F002 · 1530 / 2.3 | boxe A +1.2, échecs A +530 | **97 %** | 51 % / 49 % / 0 % | A boxe R2 (45 %) | A, boxe R2 | ok |
| WC26-012 | Men -61 | semi | 5 | F043 · 920 / 3.6 | F098 · 1680 / 3.9 | échecs B +760 | **4 %** | 91 % / 9 % / 0 % | B échecs R3 (83 %) | B, échecs R5 | ok |
| WC26-013 | Men -61 | final | 7 | F098 · 1680 / 3.9 | F086 · 2060 / 3.5 | boxe A +0.4, échecs B +380 | **26 %** | 81 % / 18 % / 1 % | B échecs R5 (39 %) | B, échecs R5 | ok |
| WC26-016 | Men -65 | quarter | 5 | F069 · 2000 / 3.8 | F046 · 1230 / 3.6 | échecs A +770 | **96 %** | 93 % / 7 % / 0 % | A échecs R3 (84 %) | A, échecs R5 | ok |
| WC26-018 | Men -65 | semi | 5 | F035 · 2330 / 2.2 | F087 · 2000 / 3.5 | boxe B +1.3, échecs A +330 | **33 %** | 38 % / 62 % / 0 % | B boxe R2 (52 %) | B, boxe R2 | ok |
| WC26-019 | Men -65 | semi | 5 | F034 · 2030 / 3 | F069 · 2000 / 3.8 | boxe B +0.8 | **37 %** | 66 % / 32 % / 2 % | A échecs R5 (41 %) | B, boxe R2 | ok |
| WC26-020 | Men -65 | final | 7 | F087 · 2000 / 3.5 | F069 · 2000 / 3.8 | niveaux proches | **41 %** | 74 % / 16 % / 10 % | B échecs R7 (48 %) | B, boxe R2 | ok |
| WC26-023 | Men -69 | quarter | 5 | F031 · 860 / 2.9 | F073 · 1210 / 2.9 | échecs B +350 | **14 %** | 95 % / 5 % / 0 % | B échecs R3 (71 %) | B, échecs R3 | ok |
| WC26-024 | Men -69 | quarter | 5 | F033 · 2080 / 2.8 | F091 · 2210 / 2.7 | échecs B +130 | **31 %** | 92 % / 6 % / 2 % | B échecs R5 (58 %) | A, échecs R5 | ⚠️ surprise |
| WC26-025 | Men -69 | semi | 5 | F027 · 1300 / 4 | F078 · 1660 / 4.1 | échecs B +360 | **13 %** | 92 % / 8 % / 0 % | B échecs R3 (63 %) | B, échecs R3 | ok |
| WC26-027 | Men -69 | final | 7 | F078 · 1660 / 4.1 | F033 · 2080 / 2.8 | boxe A +1.3, échecs B +420 | **82 %** | 21 % / 79 % / 0 % | A boxe R2 (58 %) | A, boxe R4 | ok |
| WC26-029 | Men -74 | last16 | 5 | F058 · 1330 / 3.1 | F090 · 1770 / 2.3 | boxe A +0.8, échecs B +440 | **27 %** | 78 % / 21 % / 0 % | B échecs R3 (59 %) | B, échecs R1 | ok |
| WC26-032 | Men -74 | last16 | 5 | F082 · 1310 / 3.3 | F037 · 1210 / 2.9 | boxe A +0.4, échecs A +100 | **68 %** | 88 % / 11 % / 1 % | A échecs R3 (46 %) | A, boxe R2 | ok |
| WC26-033 | Men -74 | last16 | 5 | F052 · 1350 / 2.6 | F070 · 2050 / 2.3 | boxe A +0.3, échecs B +700 | **7 %** | 94 % / 6 % / 0 % | B échecs R3 (83 %) | B, échecs R3 | ok |
| WC26-034 | Men -74 | last16 | 5 | F045 · 1660 / 3 | F023 · 940 / 4.2 | boxe B +1.2, échecs A +720 | **46 %** | 47 % / 53 % / 0 % | B boxe R2 (52 %) | B, boxe R2 | ok |
| WC26-035 | Men -74 | quarter | 5 | F074 · 2280 / 3.2 | F023 · 940 / 4.2 | boxe B +1.0, échecs A +1340 | **62 %** | 62 % / 38 % / 0 % | A échecs R3 (59 %) | A, échecs R3 | ok |
| WC26-036 | Men -74 | quarter | 5 | F090 · 1770 / 2.3 | F083 · 1140 / 4.5 | boxe B +2.2, échecs A +630 | **5 %** | 6 % / 94 % / 0 % | B boxe R2 (93 %) | B, boxe R2 | ok |
| WC26-037 | Men -74 | quarter | 5 | F067 · 1910 / 2.8 | F082 · 1310 / 3.3 | boxe B +0.5, échecs A +600 | **86 %** | 89 % / 11 % / 0 % | A échecs R3 (75 %) | A, échecs R3 | ok |
| WC26-038 | Men -74 | quarter | 5 | F020 · 1590 / 4 | F070 · 2050 / 2.3 | boxe A +1.7, échecs B +460 | **85 %** | 16 % / 84 % / 0 % | A boxe R2 (80 %) | A, boxe R2 | ok |
| WC26-039 | Men -74 | semi | 5 | F020 · 1590 / 4 | F067 · 1910 / 2.8 | boxe A +1.2, échecs B +320 | **63 %** | 42 % / 58 % / 0 % | A boxe R2 (50 %) | A, boxe R2 | ok |
| WC26-040 | Men -74 | semi | 5 | F083 · 1140 / 4.5 | F074 · 2280 / 3.2 | boxe A +1.3, échecs B +1140 | **62 %** | 38 % / 62 % / 0 % | A boxe R2 (61 %) | A, boxe R2 | ok |
| WC26-041 | Men -74 | final | 7 | F083 · 1140 / 4.5 | F020 · 1590 / 4 | boxe A +0.5, échecs B +450 | **31 %** | 76 % / 24 % / 0 % | B échecs R5 (40 %) | B, échecs R5 | ok |
| WC26-047 | Men -79 | last16 | 5 | F007 · 1660 / 2.8 | F029 · 1800 / 2.3 | boxe A +0.5, échecs B +140 | **36 %** | 87 % / 11 % / 1 % | B échecs R5 (46 %) | B, échecs R3 | ok |
| WC26-048 | Men -79 | quarter | 5 | F024 · 2020 / 2.9 | F019 · 2080 / 3.9 | boxe B +1.0, échecs B +60 | **21 %** | 51 % / 47 % / 1 % | B boxe R2 (36 %) | B, échecs R5 | ok |
| WC26-049 | Men -79 | quarter | 5 | F029 · 1800 / 2.3 | F025 · 1190 / 4.1 | boxe B +1.8, échecs A +610 | **14 %** | 15 % / 85 % / 0 % | B boxe R2 (84 %) | B, échecs R5 | ok |
| WC26-052 | Men -79 | semi | 5 | F025 · 1190 / 4.1 | F019 · 2080 / 3.9 | échecs B +890 | **7 %** | 92 % / 8 % / 0 % | B échecs R3 (86 %) | B, échecs R3 | ok |
| WC26-053 | Men -79 | semi | 5 | F053 · 1950 / 3.9 | F039 · 1690 / 4 | échecs A +260 | **80 %** | 91 % / 9 % / 1 % | A échecs R3 (48 %) | A, échecs R5 | ok |
| WC26-054 | Men -79 | final | 7 | F019 · 2080 / 3.9 | F053 · 1950 / 3.9 | échecs A +130 | **65 %** | 82 % / 11 % / 7 % | A échecs R7 (48 %) | A, fin inconnue | ok |
| WC26-057 | Men -85 | quarter | 5 | F061 · 2070 / 3.6 | F080 · 1500 / 3.5 | échecs A +570 | **94 %** | 93 % / 7 % / 0 % | A échecs R3 (75 %) | A, échecs R3 | ok |
| WC26-059 | Men -85 | semi | 5 | F061 · 2070 / 3.6 | F084 · 2220 / 2.3 | boxe A +1.3, échecs B +150 | **76 %** | 33 % / 66 % / 1 % | A boxe R2 (53 %) | A, échecs R3 | ok |
| WC26-061 | Men -85 | final | 7 | F061 · 2070 / 3.6 | F089 · 1750 / 4 | boxe B +0.4, échecs A +320 | **70 %** | 79 % / 19 % / 2 % | A échecs R5 (35 %) | B, échecs R5 | ⚠️ surprise |
| WC26-066 | Men -92 | quarter | 5 | F059 · 1210 / 2.8 | F055 · 1600 / 2.5 | échecs B +390 | **14 %** | 93 % / 7 % / 0 % | B échecs R3 (67 %) | B, échecs R3 | ok |
| WC26-067 | Men -92 | quarter | 5 | F064 · 1600 / 2.7 | F038 · 1800 / 2.4 | boxe A +0.3, échecs B +200 | **26 %** | 92 % / 7 % / 1 % | B échecs R3 (46 %) | A, échecs R3 | ⚠️ surprise |
| WC26-069 | Men -92 | semi | 5 | F055 · 1600 / 2.5 | F049 · 1580 / 4 | boxe B +1.5 | **10 %** | 19 % / 81 % / 0 % | B boxe R2 (69 %) | B, boxe R2 | ok |
| WC26-070 | Men -92 | semi | 5 | F040 · 880 / 5 | F064 · 1600 / 2.7 | boxe A +2.3, échecs B +720 | **95 %** | 6 % / 94 % / 0 % | A boxe R2 (94 %) | A, boxe R2 | ok |
| WC26-071 | Men -92 | final | 7 | F049 · 1580 / 4 | F040 · 880 / 5 | boxe B +1.0, échecs A +700 | **41 %** | 44 % / 56 % / 0 % | B boxe R2 (46 %) | A, échecs R5 | ⚠️ surprise |
| WC26-073 | Men -100 | final | 7 | F050 · 1540 / 4 | F063 · 1500 / 4.3 | niveaux proches | **47 %** | 77 % / 18 % / 5 % | A échecs R7 (41 %) | A, échecs R7 | ⚠️ surprise |
| WC26-074 | Men +100 | semi | 5 | F032 · 1500 / 4 | F075 · 1500 / 4 | niveaux proches | **50 %** | 90 % / 8 % / 2 % | A échecs R5 (51 %) | B, échecs R5 | ok |

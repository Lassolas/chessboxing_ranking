# Chessboxing Rating: how the probabilities are computed

This document describes the model behind the Chessboxing Rating app: how a fight
is simulated round by round, how the star rating is built, which assumptions the
model makes, where it is known to be wrong, and what could improve it.

Code references point to `src/model.js` (the fight model), `src/grid.js` (star
rating and chances map) and `src/main.js` (what the page shows).

All example numbers below were produced by the current code with its default
values, for a 7-round fight with colours not drawn, unless stated otherwise.

---

## 1. Inputs

Each fighter has two numbers.

| Input | Range | Meaning |
|---|---|---|
| Chess | 800–2400 ELO, in steps of 10 | Standard chess rating. Internally converted to a chess level `c = (ELO − 800) × 7 / 1600`, so one level is ≈ 229 ELO and the scale runs 0–7. |
| Boxing | 0–5, in steps of 0.1 | Boxing level, named by the highest step reached: 0 Never boxed, 1 Gym boxer, 1.5 Technical sparrer, 2 Regular sparrer, 2.5 Interclub boxer, 3 Amateur fighter, 3.5 Active amateur, 4 Experienced amateur, 4.5 National amateur, 5 Elite / Pro. |

Plus two fight settings:

- **Round format:** 5, 7, 9 or 11 fighting rounds. Rounds alternate chess and
  boxing, starting and ending with chess.
- **Your pieces:** white, black, or not drawn yet.

### 1.1 Both scales are even

Like ELO, both scales are designed so that one step changes the odds by the same
factor wherever you start: going from Never boxed to Gym boxer is worth as much as
going from Experienced amateur to Elite / Pro. This is a deliberate design choice, not an
approximation. The one exception is boxing below level 1 (never really sparred),
which is penalized extra in the ring (section 4).

For reference, in the Istanbul-recalibrated model one boxing level shifts the odds of a decided boxing
round by a factor e^(2a) with a ≈ 2.14–2.75, which is about as much as 740–950 ELO
shifts a chess game under the ELO formula.

---

## 2. One round

Every round, including the final boxing decision, has three possible outcomes:
you win the fight in this round, your opponent wins it, or the fight goes on.

```
you win : they win : fight goes on  =  e^(+s) : e^(−s) : k

s = a × (your level − opponent's level)      chess levels in chess rounds,
                                             boxing levels in boxing rounds
```

So the probabilities for that round, given the fight is still on, are:

```
P(you win round)    = e^s  / (e^s + e^−s + k)
P(they win round)   = e^−s / (e^s + e^−s + k)
P(fight continues)  = k    / (e^s + e^−s + k)
```

- **a** is how much the level gap matters in that round. A large `a` means the
  stronger fighter almost always wins the round when it is decided.
- **k** is how hard it is to finish the fight in that round. Early chess rounds
  have a very large `k` because games rarely end in the first minutes. The final
  boxing decision has `k = 0`, so someone always wins it on points.
  A fight reaches the decision when the chess game ends in a **draw**: the
  boxing points then decide the winner.
- With equal levels (`s = 0`) each fighter wins a decided round 50/50, and the
  round is decided with probability `2 / (2 + k)`.

A chess round only looks at the chess gap and a boxing round only at the boxing
gap. The data table the model was fitted on has exactly this structure (checked by
`verify_structure()` in `computations/fit_round_model.py`).

### 2.1 Chaining the rounds

Rounds are chained: a round only matters if the fight is still on.

```
still_on(0) = 1
you_win(r)  = still_on(r − 1) × P(you win round r)
they_win(r) = still_on(r − 1) × P(they win round r)
still_on(r) = still_on(r − 1) × P(fight continues in round r)

P(you win the fight) = Σ you_win(r) over all rounds, including the decision
```

Because the decision has `k = 0`, `still_on` is 0 after it and the two winning
probabilities add up to 100 %.

From the same numbers the app derives:

| Shown as | Computed as |
|---|---|
| You win in the ring | Σ `you_win(r)` over boxing rounds and the decision |
| You win at the board | Σ `you_win(r)` over chess rounds |
| You lose at the board / in the ring | same with `they_win(r)` |
| Expected length | Σ r × (`you_win(r)` + `they_win(r)`). The decision counts as round N + 1; the page caps the value at N. |
| Still on (round table) | `still_on(r)` |

Code: `matchupProbsForSide()` and `getWinBreakdown()` in `src/model.js`.

---

## 3. Round values per format

`a` and `k` for every round of every format live in `ROUND_CONFIGS` in
`src/model.js`.

### 3.1 Where they come from

The round parameters were built in two stages:

1. **Initial table fit:** the 7-round values were fitted on a table of per-round
   probabilities (`computations/Probability_winning_per_round.csv`, 165 rows:
   boxing gap −5…5 × chess gap −7…7, for 8 rounds) using the "SoftmaxLinear"
   shape (`computations/fit_round_model.py`). 11 rounds was set by hand, 9 rounds
   interpolated halfway between 7 and 11 by round role, and 5 rounds extrapolated
   and retuned by hand.
2. **Istanbul 2026 recalibration (current model):** recalibrated on 82 real senior
   fights from the WCBO World Championships in Istanbul (Nov 2026), including 45
   fights where both fighters were rated (27 used for tuning + 18 out-of-sample
   validation fights, Brier 0.108 vs 0.116 before). See `docs/istanbul-2026/modele_final_istanbul.md`
   for the full derivation and validation:
   - **Boxing rounds (including decision):** `a × 2` (and `LEVEL.boxPace` doubled
     from 4 to 8 to keep stoppage rates realistic).
   - **Chess rounds under stress:** `a × 0.3` in R1, `a × 0.7` in later chess
     rounds (early blunders/time pressure dilute the ELO gap).
   - **Chess continuation `k`:** in 5 rounds, R1 `× 0.35` (capped under 3 % R1
     finishes) and R3/R5 `× 0.15`; in 7 rounds (and extrapolated to 9/11 rounds),
     R1 `× 1` and later chess rounds `× 0.4`.

7-round chess values from the initial table fit to the current Istanbul-calibrated model:

| Round | a fitted | k fitted | a now | k now |
|---|---|---|---|---|
| R1 | 0.4516 | 124.2 | 0.12 | 80.207 |
| R3 | 0.3974 | 7.9 | 0.399 | 24 |
| R5 | 0.6434 | 2.1 | 0.567 | 3.852 |
| R7 | 0.3801 | 0.4 | 0.819 | 0.25676 |

### 3.2 Key chess rounds (time wins & stress)

Chess games in real fights finish earlier than in the original table (39 % of
5-round fights at Istanbul ended in R3), driven by stress and post-boxing fatigue
rather than pure ELO skill. Lowering `k` in later chess rounds reproduces the real
round-of-finish distribution, while scaling chess `a` down (`× 0.3` in R1, `× 0.7`
thereafter) prevents stronger chess players from winning too fast and keeps upset
rates aligned with real fights. In 7-round finals, R1 keeps `k = 80.207` (no R1
finishes were observed in 14 finals).

The third boxing round (R6 in 7, 9 and 11-round fights) uses `k = 15` (down from
the initial 38.3) so a better boxer can still finish a long fight in the ring.

### 3.3 Why more rounds favour the boxer

More rounds mean more boxing rounds, and more chess time for the weaker chess
player to stall. So a fight between a strong chess player and a strong boxer tilts
towards the boxer as the format gets longer. This is intended. Example: a 2400 ELO
novice boxer against an 800 ELO professional wins 2.5 % over 7 rounds and 0.1 %
over 11.

### 3.4 Current values

The base values describe a club-level fight; section 4 adjusts `k` (and adds the
white edge) for other levels.

#### 5 rounds (early-stoppage threshold: 3 expected rounds)

| Round | Type | a | k |
|---|---|---|---|
| R1 | chess | 0.159 | 91 |
| R2 | boxing | 2.1378 | 8.077 |
| R3 | chess | 0.63 | 3 |
| R4 | boxing | 2.339 | 15.236 |
| R5 | chess | 0.98 | 0.072 |
| Decision | boxing | 5.08 | 0 |

#### 7 rounds (threshold: 4)

| Round | Type | a | k |
|---|---|---|---|
| R1 | chess | 0.12 | 80.207 |
| R2 | boxing | 2.1378 | 8.077 |
| R3 | chess | 0.399 | 24 |
| R4 | boxing | 2.339 | 15.236 |
| R5 | chess | 0.567 | 3.852 |
| R6 | boxing | 2.7468 | 15 |
| R7 | chess | 0.819 | 0.25676 |
| Decision | boxing | 3.4 | 0 |

#### 9 rounds (threshold: 5, extrapolated from 7R rule)

| Round | Type | a | k |
|---|---|---|---|
| R1 | chess | 0.075 | 320 |
| R2 | boxing | 2.1378 | 8.077 |
| R3 | chess | 0.252 | 32 |
| R4 | boxing | 2.339 | 15.236 |
| R5 | chess | 0.357 | 5.12 |
| R6 | boxing | 2.7468 | 15 |
| R7 | chess | 0.511 | 1.024 |
| R8 | boxing | 3.2 | 45 |
| R9 | chess | 0.728 | 0.208 |
| Decision | boxing | 3.8 | 0 |

#### 11 rounds (threshold: 6, extrapolated from 7R rule)

| Round | Type | a | k |
|---|---|---|---|
| R1 | chess | 0.06 | 1280 |
| R2 | boxing | 2.1378 | 8.077 |
| R3 | chess | 0.203 | 102.4 |
| R4 | boxing | 2.339 | 15.236 |
| R5 | chess | 0.35 | 20.64 |
| R6 | boxing | 2.7468 | 15 |
| R7 | chess | 0.406 | 4 |
| R8 | boxing | 3.2 | 45 |
| R9 | chess | 0.581 | 0.8 |
| R10 | boxing | 3.8 | 55 |
| R11 | chess | 0.833 | 0.2 |
| Decision | boxing | 4.4 | 0 |

---

## 4. Level adjustments

The fitted values describe a club-level fight (about 1486 ELO, Amateur boxers).
Real fights behave differently at other levels and gaps, so these adjustments use
the two fighters' **average** chess level `m` (0–7), their chess gap `Δc`, their
**average** boxing level `n` (0–5) and their boxing gap `Δb`.
The values are fixed in `LEVEL` in `src/model.js`.

```
chess rounds:   k × e^(0.2 × (m − 3))     longer games between strong players
                  × e^(−0.5 × |Δc|)       from round 2 of chess on (not round 1):
                                          a big mismatch collapses fast
boxing rounds:  k × e^(−0.4 × (n − 2))    more stoppages between strong boxers
                  × 8 × e^(−0.9 × |Δb|)   close boxers rarely stop each other
                                          early; a big mismatch is a quick KO
boxing gap:     uses ring levels, b − 1.5 × (1 − b) below level 1
white edge:     s + w for white, s − w for black, in chess rounds only
                w = 0.1 × min(1, 0.2 + 0.8 × m / 5)
```

- **Chess game length.** Beginners blunder early and games end at the board
  quickly; strong players' games last, so more of their fights reach the ring and
  the decision. At m = 3 (club level) the factor is 1.
- **Chess mismatch.** A clearly better chess player finishes the game quickly,
  and can force a win on time in the key rounds. This applies to every chess
  round except the first: in round 1 players stall in the opening and mates are
  rare. Example, 1800 vs 800 ELO with equal Regular sparrer boxing (2.0), 7 rounds:
  the fight reaches round 4 26 % of the time and the 1800 player wins 95 %.
- **Boxing gap.** Between close boxers stoppages are rare and fights go long;
  a big boxing mismatch ends in a quick knockout. The pace factor was doubled
  from 4 to 8 in the Istanbul 2026 recalibration to offset the doubled boxing
  weights `a` and keep overall stoppage rates aligned with observed fights (~40 %):
  with a one-level gap the factor is 3.3, with a two-level gap 1.32, with a
  three-level gap 0.54.
- **Novice penalty.** A fighter below boxing level 1 has never really sparred
  and is very easy to knock out, more than the even scale says. In the ring
  their level counts as b − 1.5 × (1 − b): level 0 fights like −1.5, level 0.5
  like −0.25. Example, 7 rounds: a 2400 ELO fighter with boxing 0 against a
  1000 ELO Regular sparrer (2.0) wins only 2.3 %, and the opponent knocks them
  out in round 2 97 % of the time.
- **Stoppage rate.** Novices rarely stop each other; experienced amateurs and
  pros often do. At n = 2 the factor is 1.
- **White edge.** White has a first-move advantage that grows with chess level.
  At full strength (w = 0.1, from Expert, m ≥ 5) white wins 55 % of equal fights
  that are decided at the board; total beginners get a fifth of it.

Effect on an equal 7-round fight:

| Both fighters | Ends at the board | Ends by stoppage | Boxing decision | Expected length |
|---|---|---|---|---|
| Beginners (1028 ELO, Gym boxer 1.0) | 93 % | 3 % | 4 % | 5.5 |
| Club (1486 ELO, Regular sparrer 2.0) | 88 % | 5 % | 6 % | 5.8 |
| Strong (1942 ELO, Amateur 3.0) | 82 % | 8 % | 10 % | 6.1 |
| Elite (2400 ELO, Elite / Pro 5.0) | 69 % | 17 % | 14 % | 6.0 |

White against black in an equal 7-round fight:

| Both fighters | White wins | Black wins | White's share of board finishes |
|---|---|---|---|
| Beginners | 51.7 % | 48.3 % | 51.8 % |
| Club | 53.0 % | 47.0 % | 53.4 % |
| Strong | 54.1 % | 45.9 % | 55.0 % |

The data table itself lists fighter A as white and gives white 51.4 % in an equal
fight.

---

## 5. Colours

- **White** or **Black** selected: the white edge `w` is added for you or for your
  opponent in every chess round.
- **Not drawn:** the fight is computed once with you as white and once as black,
  and every probability is the average of the two. The page also shows both
  numbers ("With white 40 % · with black 37 %").

The star rating always uses "not drawn", so it never depends on a coin toss.

---

## 6. Worked example

You: 1500 ELO, boxing 2.0 (Regular sparrer). Opponent: 1810 ELO, boxing 1.2 (Gym boxer).
7 rounds, colours not drawn.

- m = (3.06 + 4.42) / 2 ≈ 3.7 and the chess gap is 1.36 levels, so chess `k`
  × 1.15 in round 1 and × 1.15 × e^(−0.5 × 1.36) ≈ 0.58 from round 3 on.
- n = (2.0 + 1.2) / 2 = 1.6 and the boxing gap is 0.8, so boxing `k`
  × 1.17 × 8 × e^(−0.9 × 0.8) ≈ 4.57.
- White edge w ≈ 0.079.

| Round | Type | You win | They win | Still on |
|---|---|---|---|---|
| R1 | chess | 0.9 % | 1.2 % | 97.9 % |
| R2 | boxing | 12.7 % | 0.4 % | 84.7 % |
| R3 | chess | 3.0 % | 8.9 % | 72.9 % |
| R4 | boxing | 6.2 % | 0.1 % | 66.5 % |
| R5 | chess | 6.3 % | 29.3 % | 30.8 % |
| R6 | boxing | 3.6 % | 0.0 % | 27.2 % |
| R7 | chess | 2.6 % | 23.4 % | 1.2 % |
| Decision | boxing | 1.2 % | 0.0 % | 0.0 % |

Result: you win **36.5 %** (38.2 % as white, 34.7 % as black). You win in the ring
23.6 % and at the board 12.8 %; you lose at the board 62.9 % and in the ring 0.6 %.
Expected length 4.8 rounds.

The game plan on the page follows from this table: your best round is R2 and the
danger rounds are R5 and R7 (section 8.3).

---

## 7. Star rating

### 7.1 Goal and why it cannot be exact

The ideal would be "a fighter with more stars always has more than 50 % to win".
That is impossible with this model, because the relation "beats with more than
50 %" has **rock-paper-scissors cycles**. Example, 7 rounds, colours not drawn:

- 2100 ELO / boxing 0 beats 1600 ELO / boxing 0.5 with 54 %
- 1600 ELO / boxing 0.5 beats 1100 ELO / boxing 1 with 51 %
- 1100 ELO / boxing 1 beats 2100 ELO / boxing 0 with 95 %

The cause is that the chess advantage flattens out: a small chess edge is worth
about as much as a boxing level, but a huge chess edge is only worth about two
boxing levels, because the boxer gets several chances to stop the fight before the
chess game is over. Forcing the exact rule would put almost every profile on the
same star level.

### 7.2 Population-weighted domination (Copeland) rating

Instead the stars follow a **population-weighted** domination ranking:

1. Build the grid of all profiles: 36 chess steps (every 0.2 level ≈ 46 ELO) ×
   26 boxing steps (every 0.2) = 936 profiles.
2. Weight each grid profile by the estimated full chessboxing population density
   (`POP_MODEL` in `src/grid.js`): bivariate normal with **Elo ~ N(1500, 500)**,
   **Boxing ~ N(2.6, 1.55)**, and **ρ = −0.15**, clipped to the grid and
   normalized to 1. This places club players (1500 / 2.0) around 1.7 ★, Worlds
   Bronze medalists around 3.5–3.7 ★, Silver around 4.2 ★, and Gold median
   around 4.5 ★ (leaving headroom below 5.0 ★ for theoretical elites).
3. Let every profile fight every other one (colours not drawn) and sum the
   population weight of the profiles it beats with more than 50 % (ties count
   half).
4. Rank profiles by that beaten population share, weighted by the population
   CDF (ties share the midpoint).
5. Stars = `rank × 5`, so 0 to 5 stars. "Top X %" is `(1 − rank) × 100`.

A profile between grid steps (the sliders move every 10 ELO and 0.1 boxing
level) is placed the same way: sum the population weight of the grid profiles it
beats, and locate that score in the weighted population CDF.

The stars depend on the round format, since the fights do.

Code: `POP_MODEL`, `ensureRank()` and `rankAt()` in `src/grid.js`.

### 7.3 Guarantees

- More chess or more boxing never lowers your stars (the model is monotonic in
  both).
- About **94–96 %** of all profile pairs respect "more stars wins" (93.8 % in 5
  rounds, 95.4 % in 7, 95.9 % in 9, 96.1 % in 11).
- Worst-case rock-paper-scissors gap across the entire grid: 1.57 stars in 5
  rounds, 1.24 in 7, 1.02 in 9, 0.97 in 11.

---

## 8. What the page derives from the model

### 8.1 Verdict

| Win chance | Label |
|---|---|
| > 70 % | Clear favourite |
| > 55 % | Favourite |
| 45–55 % | Even fight |
| > 30 % | Underdog |
| ≤ 30 % | Long shot |

### 8.2 Fighter type

Using chess level / 7 and boxing level / 5 (both 0–1):

- **Complete fighter:** both ≥ 0.7
- **Tactician:** chess share exceeds boxing share by more than 0.15
- **Brawler:** boxing share exceeds chess share by more than 0.15
- **Balanced fighter:** otherwise

### 8.3 Game plan

- **Your edge / theirs:** the discipline where you win more (ring or board), and
  the one where you lose more.
- **Best rounds / danger rounds:** rounds that carry at least a quarter of your
  total win (or loss) chance, at most two, in fight order.

### 8.4 Training levers

- **Fastest way to more stars:** your stars after +1 boxing level and after +1
  chess level (≈ +230 ELO), capped at the top of each scale.
- **To beat this opponent, train:** your win chance against the current opponent
  after the same two steps.

### 8.5 Chances map filters

- **Good Matchmaking:** dims opponents unless boxing gap ≤ 1.5, win chance
  25–75 % and expected length ≥ the format's threshold (3 / 4 / 5 / 6 rounds for
  5 / 7 / 9 / 11).
- **Early Stoppage Zone:** colours opponents whose expected length is below that
  threshold, green when you are favoured and red when they are.

### 8.6 Simulate fight

For fun, the page can play out one random fight. If colours are not drawn it
first tosses a coin for them. Then, round by round, it draws "you win", "they
win" or "fight goes on" with the model's chances for that round (given the fight
is still on), and stops at the first finish. The outcome is drawn first; the commentary (`src/commentary.js`, about 100
chess and 100 boxing lines per language) is then written to stay consistent
with it:

- **Chess:** an advantage level carries over between chess rounds (lost,
  worse, equal, better, winning), moved each round by who had the upper hand
  (drawn from that round's chances). Opening lines only appear in the first
  chess round. There is no resigning in chessboxing, so games are played out
  to mate (or a flag). How a game is won follows the advantage: a clean mate
  when ahead, a swindle when behind. When the fight reaches the decision, the
  last chess round describes the drawn game.
- **Clock:** a win or loss on time, and lines about a falling flag or seconds
  left, only appear once a player's clock can actually have run out. Chess
  rounds last 3 minutes, each player's clock is half the total chess time and
  there is no increment. After k chess rounds 3k minutes have been played and
  the opponent must have made moves too, so a player can only flag when 3k is
  more than their clock, i.e. from chess round floor(chess rounds / 2) + 1:
  round 3 in 5-round fights (4.5 min each), round 5 in 7 and 9-round fights
  (6 and 7.5 min), round 7 in 11-round fights (9 min).
- **Boxing:** standing counts follow the amateur rule: three in a round or four
  in the fight end it, so a round that goes on never reaches that, and a
  stoppage on counts names the count that ended it. The doctor only stops a
  fight after a cut. Surprise knockouts are used when the winner had under
  20 % to finish in that round or was behind on the cards.
- **Decision:** each boxing round that goes on has a points winner (or is
  even). A decision goes to the fighter who won the majority of those rounds,
  and the result gives the score ("you won 2 boxing rounds to 1").

`tests/commentary-logic.mjs` (part of `npm test`) simulates 16,000 fights and
checks all of these rules.

---

## 9. Assumptions

1. **Only a few things decide a round:** the gap in that round's discipline, the
   round's `a` and `k`, the fighters' average levels, the chess gap (for how fast a
   chess round ends), and the colours.
2. **Rounds are independent** once the fight is still on: what happened in earlier
   rounds does not change later ones (no damage or fatigue carry-over).
3. **Chess and boxing strengths are independent inputs.** A fighter's chess level
   is not affected by their boxing level, or the reverse.
4. **Symmetry:** apart from colours, swapping the two fighters swaps the
   probabilities exactly.
5. **Even scales:** one chess level (≈ 229 ELO) or one boxing level changes the
   odds by the same factor anywhere on the scale.
6. **The decision is pure boxing:** when the chess game ends in a draw and nobody
   has been stopped, i.e. nobody has won after the last fighting
   round, the boxing points decide, driven only by the boxing gap.
7. **Club-level calibration:** the round values describe a club-level fight; other
   levels and gaps are reached through the level adjustments (`boxPace = 8` was
   recalibrated on Istanbul 2026; the remaining adjustments are expert estimates).
8. **Base table + Istanbul recalibration:** the 7-round base shape comes from a
   table of per-round probabilities, then recalibrated on 82 senior fights (45
   rated) from WCBO Worlds Istanbul 2026 (`docs/istanbul-2026/modele_final_istanbul.md`).

---

## 10. Expert test set

Twelve tricky matchups (colours not drawn) were originally judged by an
experienced chessboxer before looking at the model (2026-09-27): who is
favourite, and how the fight usually ends. The initial boxing pace and gap rule
(section 4) were tuned on it.

After recalibrating the model on the WCBO World Championships in Istanbul 2026
(82 senior fights, 45 rated — see `docs/istanbul-2026/modele_final_istanbul.md`), the real data
showed that boxing carries roughly twice the weight of the initial table fit and
chess under stress carries less. Cases 5, 10, 11 and 12 shifted accordingly
towards the stronger boxer, and `tests/expert-cases.json` was updated to preserve
both the original pre-Istanbul judgement and the post-Istanbul regression targets.

Run `npm test` after any change to the model: it recomputes every case, prints
the numbers, and fails if a case drifts outside its expected range.

| # | Rounds | A (ELO / boxing) | B (ELO / boxing) | Pre-Istanbul intuition → Istanbul model | A wins | Main ending in the model |
|---|---|---|---|---|---|---|
| 1 | 5 | 1900 / 0.5 | 1200 / 3 | B, KO in the first boxing round | 2 % | B by KO in R2 (97 %) |
| 2 | 11 | 1900 / 0.5 | 1200 / 3 | same as 1, KO in R2 | 0.1 % | B by KO in R2 (99 %) |
| 3 | 7 | 1600 / 2 | 1500 / 3 | B obvious favourite, long fight | 31 % | B by KO in R2 (28 %) / R4 (13 %), A at board R7 (14 %) |
| 4 | 7 | 2200 / 1 | 1300 / 2 | A at the board | 71 % | A at the board in R3 (40 %) / R5 (28 %) |
| 5 | 9 | 1400 / 4 | 2000 / 3 | slight B → **A favourite** after boxing ×2 | 62 % | A by KO in R2 (37 %) / R4 (14 %), B at board R5 (20 %) |
| 6 | 7 | 1800 / 2 | 1800 / 2.5 | B favourite, tough | 40 % | long, board in R7 or decision |
| 7 | 7 | 2400 / 0 | 1000 / 2 | B, KO in R2; levels < 1 penalized a lot | 2.3 % | B by KO in R2 (97 %) |
| 8 | 11 | 1500 / 5 | 2100 / 4 | A in the ring | 79 % | A by KO in R2 (46 %) / R4 (18 %) |
| 9 | 5 | 1200 / 1 | 1000 / 1.5 | A clear | 73 % | A at the board in R3 (43 %) / R5 (28 %) |
| 10 | 7 | 2000 / 4 | 2300 / 3 | even → **A clear favourite** after boxing ×2 | 68 % | A by KO in R2 (36 %) / R4 (15 %) |
| 11 | 5 | 1700 / 3 | 1300 / 4 | A → **slight A** after boxing ×2 | 54 % | A at board R3 (40 %), B by KO R2 (36 %) |
| 12 | 11 | 1700 / 3 | 1300 / 4 | slight B → **clear B** after boxing ×2 | 26 % | B by KO in R2 (37 %) / R4 (16 %) / R6 (12 %) |

## 11. Known limitations

1. **Limited real-fight sample.** The Istanbul 2026 recalibration rests on 82
   real senior fights (45 with both fighters rated, including 18 out-of-sample
   validation fights, Brier 0.127 overall / 0.108 out of sample), mostly men and
   rated after the tournament. Next tournaments with pre-fight ratings are needed
   to confirm it out of sample.
2. **Only 5 and 7 rounds were tested on real fights.** 9 and 11 rounds had no
   fights at Istanbul and are extrapolated from the 7-round recalibration rule.
3. **No carry-over between rounds.** Taking punches does not lower your chess
   level later, and fitness does not matter, although both are central to real
   chessboxing.
4. **Missing outcomes:** chess draws, losing on the clock outside the key rounds,
   disqualifications, and the official tie-break rules are not modelled
   explicitly; they are folded into the round values.
5. **Residual boxing/chess bias.** Even after boxing ×2, the better boxer still
   won slightly more often at Istanbul than predicted (28 of 42 vs 23.5 expected),
   and pure chess profiles remain slightly overestimated for gold medals.
   Between equal boxers, a 2400 vs 800 ELO gap still wins 97–98 % over 7 rounds
   and 94–95 % over 11.
6. **Stoppage rate between equal boxers.** Between equal club-level boxers
   (level 2.0), the first boxing round ends the fight ~3 % of the time and ~5 %
   of equal 7-round club fights end by stoppage overall.
7. **Stars depend on an inferred full population**, reconstructed by inverse
   selection from the 118 ranked competition fighters (assuming they represent
   the top ~40 % of active chessboxers). Non-competing club beginners are not
   directly sampled, so the lower half of the population is an estimate.
8. **Star guarantee is approximate.** About 95 % of profile pairs respect "more
   stars wins", with worst-case rock-paper-scissors gaps up to 1.24 stars in 7
   rounds (section 7.3).
9. **Most level adjustments remain estimates.** Only `boxPace` (4 → 8) was
   recalibrated on Istanbul; `0.2 / 0.5 / 0.4 / 0.9 / 1.5 / 0.1` were chosen to
   give plausible behaviour, not fitted.
10. **The chances map is coarser** than the sliders (steps of ≈ 46 ELO and 0.2
    boxing level).
11. **Data files are not versioned.** `computations/` is excluded by
    `.gitignore`, so the source table and fitting script only exist locally.

---

## 12. Future work

In rough order of value:

1. **Fit on real fight results.** Collect past fights with both fighters' ELO,
   boxing level, colours, format, and how and when each fight ended. Fit `a`, `k`
   and the level adjustments by maximum likelihood, and report calibration (for
   example a Brier score and a reliability plot). Official evaluations and known
   chessboxers added to `src/fighters.js` are a natural start.
2. **Damage and fatigue carry-over.** Lower a fighter's effective chess level after
   each boxing round they lose, more against a harder puncher and less for a good
   boxer; add fatigue that grows with rounds for lower boxing levels.
3. **Stalling.** When the weaker chess player is the better boxer, chess rounds
   end less often, because that fighter can play slowly and wait for the ring.
4. **One model for all formats.** Model the chess clock (time per player) and the
   boxing rounds directly, so every format follows from the same parameters
   instead of hand-set or interpolated values.
5. **Explicit draws, time losses and tie-breaks** following the official rules.
6. **Chess rounds tied to the ELO formula**, so that among decided games the
   winner matches the ELO expected score.
7. **Uncertainty ranges.** Show each chance as a range (for example 40 % ± 8)
   based on how uncertain the parameters are.
8. **Stars against the real population.** Once enough real profiles exist, rank
   against them instead of a uniform grid.
9. **Version the data and fitting script** in the repository so results can be
   reproduced.

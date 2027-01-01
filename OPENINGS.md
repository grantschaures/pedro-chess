# Practice lines

The library contains 1,066 playable lines. Each of the 33 families in [src/openings.ts](src/openings.ts) has a short **Base Line** with a separate ID and score. The original 33 longer drills keep their IDs and move sequences under **Variations**, alongside the 1,000 lines in [src/variations.ts](src/variations.ts).

## Coverage

The table counts the 1,000 catalog additions. Each family also has its base line and original longer drill.

| 1. e4 | Lines | 1. d4 | Lines | Other | Lines |
| --- | ---: | --- | ---: | --- | ---: |
| Sicilian | 128 | Queen’s Gambit | 89 | Réti | 10 |
| French | 67 | Slav and Semi-Slav | 43 | English | 52 |
| Ruy Lopez | 89 | King’s Indian Defense | 47 | Bird’s Opening | 9 |
| Caro-Kann | 40 | Nimzo-Indian | 42 | King’s Indian Attack | 10 |
| Italian | 62 | Queen’s Indian | 21 | King’s Fianchetto | 8 |
| Scandinavian | 18 | Catalan | 12 | Nimzowitsch-Larsen | 9 |
| Pirc | 14 | Bogo-Indian | 9 | Polish | 9 |
| Alekhine’s | 18 | Grünfeld | 25 | Grob | 7 |
| King’s Gambit | 50 | Dutch | 20 | | |
| Scotch | 22 | Trompowsky | 8 | | |
| Vienna | 18 | Benko | 15 | | |
| St. George, including GOAT Horns | 4 | London | 10 | | |
| | | Modern Benoni | 15 | | |

The selection favors established branches with distinct positions. Larger families get more coverage. The library includes gambits, sidelines and traps, so the recorded moves are examples for recognition and recall. Some involve intentional risks. The longer drills have four to thirteen complete moves. Base lines end as soon as the defining sequence is complete, which can leave either side to move. Seven base lines consist of a single White move.

## How to read a drill

An opening can lead to many good positions. Each drill follows a single move order so both sides can practice the same sequence. A legal move outside the line may still be a good chess move.

For example, the Sicilian Defense begins with 1.e4 c5. The base line ends there. The original Najdorf Variation drill continues to 5...a6. The Queen’s Gambit base line ends at 2.c4, before Black decides whether to accept the gambit. The shorter variation labels sometimes describe the setup or tactic in plain language.

The three-character ECO code identifies the opening or a more specific branch reached in the drill. A different move order can reach the same position. The St. George drill keeps B00 for the original opening even as the position takes on a Caro-Kann structure.

## References

- The [Lichess opening database](https://github.com/lichess-org/chess-openings/tree/468fab651fdf9d85683f1536b60a90c069b45c32) provides opening names, ECO codes and reference move orders under CC0. Of the 1,000 additions, 810 match a complete recorded move sequence in that snapshot. The remaining 190 use selected continuations or alternate move orders, including longer drills for short named openings. Some labels describe the setup in plain language. [Study notes](src/plans.ts) explain the family or the most specific matching branch.
- The [Chess.com opening index](https://www.chess.com/openings) groups the requested openings and lists “King’s Pawn Opening: St. George, GOAT Horns Variation” as one entry. [ChessBase](https://en.chessbase.com/newsroom/post/messi-chatgpt-chess-opening) identifies its defining sequence as 1.e4 a6 2.d4 c6. The longer Caro-Kann setup continues with 3.Nf3 d5.

## Adding a line

Add a tuple under the original family ID in [src/variations.ts](src/variations.ts). Supply a unique permanent ID, ECO code, variation label and space-separated SAN moves. IDs are stored with folders and awards, so keep them stable when correcting a line. Comma-separated labels group related variations. [The repertoire module](src/repertoire.ts) builds the hierarchy in memory.

Alternate White and Black from the starting position. Use capital O in `O-O` and include checks and disambiguation. Run `npm test` to validate SAN, hierarchy coverage, distinct final positions, both player colors, folder lookup and scoring. When expanding the catalog, update the expected size in [the coverage tests](tests/repertoire.test.mjs) and the counts above.

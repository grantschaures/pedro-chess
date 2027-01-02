# Practice lines

The library contains 2,248 playable lines across 58 opening families. Each family has a **Base Line** and a collection of **Variations**. The 2,190 variations include the 33 original drills in [src/openings.ts](src/openings.ts), 1,462 drills in [src/variations.ts](src/variations.ts) and 695 named positions from [the live opening book](src/liveBook.ts).

## Coverage

The table counts the variations in each family. Each family also has one base line.

| 1. e4 | Lines | 1. d4 | Lines | Other | Lines |
| --- | ---: | --- | ---: | --- | ---: |
| Sicilian | 232 | Queen’s Gambit | 153 | Réti | 14 |
| French | 128 | Slav and Semi-Slav | 72 | English | 96 |
| Ruy Lopez | 145 | King’s Indian Defense | 86 | Bird’s Opening | 11 |
| Caro-Kann | 59 | Nimzo-Indian | 62 | King’s Indian Attack | 13 |
| Italian | 117 | Queen’s Indian | 43 | King’s Fianchetto | 9 |
| Scandinavian | 30 | Catalan | 17 | Nimzowitsch-Larsen | 10 |
| Pirc | 22 | Bogo-Indian | 10 | Polish | 14 |
| Alekhine’s | 33 | Grünfeld | 41 | Grob | 12 |
| King’s Gambit | 105 | Dutch | 38 | Van Geet Opening | 32 |
| Scotch | 36 | Trompowsky | 12 | Van’t Kruijs Opening | 4 |
| Vienna | 40 | Benko | 23 | Mieses Opening | 3 |
| St. George, including GOAT Horns | 6 | London | 14 | | |
| Petrov’s Defense | 42 | Modern Benoni | 25 | | |
| Four Knights Game | 39 | Budapest Gambit | 10 | | |
| Philidor Defense | 37 | Old Indian Defense | 12 | | |
| Modern Defense | 36 | Blackmar-Diemer Gambit | 47 | | |
| Bishop’s Opening | 39 | Colle System | 8 | | |
| Nimzowitsch Defense | 40 | Torre Attack | 10 | | |
| Center Game | 15 | Englund Gambit | 15 | | |
| Ponziani Opening | 12 | Richter-Veresov Attack | 8 | | |
| Owen’s Defense | 7 | English Defense | 5 | | |
| Latvian Gambit | 25 | Blumenfeld Countergambit | 3 | | |
| Elephant Gambit | 3 | Mikenas Defense | 3 | | |
| Danish Gambit | 7 | | | | |

Every drill ends at a distinct position. Variations range from two to 26 half-moves and can end with either side to move. Ten base lines consist of a single White move. The library includes gambits, sidelines and traps, so some lines involve intentional risks.

## How to read a drill

An opening can lead to many good positions. Each drill follows a single move order so both sides can practice the same sequence. A legal move outside the line may still be a good chess move.

Each variation named in General or Freestyle has a Classic drill in the same family. The 695 drills drawn from the live book use the shortest recorded move order for that name. In 33 cases another drill already ends at that position, so the drill includes one more recorded move that preserves the variation name. Existing drills keep their IDs, moves and scores.

For example, the Sicilian Defense begins with 1.e4 c5. The base line ends there. The original Najdorf Variation drill continues to 5...a6. The Queen’s Gambit base line ends at 2.c4, before Black decides whether to accept the gambit. The shorter variation labels sometimes describe the setup or tactic in plain language.

The three-character ECO code identifies the opening or a more specific branch reached in the drill. A different move order can reach the same position. The St. George drill keeps B00 for the original opening even as the position takes on a Caro-Kann structure.

## General and Freestyle

[The live opening book](src/liveBook.ts) provides at least two continuation paths for each of the 58 base lines, the original 1,033 variations and the 462 variations added with the 25 newer families. Some continuations share the same reply and branch a few half-moves later. The 695 Classic drills drawn from existing live positions can include endpoints. The book works offline once the app has loaded.

In Freestyle, **1.e4 e5 2.d4 exd4** reaches the Center Game, Accepted. Playing **3.c3** switches to the Danish Gambit. In General, pick the Danish Gambit to practice that branch. Choosing the Center Game keeps the choices within its own family.

General follows the selected family's move tree. Freestyle follows all families that fit the moves played so far. At each turn the computer samples uniformly from distinct moves, even when several branches share a reply. The same moves are available for hints. At the last recorded move, play can continue against Stockfish if enabled.

Names appear as soon as the defining position is reached. For example, **1.e4 Nf6 2.Nc3 d5** identifies Alekhine’s Defense, Scandinavian Variation. After **3.exd5 Nxd5 4.Nf3**, Black can play **Bg4, Nxc3, Nc6, g6, Bf5** or **c6**. The name stays visible until another named position is reached. Reviewing or undoing a move restores the earlier name and ECO code.

### Maintaining the live book

- In `continuations`, a row under a Classic ID keeps the first number of half-moves given by the row and appends each space-separated SAN alternative separately. For example, `[7, "Bg4 h3 Bh5", "Nxc3 bxc3 g6"]` adds two paths after the seventh half-move. Each alternative must be legal from that position.
- In `milestones`, each family has rows containing the complete SAN prefix, ECO code and variation label. Use the shortest defining sequence, including alternate move orders that reach the same position. The snapshot uses opening references and equivalent positions with the same side to move, castling rights and legal en passant rights. Pedro Chess also has local setup names. A milestone can override a drill subtitle without changing its Classic ID or any scores.
- When a variation name is new to a family, give one milestone a permanent Classic ID in its fourth field. If its position is already used, include a legal reply from that node as the fifth field. Other move orders for the same name need only the first three fields. The live tree is built before these IDs are attached so adding a drill preserves live move choices.
- The tests replay every branch with strict SAN, verify Classic coverage of all live names and check name changes during play and review.

## References

- The [Lichess opening database](https://github.com/lichess-org/chess-openings/tree/468fab651fdf9d85683f1536b60a90c069b45c32) provides opening names, ECO codes and reference move orders under CC0. Of the first 1,000 additions, 810 match a complete recorded move sequence in that snapshot. The remaining 190 use selected continuations or alternate move orders, including longer drills for short named openings. The 25 additional families use one Classic drill per variation name. Where needed, a different move order reaches the same position from the family’s starting move. Some labels describe the setup in plain language. [Study notes](src/plans.ts) explain the family or the most specific matching branch.
- The [Chess.com opening index](https://www.chess.com/openings) groups the requested openings and lists “King’s Pawn Opening: St. George, GOAT Horns Variation” as one entry. [ChessBase](https://en.chessbase.com/newsroom/post/messi-chatgpt-chess-opening) identifies its defining sequence as 1.e4 a6 2.d4 c6. The longer Caro-Kann setup continues with 3.Nf3 d5.
- Live continuations favor recurring moves in the January–April 2024 [Lichess Elite archives](https://database.nikonoel.fr/) and moves supported by [Polyglot opening books](https://github.com/ChrisWhittington/polyglot-books). For sparse positions, the selection also uses scored continuations from [ChessDB](https://chessdb.cn/cloudbookc_api_en.html) and Lichess move counts from the [Classic Chess opening explorer](https://classicchess.com/api/docs/explorer/). Additional rare game replies were checked against Stockfish 19 at depth 12. These sources inform selection only. The app makes no explorer requests during practice.

## Adding a line

Add a tuple under the original family ID in [src/variations.ts](src/variations.ts). Supply a unique permanent ID, ECO code, variation label and space-separated SAN moves. IDs are stored with folders and awards, so keep them stable when correcting a line. Comma-separated labels group related variations. [The repertoire module](src/repertoire.ts) builds the hierarchy in memory.

Alternate White and Black from the starting position. Use capital O in `O-O` and include checks and disambiguation. Run `npm test` to validate SAN, hierarchy coverage, distinct final positions, both player colors, folder lookup and scoring. When expanding the catalog, update the expected size in [the coverage tests](tests/repertoire.test.mjs) and the counts above.

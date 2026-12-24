# Practice lines

The trainer keeps 33 drills in [src/openings.ts](src/openings.ts). Twelve begin with 1.e4, thirteen with 1.d4 and eight with other moves. Each drill has five to eight turns per player.

## How to read a drill

An opening can lead to many good positions. Each drill follows a single move order so both sides can practice the same sequence. A legal move outside the line may still be a good chess move.

For example, the Sicilian Defense begins with 1.e4 c5. This drill follows the Open Sicilian into the Najdorf Variation, finishing with 5...a6. The Queen’s Gambit drill follows the Orthodox Defense after Black declines the gambit. The shorter variation labels sometimes describe the setup or tactic in plain language.

The three-character ECO code identifies the opening or a more specific branch reached in the drill. A different move order can reach the same position. The St. George drill keeps B00 for the original opening even as the position takes on a Caro-Kann structure.

## References

- The [Lichess opening database](https://github.com/lichess-org/chess-openings) provides opening names, ECO codes and reference move orders under CC0. The trainer adds its own choice of continuations and brief explanations.
- The [Chess.com opening index](https://www.chess.com/openings) groups the requested openings and lists “King’s Pawn Opening: St. George, GOAT Horns Variation” as one entry. [ChessBase](https://en.chessbase.com/newsroom/post/messi-chatgpt-chess-opening) identifies its defining sequence as 1.e4 a6 2.d4 c6. The drill continues with 3.Nf3 d5.

## Adding a line

Add one entry with a unique, stable `id`. Use standard algebraic notation in `moves`, alternating White and Black from the starting position. Use capital O in `O-O` for castling and include check signs and any necessary disambiguation. The trainer reads the array directly in memory.

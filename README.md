# Pedro Chess

A local Node.js app for practicing 2,248 lines across 58 opening families. It uses React, TypeScript, Vite and chess.js. The board, pieces, artwork and fonts load locally. There is no account, database or remote chess service.

## Play on Windows

Double-click **Start Trainer.cmd**. The launcher opens [the trainer](http://127.0.0.1:3030) in your browser and reuses an existing trainer on that port. Keep the server window open while you play. Use Ctrl+C in that window to stop it.

1. On **Openings**, click an opening name to play its **Base Line** or **Variations** to explore its branches. For example, open **Sicilian Defense → Najdorf Variation → English Attack**. Search by name or ECO from the library, or search within a branch. The opening name on the Practice panel opens the same library in a popup.
2. Choose **White** to start or **Black** to let the computer move first. Ten base lines end after White’s first move. These are White-only and leave your starting color preference intact. A side change starts the line over. Flip board changes only your view.
3. Click two squares or drag a piece. To castle, move the king two squares. Illegal moves are ignored. A red X marks a legal move outside the line. Try again from the same position.
4. **Hint** highlights just the piece to move. **Show Move** adds an arrow to the correct destination. The hint button resets on each new move.
5. Use **Opening info** for the plan behind the variation. Click a recorded move to inspect an earlier position. Choose **Return to latest move** to resume.
6. Finish the line to log a run. **Progress** stores your best achievement for each color in this browser.
7. To start an opening over with a clean record, click **…** in the top right of its panel and choose **Reset progress for this opening**. Confirm to clear the runs and achievements for both colors. You keep your pedro, and each color can earn its reward only once.

Enable **Settings → Make moves for both colors** to enter the whole opening, starting with White. The green avatar marks your **Play as** color and the blue avatar marks the other side. Hints and mistakes on either side affect mastery. Only the selected color earns progress and pedro, at its usual rate. If **Continue game against computer** is enabled, Stockfish takes over the opposite side once the drill ends.

Right-click any square to toggle a purple highlight. Hold the right mouse button and drag between any two squares, including empty ones, to draw a blue arrow. Blue arrows and orange hints bend at a right angle for knight moves. Left-click anywhere on the board to clear your marks.

Press **H** once for the piece and again for the arrow. Press **F** to flip the board. Tap a left or right arrow key or the matching button in the opening panel to review one move. Hold either to step through played moves every 150 ms. Use Tab or Shift+Tab and Enter to select a piece and its destination. Escape cancels a selection or exits review or focus mode.

**Settings → Sounds** turns game audio on or off and remembers your choice in this browser. Sounds start enabled. Both sides use a soft tap for a move and a sharper clack for a capture. A bell marks the final move of an opening. Hints, mistakes and move review stay silent.

**Settings → Evaluation bar** shows Stockfish’s assessment to the left of the board. It starts off. A larger white or black section favors that side. The number at the favored end is the advantage in pawns, and M3 means mate in three. The bar follows move review and board flips. It evaluates the displayed position independently of the computer opponent's Elo and has no effect on mastery or pedro.

The **Search depth** slider under **Evaluation bar** sets a target of 4 to 20 half-moves, starting at 16. Higher depths take longer. The bar can show intermediate scores as Stockfish searches. If the engine reaches its 15-second safety limit, the latest available score stays visible.

## Opening practice modes

Use **Practice mode** above **Play as** to choose a drill.

- **Classic** follows the exact base line or variation you picked. Only Classic records achievements and awards pedro.
- **General** accepts any variation in the selected opening family, including alternate move orders. Click the panel title to pick another family.
- **Freestyle** starts with all 58 families available. The panel identifies the opening as the moves narrow the possibilities.

In General and Freestyle, each computer turn gives every distinct next move in the remaining lines an equal chance. You can play any of those continuations on your turns. Press **Hint** to highlight all possible starting squares and press it again to see every destination. The drill ends when no longer line matches. **Allow take-backs** lets you undo your last move and its reply to explore a different branch.

Picking a specific line on the **Openings** page always starts Classic. The picker in Practice asks before leaving General for a specific variation or leaving Freestyle for any line.

## Continue game against computer

In **Settings**, turn on **Continue game against computer** to keep playing after the drill. The setting starts off. The side to move depends on the last move of the drill. If it’s the computer’s turn, it replies automatically. Any first-mastery celebration finishes before play resumes. The opening result and pedro reward are already settled.

Choose an estimated strength on the **Engine** slider from 250 to 3200 Elo in steps of 50. The default is 1600. The browser runs Stockfish 19 Lite locally when it needs a reply. Below Stockfish’s minimum of 1320 the computer sometimes picks another legal move, more often at lower levels. At 3200 it plays with the strength limit off. Actual strength depends on the position and device.

Use move history as usual. Reviewing pauses the computer until you return to the latest move. Switching the setting off pauses an extended game. Turn it back on to resume, or use **Play again** to restart the drill. The game ends on checkmate, stalemate, insufficient material, threefold repetition or the 50-move rule.

## Exploring variations

Variations show an ECO code and the final move number. A line ending with either 2.Nf3 or 2...Nc6 shows 2 moves. Groups show a branching icon and a line count. On the library page, use the path above the cards or the browser Back button to go up a level.

Every variation named during General or Freestyle practice is searchable in the Opening Library. For example, search for **Franco-Sicilian** and select **Franco-Sicilian Variation (B32)** to practice **1.e4 c5 2.Nf3 Nc6 3.d4 e6** in Classic. General and Freestyle continue from there with **4.d5** or **4.Nc3**.

**Next opening** and shuffle stay within the branch where you started a variation. Click the branch name above the opening to return to it. The 58 base lines have their own practice sequence. The original longer drills are under **Variations** and keep their scores, rewards and folder memberships. On **Progress**, expand a family to see the individual results for White and Black. Each new line earns its own first-mastery reward for each playable color.

## Practice folders

Go to **Openings → Folders → Add Folder**. Select one or more openings with **+** and click a checkmark to deselect. Selections stay in place while searching or changing tabs. Choose **Save** to put the folder at the top of the list. A blank name becomes **Untitled folder**. To rename a folder, open it, click the pencil, and press Enter or click outside the field.

Use **…** beside a folder and choose **Edit folder** to change its name or selected openings. Click **Save** to apply changes or close the picker to discard them. **Delete folder** asks for confirmation and removes only that folder. All openings, practice results and pedros are preserved.

Inside a folder, the right arrow starts the first visible opening and shuffle picks a visible opening at random. During practice, **Next opening** and shuffle use the full folder. The sequence follows your selection order unless **Sort openings alphabetically** is on. Click the folder name above the opening to return to the folder. You can start a line from the full library at any time by clicking the opening name. Progress and pedro rewards are shared across folders.

## Pedro coins

The balance starts at zero. The first mastery of each opening as each color awards one pedro per move you play. For example, the Sicilian base line pays one pedro per side. The Ruy López base line pays three as White and two as Black. Each side pays once.

Click the balance to see your progress. A green checkmark means **Completed**. You finished the line after playing a legal move outside the line or using a hint. A gold star means **Mastered**. You played the entire line without mistakes or hints. Restart to try again. Later runs keep your best achievement and any coins you earned.

Older scores with a recorded mistake-free, hint-free run keep their star. If an older score only recorded a coin award, it counts as Completed until you master the line under the current rule. Existing coins stay in your balance and the same line and color cannot pay twice.

## Store

Open **Store** to preview a piece skin on your current board or a board background with your current pieces. **Buy & equip** spends the displayed price once and applies the item. **Owned** and **Settings** let you switch between unlocked items for free, including the original Classic pieces and Green, Blue and Walnut boards.

Your balance shows unspent pedro. Resetting an opening keeps your purchases and does not refund them. The **OG Pedro** piece skin and board cost 100 pedro each and can be purchased separately. Other paid items cost 25 pedro each. Buying the entire collection costs 500 pedro from a fresh start. Past purchases keep their original cost. Mastering every available side of every current line earns 22,993 pedro.

## Run from a terminal

Use Node.js 22.13 or newer. The installed project already includes a production build. Run `npm start` to serve it locally. On Windows, `npm.cmd` also works in PowerShell.

To install and build from source, run the following commands from the project directory.

```sh
npm ci
npm test
npm run build
npm start
```

Use `npm run dev` for live updates during development. Rebuild with `npm run build` after changing source files to update the production version. The production server binds to 127.0.0.1 and defaults to port 3030. Set the PORT environment variable if necessary.

## Data and testing

[OPENINGS.md](OPENINGS.md) documents the sources and selection. The 58 base lines and the original longer drills live in [src/openings.ts](src/openings.ts). The remaining variations come from [src/variations.ts](src/variations.ts) and the named positions in [src/liveBook.ts](src/liveBook.ts).

The tests play each line from both sides, check standard algebraic notation and board positions, and cover mistakes, hints and scoring. Update the expected repertoire counts in [tests/repertoire.test.mjs](tests/repertoire.test.mjs) when adding entries.

Folders, settings, purchases and completed runs use local storage, separately for each browser and origin. Refreshing the Practice page starts the first drill again. Clearing site data removes folders, settings, saved results and purchases. The trainer can still run without persistent browser storage.

The original piece and landscape artwork is included in the project. Nunito and Nunito Sans are distributed through Fontsource under the SIL Open Font License. Lucide provides the interface icons.

The browser loads the single-threaded Lite engine from [Stockfish.js 19.0.2](https://github.com/nmrugg/stockfish.js/tree/v19.0.2), distributed under the [GNU GPL v3](https://github.com/nmrugg/stockfish.js/blob/v19.0.2/Copying.txt). The package also includes the license in `node_modules/stockfish/Copying.txt`.

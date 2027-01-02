// Match the most specific named plan first, then fall back to the family's idea.
const plans: Record<string, Record<string, string>> = {
  sicilian: {
    '': 'Black’s c-pawn challenges d4 from the flank. Watch for the moment when exchanging it opens the c-file and gives White a lead in development.',
    'Najdorf Variation': 'The move ...a6 takes b5 away from the white knights and prepares ...b5. White can use the time to organize a kingside attack.',
    'Najdorf Variation, English Attack': 'White develops the bishop to e3 and often uses f3 to support g4. Black can gain time against the knight on d4 or expand on the queenside.',
    'Najdorf Variation, Poisoned Pawn': 'Black’s queen attacks b2. White can offer the pawn to gain time against the queen while the black king is still in the center.',
    'Najdorf Variation, Adams Attack': 'The quiet h3 supports a later g4 and keeps a black piece off g4. Look for the right square for the d4-knight after ...e5.',
    'Najdorf Variation, Fischer-Sozin Attack': 'The bishop on c4 aims at f7. Black blocks its diagonal with ...e6 and gains queenside space with ...b5.',
    'Najdorf Variation, Polugaevsky': 'Black rushes ...b5 while the king is still in the center. White can test the timing by attacking the knight with e5.',
    'Dragon Variation': 'The bishop on g7 can exert pressure along the long diagonal. Watch how White develops the queenside before attacking that bishop.',
    'Dragon Variation, Yugoslav Attack': 'White often castles long and pushes the h-pawn to open files around the black king. Black looks for counterplay on the c-file.',
    'Accelerated Dragon': 'Black keeps the d-pawn on d7 to play ...d5 in one move. White must decide how much effort to spend preventing that break.',
    'Accelerated Dragon, Maróczy Bind': 'The white pawns on c4 and e4 both control d5. Black can challenge the bind with a well-timed ...b5 or exchanges of minor pieces.',
    'Smith-Morra': 'White offers a pawn to open the c- and d-files. Rapid development matters because Black can consolidate the extra pawn if given time.',
    'Closed': 'White delays the usual exchange on d4. Compare White’s kingside expansion with the space Black can gain on the queenside.',
    'Richter-Rauzer': 'The bishop on g5 puts pressure on the f6-knight. White often follows with Qd2 and long castling to bring a rook to d1.',
    'Alapin': 'The pawn on c3 supports d4 but takes the natural square away from the b1-knight. Black can react immediately in the center.',
    'Franco-Sicilian Variation': 'Black plays ...e6 to prepare ...d5. White can push d5 to attack the knight on c6 or develop with Nc3 to support e4.',
    'Kan': 'Black plays ...e6 and ...a6 before committing the queenside knight. White can use the extra space to build a broad center.',
    'Scheveningen': 'Black’s pawns on e6 and d6 cover the central squares. White can try a pawn storm before Black frees the position with ...d5.',
    'Lasker-Pelikan': 'The push ...e5 drives the knight off d4 but leaves d5 vulnerable. White can trade a defender to secure that outpost.',
    'Taimanov': 'The combination of ...e6 and ...Nc6 puts pressure on d4. Black keeps the option of developing the bishop to b4.',
    'Rossolimo': 'White attacks the c6-knight before opening the center. Trading on c6 can leave Black with doubled pawns and the bishop pair.',
  },
  french: {
    '': 'Black prepares ...d5 with ...e6. Watch how Black makes room for the light-squared bishop and challenges White’s center.',
    'Winawer': 'Black pins the knight on c3. Exchanging it can damage White’s queenside pawns at the cost of the dark-squared bishop.',
    'Advance': 'White gains space with e5. Black attacks d4 with ...c5 and often adds pressure with ...Nc6 and ...Qb6.',
    'Tarrasch': 'Nd2 defends e4 without allowing the usual pin on c3. White must find time to free the bishop on c1.',
    'Classical': 'Black develops with ...Nf6 and attacks e4. White can pin the knight or drive it back with a pawn advance.',
    'Rubinstein': 'Black exchanges on e4 to reduce the tension. The next question is how quickly Black can challenge d4 with ...c5.',
    'Exchange': 'The exchange on d5 produces a symmetrical pawn structure. Piece placement and control of the e-file can break the symmetry.',
    'McCutcheon': 'Black answers the pin on f6 with a pin on c3. Both sides have to calculate what happens after e5.',
  },
  'ruy-lopez': {
    '': 'The bishop on b5 attacks a defender of e5. White often builds toward d4 while Black tries to gain space with tempo against the bishop.',
    'Berlin': 'Black immediately attacks e4 with ...Nf6. Watch how White deals with the attack and when opening the d-file favors a queen trade.',
    'Closed': 'White keeps the light-squared bishop and builds a center with c3 and d4. The b1-knight can reach the kingside through d2 and f1.',
    'Open': 'Black takes the e4-pawn and seeks active squares for the pieces. White can open the center with d4 before Black finishes development.',
    'Marshall': 'Black offers a central pawn with ...d5 to open lines toward the white king. White has to mobilize the queenside under pressure.',
    'Exchange': 'White gives up a bishop to double Black’s c-pawns. Compare White’s kingside pawn majority with Black’s bishop pair.',
    'Schliemann': 'Black uses ...f5 to challenge e4. Opening files can expose either king, so development is particularly important.',
  },
  'caro-kann': {
    '': 'Black uses the c-pawn to support ...d5 and keeps the diagonal of the c8-bishop open. Follow the fate of that bishop as the center changes.',
    'Advance': 'White takes space with e5. Black can develop the bishop before ...e6 or challenge the pawn chain immediately with ...c5.',
    'Panov': 'White plays c4 to attack d5. An isolated d-pawn can give White active pieces and a chance to advance before Black blockades it.',
    'Karpov': 'The knight on d7 prepares ...Ngf6 and can recapture on f6 without disturbing the pawn structure.',
    'Classical': 'Black develops the bishop to f5. White gains time by chasing it with Ng3 and can gain space with the h-pawn.',
  },
  italian: {
    '': 'White’s bishop points at f7. Compare the immediate d4 break with a slower buildup using d3 and c3.',
    'Evans Gambit': 'White offers the b-pawn to draw the bishop away from c5. A later c3 can gain a tempo for the central push d4.',
    'Two Knights': 'Black attacks e4 with ...Nf6. White can threaten f7 or open the center while both kings are uncastled.',
    'Giuoco Pianissimo': 'White keeps the center closed with d3. Watch for c3, a knight transfer to the kingside and a later d4 break.',
    'Classical': 'The move c3 prepares d4. Black can challenge e4 with ...Nf6 and seek a timely central counterattack.',
  },
  scandinavian: {
    '': 'Black challenges e4 on the first move. Compare the time spent recovering the pawn with the development White gains in return.',
    'Modern': 'Black develops the knight before taking back on d5. Watch whether White tries to hold the pawn with c4.',
    'Valencian': 'The queen retreats all the way to d8 to avoid further attacks. White has time to occupy the center.',
  },
  pirc: {
    '': 'Black allows White to build a center and aims the kingside bishop at d4. The breaks ...c5 and ...e5 challenge White’s space.',
    'Austrian': 'White’s f-pawn supports a possible e5 thrust. Black must put pressure on the center before the pawns advance.',
    '150 Attack': 'White coordinates Be3 and Qd2 to prepare a bishop exchange on h6 and a kingside pawn storm.',
  },
  alekhine: {
    '': 'Black invites the white pawns to advance by attacking e4 with a knight. Look for opportunities to undermine the advanced pawns.',
    'Four Pawns': 'The white pawns occupy a lot of space but need support. Black can attack the base of the center as White develops.',
    'Exchange': 'White exchanges on d6. The choice of recapturing pawn determines which file opens for Black’s rooks.',
  },
  'kings-gambit': {
    '': 'White offers the f-pawn to remove Black’s e-pawn and open the f-file. Moving that pawn also exposes the diagonal to the white king.',
    'Accepted, Bishop': 'Bc4 attacks f7 but permits a queen check on h4. White can give up castling rights to gain time for development.',
    'Accepted, Kieseritzky': 'White challenges Black’s pawn chain with h4. After ...g4 the knight jumps to e5, where it attacks f7 and g4.',
    'Accepted, Muzio': 'White sacrifices a knight to bring the queen and rook onto the f-file. The attack depends on keeping Black’s king in the center.',
    'Declined, Falkbeer': 'Black counters with ...d5, offering a pawn to disrupt White’s center and make development awkward.',
  },
  scotch: {
    '': 'An early d4 opens the center. White can recapture with a knight or invest a pawn to develop faster.',
    'Scotch Gambit': 'White develops the bishop to c4 before recovering the pawn. Black can look for ...d5 to gain time against the bishop.',
    'Göring': 'The pawn offer on c3 can clear a square for the knight and open lines for White’s remaining pieces.',
  },
  vienna: {
    '': 'Nc3 defends e4 and leaves the f-pawn free. Black can fight for d5 before White builds a kingside attack.',
    'Vienna Gambit': 'White offers f4 with the knight already on c3. Black can strike at the center with ...d5 or accept and risk being chased by e5.',
  },
  'st-george-goat-horns': {
    '': 'Black spends a tempo on ...a6 to support ...b5. White can occupy the center before Black brings the queenside bishop into play.',
    'GOAT Horns': 'Black combines ...a6 with ...c6 and ...d5. Watch how the exchange or defense of e4 changes the route of the c8-bishop.',
  },
  'queens-gambit': {
    '': 'White uses a flank pawn to challenge Black’s central d-pawn. Watch how the tension on c4 and d5 affects both bishops.',
    'Accepted': 'Black gives up the foothold on d5 to take on c4. White can use the time to build a center and recover the pawn with a bishop.',
    'Declined, Exchange': 'The exchange on d5 often leaves White with a queenside pawn minority. Advancing b4 and b5 can create a target on c6.',
    'Declined, Orthodox': 'Black supports d5 with ...e6 and develops behind the pawn chain. Finding a good route for the c8-bishop is a central problem.',
    'Declined, Albin': 'Black counters with ...e5. After the exchange, a black pawn on d4 can disrupt White’s development.',
    'Declined, Lasker': 'Black seeks relief through minor-piece exchanges. Watch how ...Ne4 can remove a pair of defenders of the white center.',
    'Declined, Harrwitz': 'White develops the bishop to f4 before playing e3. From there it controls e5 and pressures the queenside along the diagonal.',
  },
  slav: {
    '': 'Black supports the center with ...c6, keeping the c8-bishop free. If Black takes on c4, ...b5 can try to hold the pawn.',
    'Semi-Slav': 'Black reinforces d5 with both ...c6 and ...e6. The c8-bishop often needs a queenside pawn break to become active.',
    'Semi-Slav Defense, Meran': 'Black takes on c4 and advances the b-pawn with tempo against the bishop. Watch the race between ...c5 and White’s e4.',
    'Semi-Slav Defense, Botvinnik': 'White allows Black to hold the c4-pawn to build a center. The pressure on the pinned f6-knight makes the position tactical.',
    'Czech': 'White uses a4 to stop ...b5. Black develops the bishop outside the pawn chain before closing the diagonal with ...e6.',
  },
  'kings-indian-defense': {
    '': 'White builds a broad center. Black develops the bishop to g7 and looks for a break with ...e5 or ...c5.',
    'Orthodox': 'After the center closes, White often plays on the queenside while Black prepares ...f5 against the king.',
    'Sämisch': 'White reinforces e4 with f3 and prepares Be3. The g1-knight needs another route and Black can challenge the center with ...c5.',
    'Fianchetto': 'White develops the bishop on g2 to support the center and make a kingside attack harder to organize.',
    'Averbakh': 'The bishop on g5 can interfere with Black’s ...e5 plan. White keeps the f-pawn free to support the center.',
  },
  'nimzo-indian': {
    '': 'The bishop on b4 pins the knight that helps White play e4. Trading on c3 can give Black structural targets in exchange for the bishop pair.',
    'Classical': 'Qc2 supports e4 and lets White recapture on c3 with the queen. Black can use the time to challenge the center.',
    'Sämisch': 'White challenges the bishop with a3 and accepts doubled pawns for the bishop pair. Black can target c4 before White opens the position.',
    'Rubinstein': 'White reinforces d4 with e3 and prepares Bd3. Black can challenge the center before White completes development.',
  },
  'queens-indian': {
    '': 'Black prepares ...Bb7 to contest e4. White can oppose that bishop on the long diagonal or prepare a central advance.',
    'Fianchetto': 'The bishop on g2 contests the long diagonal. Black can also develop to a6 to attack c4 directly.',
    'Kasparov-Petrosian': 'White uses a3 to prevent ...Bb4 before developing the knight to c3. Watch how this changes control of e4.',
  },
  catalan: {
    '': 'White combines queenside space with a bishop on g2. The long diagonal becomes especially powerful when the d-pawn moves.',
    'Open': 'Black takes on c4, opening the diagonal toward b7. White has to balance recovering the pawn against completing development.',
    'Closed': 'Black maintains the center and limits the bishop on g2. White can prepare e4 to open lines.',
  },
  'bogo-indian': { '': 'The check on b4 makes White choose a blocking piece. Compare how the different blocks affect the defense of c4 and control of e4.' },
  grunfeld: {
    '': 'Black uses ...d5 to confront the center. Pressure from the g7-bishop and ...c5 can make White’s space difficult to defend.',
    'Exchange': 'White gains a large pawn center after the knight exchange on c3. Black targets d4 with pieces and the c-pawn.',
    'Russian': 'The queen comes to b3 to pressure d5 and b7. White can gain a central pawn mass but the queen may become a target.',
  },
  dutch: {
    '': 'The f-pawn controls e4 but weakens the black king’s diagonal. Look for ways White can challenge that control before Black consolidates.',
    'Stonewall': 'Black uses a chain of light-square pawns to secure e4. White can use the hole on e5 and try to exchange the dark-squared bishops.',
    'Leningrad': 'Black combines ...f5 with a kingside fianchetto. The central break ...e5 can bring both the f-pawn and the bishop into play.',
    'Staunton': 'White offers a central pawn to accelerate development and exploit the squares weakened by ...f5.',
  },
  trompowsky: { '': 'The bishop on g5 threatens to trade for the f6-knight. Black can move the knight with tempo or allow White to change the pawn structure.' },
  benko: {
    '': 'Black offers a queenside pawn to open lines for the rooks and the bishop on g7. White must complete development while protecting the queenside.',
    'Declined': 'White leaves the b-pawn on the board. Watch how this changes the tension between the c4-pawn and the queenside pawns.',
  },
  london: {
    '': 'White develops the bishop to f4 before closing the diagonal with e3. Black can challenge d4 with ...c5 and attack b2 with the queen.',
    'Jobava': 'White combines Bf4 with Nc3. A knight jump to b5 can put immediate pressure on c7.',
  },
  'modern-benoni': { '': 'White’s advanced d-pawn gains space. Black has a queenside pawn majority and can use ...b5 to create counterplay.' },
  reti: { '': 'White attacks d5 from the flank. Watch whether Black pushes past the c-pawn, takes it or reinforces the center.' },
  english: {
    '': 'White controls d5 from the flank and can delay the central pawn moves. Track the moment when a central break opens lines for a bishop.',
    "King's English": 'Black’s ...e5 creates a reversed Sicilian. White can use the extra tempo to contest d5 with a knight and a kingside fianchetto.',
    'Symmetrical': 'Both c-pawns control central squares. Watch who breaks the symmetry first and whether d4 or ...d5 becomes possible.',
    'Agincourt': 'Black prepares ...d5 with ...e6. White can exchange on d5 or keep the option of a later d4.',
  },
  bird: {
    '': 'White controls e5 immediately with the f-pawn. The opened diagonal to the king makes development and king safety especially important.',
    'From': 'Black offers the e-pawn to open diagonals near the white king. Look for the threat of a queen check on h4.',
  },
  'kings-indian-attack': { '': 'White prepares a kingside fianchetto and often follows with d3 and e4. The timing of e5 depends on how Black develops the queenside.' },
  'kings-fianchetto': { '': 'White prepares Bg2 before choosing a central setup. Notice how Black’s pawn placement changes which squares the bishop can influence.' },
  'nimzowitsch-larsen': { '': 'White prepares Bb2 to influence e5 and g7 from a distance. Look for a pawn break that clears the long diagonal.' },
  polish: { '': 'The b-pawn gains space and prepares Bb2. Black can target the advanced pawn or use the time to build a center.' },
  grob: { '': 'White’s g-pawn gains space while leaving the king exposed. Pressure from Bg2 and a possible c4 break can make the queenside tactical.' },
}

export function planFor(family: string, variation: string) {
  const options = plans[family]
  let match = ''
  for (const key in options) {
    if (key.length > match.length && variation.startsWith(key)) match = key
  }
  return options[match]
}

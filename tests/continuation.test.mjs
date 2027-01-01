import test from 'node:test'
import assert from 'node:assert/strict'
import { openings } from '../src/openings.ts'
import { advance, currentBoard, movesPlayed, prepareLine, record, soundForPly, start, turn } from '../src/trainer.ts'
import { appendMove, computerChoice, engineCommands, gameState } from '../src/continuation.ts'

function finish(opening, side) {
  const line = prepareLine(opening)
  return line.moves.reduce((round, { from, to, color }) =>
    advance(round, color === side ? { type: 'play', from, to } : { type: 'reply' }), start(line, side))
}

test('all openings hand the board to White, with legal continuations for either player', () => {
  for (const opening of openings) {
    const line = prepareLine(opening)
    const next = gameState(line)
    assert.equal(next.result, null)
    assert.equal(next.color, 'w')
    assert.ok(next.legal.length)
    assert.equal(next.legal[0].before, line.moves.at(-1).after)
  }
})

for (const side of ['w', 'b']) {
  test('continuing as ' + side + ' preserves the drill, score, sounds and replay boundary', () => {
    const drill = finish(openings[0], side)
    const first = gameState(drill.line).legal.find(m => m.san === 'Be2')
    const white = appendMove(drill, first)
    const reply = gameState(white.line)
    assert.equal(reply.color, 'b')
    assert.equal(appendMove(white, first), white)
    const black = appendMove(white, reply.legal.find(m => m.san === 'e6'))
    assert.equal(gameState(black.line).color, 'w')
    assert.equal(turn(black), 'finished')
    assert.equal(movesPlayed(black), 5)
    assert.equal(currentBoard(black, drill.ply).fen(), currentBoard(drill).fen())
    assert.deepEqual(record({}, black), record({}, drill))
    assert.equal(soundForPly(black.line, drill.ply), 'complete')
    assert.equal(soundForPly(black.line, white.ply), 'move')
    assert.equal(soundForPly(black.line, black.ply), 'move')
    assert.equal(start(black.line, side).line.moves.length, drill.ply)
    assert.equal(appendMove(start(drill.line, side), first).ply, 0)
  })
}

test('computer commands preserve full history and map slider levels to supported Stockfish settings', () => {
  const line = prepareLine(openings[0])
  const normal = engineCommands(line, 1600)
  assert.ok(normal.includes('position startpos moves e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6'))
  assert.ok(normal.includes('setoption name UCI_Elo value 1600'))
  assert.ok(engineCommands(line, 250).includes('setoption name UCI_Elo value 1320'))
  assert.ok(engineCommands(line, 3200).includes('setoption name UCI_LimitStrength value false'))
  const { legal } = gameState(line)
  assert.equal(computerChoice(legal, 'e2e4', 250), undefined)
  assert.equal(computerChoice(legal, 'f1e2', 1600).san, 'Be2')
  assert.notEqual(computerChoice(legal, 'f1e2', 250, () => 0).san, 'Be2')
  assert.equal(computerChoice(legal, 'f1e2', 250, () => .99).san, 'Be2')
})

test('checkmate and drawn games stop play, including repetitions spanning the drill', () => {
  const fromMoves = moves => gameState(prepareLine({ ...openings[0], moves: moves.split(' ') }))
  const fromFen = after => gameState({ moves: [{ after }] })
  assert.equal(fromMoves('f3 e5 g4 Qh4#').result, 'Black wins by checkmate')
  assert.equal(fromMoves('Nf3 Nf6 Ng1 Ng8').result, null)
  assert.equal(fromMoves('Nf3 Nf6 Ng1 Ng8 Nf3 Nf6 Ng1 Ng8').result, 'Draw by repetition')
  assert.equal(fromFen('7k/5K2/6Q1/8/8/8/8/8 b - - 0 1').result, 'Draw by stalemate')
  assert.equal(fromFen('7k/8/8/8/8/8/8/K7 w - - 0 1').result, 'Draw by insufficient material')
  assert.equal(fromFen('7k/8/8/8/8/8/8/KR6 w - - 100 90').result, 'Draw by 50-move rule')
})

test('promotion options, en passant and castling survive the handoff', () => {
  const promotion = gameState({ moves: [{ after: '7k/P7/8/8/8/8/8/K7 w - - 0 1' }] })
  assert.deepEqual(promotion.legal.filter(m => m.promotion).map(m => m.promotion).sort(), ['b', 'n', 'q', 'r'])
  assert.equal(computerChoice(promotion.legal, 'a7a8n', 1600).promotion, 'n')
  const legal = moves => gameState(prepareLine({ ...openings[0], moves: moves.split(' ') })).legal
  assert.ok(legal('e4 a6 e5 d5').some(m => m.isEnPassant()))
  assert.ok(legal('e4 e5 Nf3 Nc6 Bc4 Nf6').some(m => m.isKingsideCastle()))
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { originalLines as openings, openings as baseLines } from '../src/openings.ts'
import { advance, currentBoard, moveSlides, movesPlayed, prepareLine, record, soundForPly, start, turn } from '../src/trainer.ts'
import { appendMove, computerChoice, engineCommands, gameState, takeBack } from '../src/continuation.ts'

function finish(opening, side) {
  const line = prepareLine(opening)
  return line.moves.reduce((round, { from, to, color }) =>
    advance(round, color === side ? { type: 'play', from, to } : { type: 'reply' }), start(line, side))
}

function play(round, san) {
  const move = gameState(round.line).legal.find(m => m.san === san)
  assert.ok(move, san + ' must be legal')
  return appendMove(round, move)
}

test('two-color drills hand off at the exact opening boundary regardless of who moves next', () => {
  for (const opening of [baseLines[0], baseLines[2]]) {
    const line = prepareLine(opening)
    for (const side of ['w', 'b']) {
      let round = start(line, side)
      for (const { from, to } of line.moves) round = advance(round, { type: 'play', from, to }, true)
      const game = gameState(round.line)
      assert.equal(game.color, opening.moves.length % 2 ? 'b' : 'w')
      assert.equal(turn(round, true), 'finished')
      const next = game.legal[0]
      assert.equal(advance(round, { type: 'play', from: next.from, to: next.to }, true), round)
      const continued = appendMove(round, next)
      assert.equal(continued.ply, line.moves.length + 1)
      assert.equal(turn(continued, true), 'finished')
      assert.deepEqual(record({}, continued), record({}, round))
      assert.equal(movesPlayed(continued), line.moves.filter(m => m.color === side).length)
      assert.equal(takeBack(continued).ply, game.color === side ? round.ply : continued.ply)
    }
  }
})

test('take-backs never remove opening moves or the computer’s first continuation as White', () => {
  for (const side of ['w', 'b']) {
    const drill = finish(openings[0], side)
    const partial = { ...drill, ply: drill.ply - 1 }
    assert.equal(takeBack(partial), partial)
    assert.equal(takeBack(drill), drill)
  }
  const waiting = play(finish(openings[0], 'b'), 'Be2')
  assert.equal(takeBack(waiting), waiting)
})

for (const side of ['w', 'b']) {
  test('undo as ' + side + ' restores the player turn before or after a computer reply', () => {
    const drill = finish(openings[0], side)
    const ready = side === 'w' ? drill : play(drill, 'Be2')
    const played = play(ready, side === 'w' ? 'Be2' : 'e6')
    const replied = play(played, side === 'w' ? 'e6' : 'O-O')
    for (const position of [played, replied]) {
      const restored = takeBack(position)
      assert.deepEqual(restored, ready)
      assert.equal(turn(restored), 'finished')
      assert.equal(gameState(restored.line).color, side)
      assert.equal(takeBack(restored), restored)
      assert.deepEqual(record({}, restored), record({}, drill))
      assert.equal(appendMove(restored, replied.line.moves.at(-1)), restored)
      const alternative = play(restored, side === 'w' ? 'Be3' : 'g6')
      assert.deepEqual(takeBack(alternative), ready)
    }
    assert.deepEqual(moveSlides(played.line, played.ply, ready.ply), side === 'w'
      ? [{ from: 'e2', to: 'f1' }] : [{ from: 'e6', to: 'e7' }])
  })
}

test('repeated undo restores castling rights, captured pieces and the original opening', () => {
  const drill = finish(openings[0], 'w')
  const first = play(play(drill, 'Be2'), 'e6')
  const second = play(play(first, 'O-O'), 'Nc6')
  const third = play(play(second, 'Nxc6'), 'bxc6')
  assert.deepEqual(takeBack(third), second)
  assert.deepEqual(takeBack(second), first)
  assert.deepEqual(takeBack(first), drill)
  assert.deepEqual(moveSlides(second.line, second.ply - 1, first.ply), [
    { from: 'g1', to: 'e1' }, { from: 'f1', to: 'h1' },
  ])
})

test('all base lines and original drills hand off to the correct side with legal continuations', () => {
  for (const opening of [...baseLines, ...openings]) {
    const line = prepareLine(opening)
    const next = gameState(line)
    assert.equal(next.result, null)
    assert.equal(next.color, opening.moves.length % 2 ? 'b' : 'w')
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

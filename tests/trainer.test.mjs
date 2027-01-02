import test from 'node:test'
import assert from 'node:assert/strict'
import { originalLines as openings } from '../src/openings.ts'
import { Chess } from 'chess.js'
import { advance, balance, currentBoard, isMastered, masteredThisRun, materialBalance, moveSlides, movesPlayed, prepareLine, record, scoreKey, soundForPly, start, startingSide, turn } from '../src/trainer.ts'

test('new openings use the selected starting color or draw a fresh random side', () => {
  for (const last of ['w', 'b']) {
    assert.equal(startingSide('last', last), last)
    assert.equal(startingSide('w', last), 'w')
    assert.equal(startingSide('b', last), 'b')
    assert.equal(startingSide('random', last, () => .49), 'w')
    assert.equal(startingSide('random', last, () => .5), 'b')
  }
})

test('the 33 original longer drills remain in their requested groups', () => {
  assert.equal(openings.length, 33)
  assert.equal(new Set(openings.map(o => o.id)).size, 33)
  assert.equal(new Set(openings.map(o => o.name)).size, 33)
  for (const [group, count] of [['e4', 12], ['d4', 13], ['other', 8]]) {
    const members = openings.filter(o => o.group === group)
    assert.equal(members.length, count)
    if (group !== 'other') assert.ok(members.every(o => o.moves[0] === group))
  }
  assert.deepEqual(openings.find(o => o.id === 'st-george-goat-horns').moves.slice(0, 4), ['e4', 'a6', 'd4', 'c6'])
})

for (const opening of openings) {
  for (const side of ['w', 'b']) {
    test(opening.name + ' as ' + side, () => {
      const line = prepareLine(opening)
      let round = start(line, side)
      assert.equal(turn(round), side === 'w' ? 'player' : 'computer')
      assert.equal(line.moves.length % 2, 0)
      assert.ok(line.moves.length >= 10)
      for (const [index, m] of line.moves.entries()) {
        assert.equal(m.san, opening.moves[index])
        const board = currentBoard(round)
        assert.equal(board.fen(), m.before)
        const play = { type: 'play', from: m.from, to: m.to }
        const reply = { type: 'reply' }
        const human = board.turn() === side
        assert.equal(turn(round), human ? 'player' : 'computer')
        assert.equal(advance(round, human ? reply : play), round)
        round = advance(round, human ? play : reply)
        assert.equal(round.ply, index + 1)
        assert.equal(currentBoard(round).fen(), m.after)
      }
      assert.equal(turn(round), 'finished')
      assert.equal(movesPlayed(round), opening.moves.length / 2)
      assert.equal(advance(round, { type: 'reply' }), round)
      assert.equal(advance(round, { type: 'hint' }), round)
      const results = record({}, round)
      assert.deepEqual(results[scoreKey(opening, side)], { completions: 1, mastered: true, pedro: opening.moves.length / 2 })
      assert.equal(isMastered(results[scoreKey(opening, side)]), true)
      assert.equal(balance(record(results, round)), opening.moves.length / 2)
    })
  }
}

test('review animates only the move crossed, including back to the initial position', () => {
  const line = prepareLine(openings.find(o => o.id === 'sicilian'))
  assert.deepEqual(moveSlides(line, 2, 1), [{ from: 'c5', to: 'c7' }])
  assert.deepEqual(moveSlides(line, 1, 0), [{ from: 'e4', to: 'e2' }])
  assert.deepEqual(moveSlides(line, 0, 1), [{ from: 'e2', to: 'e4' }])
  assert.deepEqual(moveSlides(line, 1, 2), [{ from: 'c7', to: 'c5' }])
  assert.deepEqual(moveSlides(line, 2, 0), [])
  assert.deepEqual(moveSlides(line, 0, 0), [])
})

test('undoing a capture moves only the capturing piece and restores the victim in place', () => {
  const line = prepareLine(openings.find(o => o.id === 'sicilian'))
  const round = start(line, 'w')
  assert.deepEqual(moveSlides(line, 7, 6), [{ from: 'd4', to: 'f3' }])
  assert.deepEqual(currentBoard(round, 6).get('d4'), { color: 'b', type: 'p' })
  assert.deepEqual(moveSlides(line, 6, 5), [{ from: 'd4', to: 'c5' }])
  assert.deepEqual(currentBoard(round, 5).get('d4'), { color: 'w', type: 'p' })
})

test('material follows the reviewed capture and recapture for either player', () => {
  const line = prepareLine(openings.find(o => o.id === 'sicilian'))
  for (const side of ['w', 'b']) {
    const round = start(line, side)
    assert.deepEqual([0, 5, 6, 7, 6].map(ply => materialBalance(currentBoard(round, ply))), [0, 0, -1, 0, -1])
  }
})

test('material uses standard piece values and updates after promotion', () => {
  const board = new Chess('7k/P7/8/8/8/8/8/K7 w - - 0 1')
  assert.equal(materialBalance(board), 1)
  for (const [promotion, value] of [['q', 9], ['r', 5], ['b', 3], ['n', 3]]) {
    board.move({ from: 'a7', to: 'a8', promotion })
    assert.equal(materialBalance(board), value)
    board.undo()
  }
})

test('castling reverses the king and rook together', () => {
  const line = prepareLine({ ...openings[0], moves: 'd4 d5 Nc3 Nf6 Bf4 e6 Qd2 Be7 O-O-O O-O'.split(' ') })
  assert.deepEqual(moveSlides(line, 10, 9), [{ from: 'g8', to: 'e8' }, { from: 'f8', to: 'h8' }])
  assert.deepEqual(moveSlides(line, 9, 8), [{ from: 'c1', to: 'e1' }, { from: 'd1', to: 'a1' }])
})

test('opening sounds distinguish normal moves, captures by either side and completion', () => {
  const line = prepareLine(openings.find(o => o.id === 'sicilian'))
  assert.equal(soundForPly(line, 0), null)
  assert.deepEqual(line.moves.map((_, i) => soundForPly(line, i + 1)), [
    'move', 'move', 'move', 'move', 'move', 'capture', 'capture', 'move', 'move', 'complete',
  ])
})

test('a capture that finishes the line plays only the completion sound', () => {
  const line = prepareLine(openings.find(o => o.name === 'Grob Opening'))
  assert.ok(line.moves.at(-1).captured)
  assert.equal(soundForPly(line, line.moves.length), 'complete')
})

test('legal moves outside the line count as mistakes and hints count once per move', () => {
  const line = prepareLine(openings[0])
  const initial = start(line, 'w')
  let round = advance(initial, { type: 'play', from: 'd2', to: 'd4' })
  assert.equal(round.ply, 0)
  assert.equal(round.error, 'd4')
  assert.equal(round.mistakes, 1)
  assert.equal(currentBoard(round).fen(), currentBoard(initial).fen())
  assert.deepEqual(record({}, round), {})
  round = advance(round, { type: 'hint' })
  assert.equal(round.hint, 'piece')
  assert.equal(round.error, undefined)
  assert.equal(round.hints, 1)
  round = advance(round, { type: 'hint' })
  assert.equal(round.hint, 'move')
  assert.equal(advance(round, { type: 'hint' }), round)
  assert.equal(round.hints, 1)
  for (const m of line.moves) {
    round = advance(round, m.color === 'w' ? { type: 'play', from: m.from, to: m.to } : { type: 'reply' })
    assert.equal(round.hint, null)
    assert.equal(round.error, undefined)
  }
  const results = record(record({}, round), round)
  assert.deepEqual(results[scoreKey(openings[0], 'w')], { completions: 2, mastered: false, pedro: 0 })
  assert.equal(isMastered(results[scoreKey(openings[0], 'w')]), false)
  assert.deepEqual(start(line, 'w'), initial)
})

function finish(round) {
  for (const m of round.line.moves.slice(round.ply)) {
    round = advance(round, m.color === round.side ? { type: 'play', from: m.from, to: m.to } : { type: 'reply' })
  }
  assert.equal(turn(round), 'finished')
  return round
}

test('both colors requires every move by hand and only rewards the selected side', () => {
  const opening = openings[0]
  const line = prepareLine(opening)
  for (const side of ['w', 'b']) {
    let round = start(line, side)
    for (const move of line.moves) {
      assert.equal(turn(round, true), 'player')
      assert.equal(advance(round, { type: 'reply' }, true), round)
      assert.deepEqual(record({}, round), {})
      round = advance(round, { type: 'play', from: move.from, to: move.to }, true)
    }
    assert.equal(turn(round, true), 'finished')
    assert.deepEqual(round.manualMoves, line.moves.map(() => true))
    assert.deepEqual(record({}, round), {
      [scoreKey(opening, side)]: { completions: 1, mastered: true, pedro: 5 },
    })
    assert.equal(balance(record(record({}, round), finish(start(line, side)))), 5)
  }
})

test('a mistake or hint on the other color counts against the selected side', () => {
  const opening = openings[0]
  const line = prepareLine(opening)
  for (const action of [{ type: 'hint' }, { type: 'play', from: 'd2', to: 'd4' }]) {
    let round = advance(start(line, 'b'), action, true)
    assert.equal(round.ply, 0)
    if (action.type === 'hint') {
      assert.equal(round.hint, 'piece')
      round = advance(round, action, true)
      assert.equal(round.hint, 'move')
    } else {
      assert.equal(round.error, 'd4')
      round = advance(round, { type: 'dismiss' }, true)
      assert.equal(round.error, undefined)
    }
    for (const { from, to } of line.moves) round = advance(round, { type: 'play', from, to }, true)
    assert.deepEqual(record({}, round), {
      [scoreKey(opening, 'b')]: { completions: 1, mastered: false, pedro: 0 },
    })
  }
})

test('changing control mid-line resumes on the same square and preserves the move history', () => {
  let round = start(prepareLine(openings[0]), 'w')
  round = advance(round, { type: 'play', from: 'e2', to: 'e4' })
  assert.equal(turn(round), 'computer')
  assert.equal(turn(round, true), 'player')
  const c5 = { type: 'play', from: 'c7', to: 'c5' }
  assert.equal(advance(round, c5), round)
  round = advance(round, c5, true)
  round = advance(round, { type: 'play', from: 'g1', to: 'f3' }, true)
  assert.equal(turn(round, false), 'computer')
  round = advance(round, { type: 'reply' })
  assert.deepEqual(round.manualMoves, [true, true, true, false])
  assert.equal(turn(round, true), 'player')
  assert.equal(round.side, 'w')
})

test('hint levels restart for every move and the first hint alone disqualifies a run', () => {
  const line = prepareLine(openings[0])
  const initial = start(line, 'b')
  assert.equal(advance(initial, { type: 'hint' }), initial)
  let round = advance(initial, { type: 'reply' })
  round = advance(round, { type: 'hint' })
  assert.equal(round.hint, 'piece')
  assert.equal(balance(record({}, finish(round))), 0)
  round = advance(round, { type: 'play', from: 'c7', to: 'c5' })
  assert.equal(round.hint, null)
  round = advance(round, { type: 'reply' })
  round = advance(round, { type: 'hint' })
  assert.equal(round.hint, 'piece')
  assert.equal(round.hints, 2)
  assert.equal(balance(record({}, finish(advance(round, { type: 'hint' })))), 0)
})

test('illegal attempts leave the round untouched and preserve mastery and pedro for both sides', () => {
  const line = prepareLine(openings[0])
  for (const side of ['w', 'b']) {
    const initial = start(line, side)
    const round = side === 'w' ? initial : advance(initial, { type: 'reply' })
    const illegal = side === 'w' ? { type: 'play', from: 'e2', to: 'e5' } : { type: 'play', from: 'c7', to: 'c4' }
    const unchanged = advance(round, illegal)
    assert.equal(unchanged, round)
    const hinted = advance(round, { type: 'hint' })
    assert.equal(advance(hinted, illegal), hinted)
    const score = record({}, finish(unchanged))[scoreKey(openings[0], side)]
    assert.deepEqual(score, { completions: 1, mastered: true, pedro: 5 })
  }
})

for (const [reason, actions] of [
  ['a legal move outside the line', [{ type: 'play', from: 'd2', to: 'd4' }]],
  ['a piece hint', [{ type: 'hint' }]],
  ['the full arrow', [{ type: 'hint' }, { type: 'hint' }]],
]) {
  test('a finish after ' + reason + ' counts only as Completed', () => {
    const initial = start(prepareLine(openings[0]), 'w')
    const completed = finish(actions.reduce(advance, initial))
    assert.equal(masteredThisRun(completed), false)
    const score = record({}, completed)[scoreKey(openings[0], 'w')]
    assert.deepEqual(score, { completions: 1, mastered: false, pedro: 0 })
  })
}

test('a mistake on the last move prevents mastery as Black', () => {
  const line = prepareLine(openings[0])
  let round = start(line, 'b')
  for (const m of line.moves.slice(0, -1)) {
    round = advance(round, m.color === 'b' ? { type: 'play', from: m.from, to: m.to } : { type: 'reply' })
  }
  const completed = finish(advance(round, { type: 'play', from: 'a7', to: 'a5' }))
  assert.equal(completed.mistakes, 1)
  assert.equal(masteredThisRun(completed), false)
  assert.equal(balance(record({}, completed)), 0)
})

test('only a clean run earns the star and one-time reward, and both persist after a retry or reload', () => {
  const line = prepareLine(openings[0])
  const initial = start(line, 'w')
  let progress = {}
  assert.equal(balance(progress), 0)
  const assisted = finish(advance(initial, { type: 'hint' }))
  progress = record(progress, assisted)
  assert.equal(balance(progress), 0)
  const retried = finish(advance(initial, { type: 'play', from: 'd2', to: 'd4' }))
  progress = record(progress, retried)
  assert.equal(balance(progress), 0)
  assert.deepEqual(progress[scoreKey(openings[0], 'w')], { completions: 2, mastered: false, pedro: 0 })
  progress = record(progress, finish(initial))
  assert.equal(balance(progress), 5)
  assert.deepEqual(progress[scoreKey(openings[0], 'w')], { completions: 3, mastered: true, pedro: 5 })
  assert.equal(isMastered(progress[scoreKey(openings[0], 'w')]), true)
  progress = JSON.parse(JSON.stringify(progress))
  progress = record(record(progress, finish(initial)), assisted)
  assert.equal(balance(progress), 5)
  assert.deepEqual(progress[scoreKey(openings[0], 'w')], { completions: 5, mastered: true, pedro: 5 })
  assert.equal(isMastered(progress[scoreKey(openings[0], 'w')]), true)
  progress = record(progress, finish(start(line, 'b')))
  assert.equal(balance(progress), 10)
  progress = record(progress, finish(start(prepareLine(openings[2]), 'w')))
  assert.equal(balance(progress), 17)
})

test('a full move count still waits for the last computer reply before awarding coins', () => {
  const line = prepareLine(openings[0])
  let round = start(line, 'w')
  for (const m of line.moves.slice(0, -1)) {
    round = advance(round, m.color === 'w' ? { type: 'play', from: m.from, to: m.to } : { type: 'reply' })
  }
  assert.equal(movesPlayed(round), 5)
  assert.equal(masteredThisRun(round), false)
  assert.deepEqual(record({}, round), {})
  assert.equal(balance(record({}, advance(round, { type: 'reply' }))), 5)
})

test('legacy achievements map to the two current levels without extra coins', () => {
  const key = scoreKey(openings[2], 'w')
  const legacy = { [key]: { completions: 4, perfect: 2 } }
  assert.equal(isMastered(legacy[key]), true)
  assert.equal(isMastered({ completions: 1, perfect: 0, pedro: 7 }), false)
  assert.equal(isMastered({ completions: 1, perfect: 0, pedro: 0 }), false)
  assert.equal(balance(legacy), 0)
  const updated = record(legacy, finish(start(prepareLine(openings[2]), 'w')))
  assert.deepEqual(updated[key], { completions: 5, perfect: 2, mastered: true, pedro: 7 })
  assert.equal(isMastered(updated[key]), true)
  const paid = { [key]: { completions: 1, pedro: 7 } }
  assert.equal(isMastered(paid[key]), false)
  const replay = record(paid, finish(start(prepareLine(openings[2]), 'w')))
  assert.equal(balance(replay), 7)
  assert.equal(isMastered(replay[key]), true)
})

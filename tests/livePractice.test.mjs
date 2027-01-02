import test from 'node:test'
import assert from 'node:assert/strict'
import { Chess } from 'chess.js'
import { openings, originalLines } from '../src/openings.ts'
import { byId, familyBranch, repertoire } from '../src/repertoire.ts'
import { continuations, milestones } from '../src/liveBook.ts'
import { baseOf, liveLine, matchAt } from '../src/livePractice.ts'
import { advance, currentBoard, drillLength, masteredThisRun, movesPlayed, nextMoves,
  prepareLine, record, soundForPly, start, turn } from '../src/trainer.ts'
import { appendMove, gameState, takeBack } from '../src/continuation.ts'

const options = round => nextMoves(round).map(m => m.san)
const match = round => matchAt(round.line, round.ply)
const fresh = (mode = 'freestyle', side = 'w', opening = originalLines[0]) => start(liveLine(mode, opening), side)
function play(round, moves, both = true) {
  for (const san of moves.split(' ')) {
    const move = nextMoves(round).find(m => m.san === san)
    assert.ok(move, san + ' should be available')
    round = advance(round, { type: 'play', from: move.from, to: move.to }, both)
    assert.equal(round.line.moves[round.ply - 1].san, san)
  }
  return round
}

test('General includes all variations of the chosen family, including alternate move orders', () => {
  for (const root of openings) {
    const family = familyBranch(root.familyId)
    const source = family.lines.at(-1)
    const round = fresh('general', 'b', source)
    assert.equal(baseOf(source), root)
    assert.equal(match(round).title, root.name)
    assert.equal(match(round).subtitle, 'General Practice')
    assert.equal(match(round).info, root)
    assert.equal(turn(round), 'computer')
    assert.deepEqual(new Set(options(round)), new Set([root, ...family.lines].map(o => o.moves[0])))
  }
  const queen = fresh('general', 'w', openings.find(o => o.familyId === 'queens-gambit'))
  const replies = options(play(queen, 'd4'))
  assert.ok(replies.includes('d5') && replies.includes('Nf6'))
  assert.ok(!replies.includes('f5'))
})

test('Freestyle offers each distinct next move with equal probability, starting as Black', () => {
  const round = fresh('freestyle', 'b')
  assert.equal(match(round).info, undefined)
  assert.equal(match(round).title, 'Freestyle')
  assert.equal(turn(round), 'computer')
  assert.deepEqual(new Set(options(round)), new Set(repertoire.map(o => o.moves[0])))
  function checkReplies(position) {
    const sans = options(position)
    const responses = sans.map((_, i) => {
      const reply = advance(position, { type: 'reply', sample: (i + .5) / sans.length })
      assert.equal(turn(reply), 'player')
      return reply.line.moves.at(-1).san
    })
    assert.equal(new Set(responses).size, sans.length)
    assert.deepEqual(responses, sans)
  }
  checkReplies(round)
  checkReplies(play(fresh(), 'e4', false))
  checkReplies(play(fresh('general'), 'e4 c5 Nf3'))
  checkReplies(play(fresh(), 'e4 Nf6 Nc3 d5 exd5 Nxd5 Nf3'))
})

test('every base and main drill has multiple live paths and every Classic drill follows a legal book path', () => {
  const board = new Chess()
  const roots = fresh().line.live.positions[0].branches
  const milestoneDrills = new Set(Object.values(milestones).flat().map(row => row[3]).filter(Boolean))
  assert.deepEqual(roots.map(b => b.family), openings)
  for (const [id, rows] of Object.entries(continuations)) {
    const line = byId.get(id)
    assert.ok(line, id)
    for (const [ply, ...tails] of rows) {
      assert.ok(ply > 0 && ply <= line.moves.length && tails.length, id)
      assert.equal(new Set(tails).size, tails.length)
    }
  }
  function verify(node) {
    if (node.label) {
      assert.ok(node.label.variation.trim() && node.label.description.trim())
      assert.match(node.label.eco, /^[A-E]\d{2}$/)
    }
    let leaves = 0
    for (const [san, child] of node.next) {
      assert.equal(board.move(san, { strict: true }).san, san)
      leaves += verify(child)
      board.undo()
    }
    if (node.named && !milestoneDrills.has(node.named.id)) assert.ok(leaves >= 2, node.named.id)
    return leaves || 1
  }
  for (const root of roots) {
    const id = root.family.familyId
    assert.equal(fresh('general', 'w', root.family).line.live.positions[0].branches[0], root)
    for (const line of familyBranch(id).lines) {
      const end = line.moves.reduce((b, san) => b.next.get(san), root)
      assert.equal(end.named, line)
    }
    for (const [moves, eco, name, classicId, reply] of milestones[id]) {
      const node = moves.split(' ').reduce((b, san) => b.next.get(san), root)
      assert.equal(node.label.variation, name)
      assert.equal(node.label.eco, eco)
      if (classicId) {
        const end = reply ? node.next.get(reply) : node
        assert.equal(end.named.id, classicId)
        assert.equal((end.label ?? node.label).variation, name)
      }
    }
    verify(root)
  }
})

test('all 25 added families and 462 variations are recognized in both live modes', () => {
  const originals = new Set(originalLines.map(line => line.familyId))
  const added = openings.filter(root => !originals.has(root.familyId))
  assert.equal(added.length, 25)
  const freestyle = fresh()
  let variations = 0
  for (const root of added) {
    const general = fresh('general', 'w', root)
    const lines = familyBranch(root.familyId).lines
    variations += lines.length
    for (const line of [root, ...lines]) {
      const moves = line.moves.join(' ')
      const local = play(general, moves)
      const global = play(freestyle, moves)
      for (const round of [local, global]) {
        assert.equal(match(round).family, root, moves)
        assert.equal(match(round).named, line, moves)
        assert.equal(match(round).subtitle, line.variation, moves)
        assert.equal(match(round).info.eco, line.eco, moves)
      }
      // Some tactical lines share forced moves before their first choice.
      let branch = local.line.live.positions.at(-1).branches[0]
      while (branch.next.size === 1) branch = branch.next.values().next().value
      assert.ok(branch.next.size >= 2, moves)
      const choices = new Set(options(global))
      for (const san of options(local)) assert.ok(choices.has(san), moves + ' ' + san)
    }
  }
  assert.equal(variations, 462)
})

test('Freestyle can switch from Center Game to Danish Gambit while General stays in its family', () => {
  const prefix = 'e4 e5 d4 exd4'
  const center = play(fresh(), prefix)
  assert.equal(match(center).title, 'Center Game')
  const danish = play(center, 'c3')
  assert.equal(match(danish).title, 'Danish Gambit')
  assert.equal(match(danish).subtitle, 'Base Line')
  assert.equal(match(play(danish, 'dxc3')).subtitle, 'Accepted')
  assert.equal(match(takeBack(danish)).named, match(center).named)
  const local = play(fresh('general', 'w', match(center).named), prefix)
  assert.ok(!options(local).includes('c3'))
  assert.ok(options(local).includes('Qxd4'))
})

test('Franco-Sicilian stops at 3...e6 in Classic and keeps both live replies', () => {
  const san = 'e4 c5 Nf3 Nc6 d4 e6'
  const opening = familyBranch('sicilian').lines.find(o => o.variation === 'Franco-Sicilian Variation')
  assert.equal(opening.eco, 'B32')
  assert.equal(turn(play(start(prepareLine(opening), 'w'), san)), 'finished')
  for (const mode of ['general', 'freestyle']) {
    const round = play(fresh(mode, 'w', opening), san)
    assert.equal(match(round).named, opening)
    assert.equal(match(round).subtitle, opening.variation)
    assert.deepEqual(options(round).sort(), ['Nc3', 'd5'])
  }
})

test('Classic still expects only the original Scandinavian Exchange sequence', () => {
  const drill = byId.get('v-d2fb2508')
  const before = play(start(prepareLine(drill), 'w'), 'e4 Nf6 Nc3 d5 exd5 Nxd5 Nf3')
  assert.deepEqual(options(before), ['Nc6'])
  assert.equal(turn(play(before, 'Nc6')), 'finished')
})

test('the same named position is recognized through either recorded move order', () => {
  for (const prefix of ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3', 'e4 c5 Nf3 a6 d4 cxd4 Nxd4 d6 Nc3']) {
    const before = play(fresh(), prefix)
    assert.notEqual(match(before).subtitle, 'Najdorf Variation')
    const after = play(before, prefix.includes('a6') ? 'Nf6' : 'a6')
    assert.equal(match(after).subtitle, 'Najdorf Variation')
    assert.equal(match(after).info.eco, 'B90')
  }
})

test('hints expose every source and destination without committing to one route', () => {
  const round = fresh()
  const first = advance(round, { type: 'hint' })
  const second = advance(first, { type: 'hint' })
  assert.equal(first.hint, 'piece')
  assert.equal(second.hint, 'move')
  assert.equal(second.line, round.line)
  assert.deepEqual(nextMoves(second).filter(m => m.from === 'g2').map(m => m.to).sort(), ['g3', 'g4'])
  assert.equal(match(play(second, 'e4 c5')).family, openings[0])
  assert.equal(match(play(second, 'e4 e6')).family, openings[1])
  assert.equal(match(play(second, 'd4 d5 c4 c6')).title, 'Slav Defense')
  const sicilian = play(fresh('general'), 'e4 c5')
  assert.deepEqual(new Set(options(sicilian)), new Set(['Nf3', 'c3', 'Nc3', 'c4', 'f4', 'd4', 'b4']))
  assert.equal(advance(sicilian, { type: 'play', from: 'a2', to: 'a5' }), sicilian)
  const wrong = advance(sicilian, { type: 'play', from: 'a2', to: 'a3' })
  assert.equal(wrong.error, 'a3')
  assert.equal(wrong.line, sicilian.line)
  assert.equal(play(wrong, 'c3').error, undefined)
})

const dragon = 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6'
test('deepest named match, hints and descriptions follow the displayed position and undo', () => {
  const root = fresh()
  const after = play(root, dragon)
  assert.equal(soundForPly(after.line, 2), 'move')
  assert.equal(match(after).subtitle, 'Accelerated Dragon')
  assert.equal(turn(after), 'player')
  const deeper = play(after, 'c4 Bg7 Be3 Nf6')
  assert.equal(match(deeper).subtitle, 'Accelerated Dragon, Maróczy Bind')
  assert.notEqual(match(deeper).info.description, match(after).info.description)
  assert.equal(matchAt(deeper.line, 8).info, match(after).info)
  assert.equal(matchAt(deeper.line, 9).subtitle, 'Accelerated Dragon, Maróczy Bind')
  assert.equal(matchAt(deeper.line, 9).info.eco, 'B36')
  assert.equal(matchAt(deeper.line, 0).info, undefined)
  const restored = takeBack(deeper)
  assert.equal(restored.ply, 11)
  assert.equal(match(restored).info.eco, 'B38')
  assert.equal(match(takeBack(play(after, 'c4'))).info, match(after).info)
  assert.equal(takeBack(play(root, 'c4')).ply, 0)
  const white = play(root, 'e4', false)
  const reply = advance(white, { type: 'reply', sample: 0 })
  for (const position of [reply, white]) {
    const undo = takeBack(position)
    assert.equal(undo.ply, 0)
    assert.deepEqual(undo.line, root.line)
    assert.deepEqual(undo.manualMoves, [])
    assert.equal(match(undo).title, 'Freestyle')
    assert.equal(match(undo).info, undefined)
  }
  assert.equal(advance(white, { type: 'reply', sample: 0 }, true), white)
})

for (const mode of ['general', 'freestyle']) {
  test(mode + ' recognizes the defining move and retains the name on different continuations', () => {
    const before = play(fresh(mode, 'w', byId.get('alekhine')), 'e4 Nf6 Nc3')
    assert.notEqual(match(before).subtitle, 'Scandinavian Variation')
    const named = play(before, 'd5')
    assert.equal(match(named).subtitle, 'Scandinavian Variation')
    assert.equal(match(named).info.eco, 'B02')
    assert.equal(match(takeBack(named)).info, match(before).info)
    const choice = play(named, 'exd5 Nxd5 Nf3')
    const hints = advance(advance(choice, { type: 'hint' }, true), { type: 'hint' }, true)
    for (const san of ['Bg4', 'Nxc3', 'Nc6', 'g6', 'Bf5', 'c6']) {
      const next = play(hints, san)
      assert.equal(match(next).title, byId.get('alekhine').name)
      assert.equal(match(next).info.variation, 'Scandinavian Variation')
      assert.ok(options(next).length)
      assert.deepEqual(options(takeBack(next)), options(choice))
    }
    const french = play(fresh(mode, 'w', byId.get('french')), 'e4 e6 d4 d5')
    assert.notEqual(match(french).subtitle, 'Advance Variation')
    assert.equal(match(play(french, 'e5')).subtitle, 'Advance Variation')
    assert.equal(match(play(french, 'exd5')).subtitle, 'Exchange Variation')
  })

  test(mode + ' counts player moves only, or every opening half-move with both colors enabled', () => {
    for (const side of ['w', 'b']) {
      let round = fresh(mode, side)
      assert.equal(movesPlayed(round), 0)
      for (const san of 'e4 c5 Nf3 Nc6'.split(' ')) {
        const before = movesPlayed(round)
        const manual = turn(round) === 'player'
        const moves = options(round)
        const sample = (moves.indexOf(san) + 0.5) / moves.length
        round = manual ? play(round, san, false) : advance(round, { type: 'reply', sample })
        assert.equal(movesPlayed(round), before + Number(manual))
        assert.equal(movesPlayed(round, true), round.ply)
      }
      assert.equal(movesPlayed(round), 2)
      assert.equal(movesPlayed(takeBack(round)), 1)
    }
    const both = play(fresh(mode), 'e4 c5 Nf3')
    assert.equal(movesPlayed(both, true), 3)
    assert.equal(movesPlayed(takeBack(both), true), 2)
  })

  test(mode + ' completes only at a leaf, never pays, and hands the position to the engine', () => {
    const initial = fresh(mode)
    const named = play(initial, dragon + ' c4 Bg7 Nc2')
    assert.equal(turn(named, true), 'player')
    const classicEnd = play(named, 'd6 Be2 Nh6')
    assert.equal(match(classicEnd).subtitle, 'Accelerated Dragon, Simagin Variation')
    assert.ok(options(classicEnd).length > 1)
    let end = classicEnd
    while (options(end).length) end = play(end, options(end)[0])
    assert.equal(turn(end), 'finished')
    assert.equal(soundForPly(end.line, end.ply), 'complete')
    assert.equal(masteredThisRun(end), false)
    const scores = { 'sicilian/w': { completions: 1, pedro: 5 } }
    assert.equal(record(scores, end), scores)
    assert.equal(drillLength(end.line), end.ply)
    const game = gameState(end.line)
    assert.equal(currentBoard(end).fen(), game.legal[0].before)
    const player = { ...end, side: game.color }
    const extended = appendMove(player, game.legal[0])
    assert.equal(movesPlayed(extended), end.ply)
    assert.equal(movesPlayed(extended, true), end.ply)
    assert.deepEqual(takeBack(extended), player)
    assert.deepEqual(start(extended.line, 'w'), initial)
    const undo = takeBack(end)
    assert.equal(turn(undo, true), 'player')
    assert.deepEqual(play(undo, end.line.moves.at(-1).san), end)
    assert.equal(match(takeBack(classicEnd)).subtitle, 'Accelerated Dragon, Maróczy Bind')
  })
}

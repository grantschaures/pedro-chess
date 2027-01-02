import test from 'node:test'
import assert from 'node:assert/strict'
import { Chess } from 'chess.js'
import { openings, originalLines } from '../src/openings.ts'
import { variations } from '../src/variations.ts'
import { milestones } from '../src/liveBook.ts'
import { branchAt, byId, entryLabel, familyBranch, lineName, linePreview, parentOf, practiceLines, repertoire, searchLines } from '../src/repertoire.ts'
import { orderedOpenings } from '../src/folders.ts'
import { advance, balance, moveCount, prepareLine, record, resetOpeningProgress, scoreFor, start, turn } from '../src/trainer.ts'

test('library roots show short summaries and play the exact base sequences', () => {
  const expected = {
    'sicilian': 'e4 c5',
    'french': 'e4 e6',
    'ruy-lopez': 'e4 e5 Nf3 Nc6 Bb5',
    'caro-kann': 'e4 c6',
    'italian': 'e4 e5 Nf3 Nc6 Bc4',
    'scandinavian': 'e4 d5',
    'pirc': 'e4 d6 d4 Nf6',
    'alekhine': 'e4 Nf6',
    'kings-gambit': 'e4 e5 f4',
    'scotch': 'e4 e5 Nf3 Nc6 d4',
    'vienna': 'e4 e5 Nc3',
    'st-george-goat-horns': 'e4 a6 d4 c6',
    'petrov': 'e4 e5 Nf3 Nf6',
    'four-knights': 'e4 e5 Nf3 Nc6 Nc3 Nf6',
    'philidor': 'e4 e5 Nf3 d6',
    'modern': 'e4 g6',
    'bishops': 'e4 e5 Bc4',
    'nimzowitsch': 'e4 Nc6',
    'center-game': 'e4 e5 d4',
    'ponziani': 'e4 e5 Nf3 Nc6 c3',
    'owen': 'e4 b6',
    'latvian': 'e4 e5 Nf3 f5',
    'elephant': 'e4 e5 Nf3 d5',
    'danish': 'e4 e5 d4 exd4 c3',
    'queens-gambit': 'd4 d5 c4',
    'slav': 'd4 d5 c4 c6',
    'kings-indian-defense': 'd4 Nf6 c4 g6',
    'nimzo-indian': 'd4 Nf6 c4 e6 Nc3 Bb4',
    'queens-indian': 'd4 Nf6 c4 e6 Nf3 b6',
    'catalan': 'd4 Nf6 c4 e6 g3',
    'bogo-indian': 'd4 Nf6 c4 e6 Nf3 Bb4+',
    'grunfeld': 'd4 Nf6 c4 g6 Nc3 d5',
    'dutch': 'd4 f5',
    'trompowsky': 'd4 Nf6 Bg5',
    'benko': 'd4 Nf6 c4 c5 d5 b5',
    'london': 'd4 d5 Nf3 Nf6 Bf4',
    'modern-benoni': 'd4 Nf6 c4 c5 d5 e6 Nc3 exd5 cxd5 d6',
    'budapest': 'd4 Nf6 c4 e5',
    'old-indian': 'd4 Nf6 c4 d6',
    'blackmar-diemer': 'd4 d5 e4 dxe4 Nc3 Nf6 f3',
    'colle': 'd4 d5 Nf3 Nf6 e3',
    'torre': 'd4 Nf6 Nf3 e6 Bg5',
    'englund': 'd4 e5',
    'richter-veresov': 'd4 Nf6 Nc3 d5 Bg5',
    'english-defense': 'd4 e6 c4 b6',
    'blumenfeld': 'd4 Nf6 c4 e6 Nf3 c5 d5 b5',
    'mikenas': 'd4 Nc6',
    'reti': 'Nf3',
    'english': 'c4',
    'bird': 'f4',
    'kings-indian-attack': 'Nf3 d5 g3',
    'kings-fianchetto': 'g3',
    'nimzowitsch-larsen': 'b3',
    'polish': 'b4',
    'grob': 'g4',
    'van-geet': 'Nc3',
    'van-t-kruijs': 'e3',
    'mieses': 'd3',
  }
  assert.deepEqual(openings.map(o => o.familyId), Object.keys(expected))
  assert.deepEqual(orderedOpenings(undefined, false), openings)
  for (const opening of openings) {
    assert.equal(opening.variation, 'Base Line')
    assert.ok(opening.summary.trim().length > 0)
    assert.ok(opening.summary.trim().split(/\s+/).length <= 12, opening.name)
    assert.equal(opening.moves.join(' '), expected[opening.familyId], opening.name)
    assert.equal(lineName(opening), opening.name)
  }
  assert.equal(searchLines(repertoire, 'base line').length, 58)
  assert.equal(searchLines(repertoire, 'Najdorf').includes(openings[0]), false)
  assert.equal(searchLines(openings, 'Grunfeld')[0].name, 'Grünfeld Defense')
  assert.equal(searchLines(openings, 'Reti')[0].name, 'Réti Opening')
  assert.equal(searchLines(openings, 'Ruy Lopez')[0].name, 'Ruy López Opening')
})

test('all 58 families expose each line exactly once and retain the original drills', () => {
  assert.equal(openings.length, 58)
  assert.deepEqual(Object.keys(variations).sort(), openings.map(o => o.familyId).sort())
  assert.equal(repertoire.length, 2248)
  assert.equal(byId.size, repertoire.length)
  const visited = new Set()
  function visit(branch, root) {
    assert.equal(branchAt(branch.hash), branch)
    assert.ok(branch.lines.length > 1)
    const labels = new Set()
    for (const item of branch.entries) {
      const label = entryLabel(item, branch)
      assert.ok(label && !labels.has(label), branch.hash + ' · ' + label)
      labels.add(label)
      if ('entries' in item) {
        assert.equal(item.parent, branch)
        visit(item, root)
      } else {
        assert.equal(item.familyId, root.familyId)
        assert.equal(item.group, root.group)
        assert.equal(item.moves[0], root.moves[0])
        assert.equal(parentOf(item), branch)
        assert.ok(!visited.has(item.id))
        visited.add(item.id)
        assert.ok(practiceLines(branch, false).includes(item))
      }
    }
  }
  for (const root of openings) {
    assert.equal(byId.get(root.id), root)
    assert.equal(parentOf(root), undefined)
    visit(familyBranch(root.familyId), root)
  }
  assert.equal(visited.size, 2190)
  for (const original of originalLines) assert.ok(visited.has(original.id))
  assert.equal(practiceLines(undefined, false), openings)
})

test('each live variation name has exactly one Classic drill in its family', () => {
  const added = new Set()
  for (const [family, rows] of Object.entries(milestones)) {
    const lines = familyBranch(family).lines
    const byName = new Map(lines.map(line => [line.variation, line]))
    assert.equal(byName.size, lines.length)
    for (const [san, eco, name, id, reply] of rows) {
      const drill = byName.get(name)
      assert.ok(drill, family + ' · ' + name)
      if (!id) continue
      assert.ok(!added.has(id))
      added.add(id)
      assert.equal(byId.get(id), drill)
      assert.equal(drill.eco, eco)
      assert.equal(drill.moves.join(' '), reply ? san + ' ' + reply : san)
      assert.ok(searchLines(lines, name).includes(drill))
      assert.match(linePreview(drill, parentOf(drill)), /^\d+\. \S+( \S+)?$/)
    }
  }
  assert.equal(added.size, 695)
})

function finish(line, side) {
  let round = start(line, side)
  for (const move of line.moves) {
    round = advance(round, move.color === side
      ? { type: 'play', from: move.from, to: move.to }
      : { type: 'reply' })
  }
  assert.equal(turn(round), 'finished', lineName(line.opening))
  return round
}

test('every drill has legal SAN, a distinct final position and a reward for each move actually played', () => {
  const positions = new Map()
  const longDrills = new Set(originalLines.flatMap(o => [o.id, ...variations[o.familyId].map(row => row[0])]))
  for (const opening of repertoire) {
    const title = lineName(opening)
    assert.match(opening.eco, /^[A-E]\d\d$/, title)
    assert.ok(opening.variation && opening.description, title)
    const line = prepareLine(opening)
    assert.deepEqual(line.moves.map(m => m.san), opening.moves, title)
    if (longDrills.has(opening.id)) assert.ok(line.moves.length >= 8 && line.moves.length % 2 === 0, title)
    if (!opening.summary) assert.ok(line.moves.length >= 2, title)
    const board = new Chess(line.moves.at(-1).after)
    assert.ok(!board.isGameOver(), title)
    const position = board.fen().split(' ').slice(0, 4).join(' ')
    assert.ok(!positions.has(position), title + ' duplicates ' + positions.get(position))
    positions.set(position, title)
    for (const side of ['w', 'b']) {
      const count = line.moves.filter(move => move.color === side).length
      assert.equal(moveCount(opening, side), count, title)
      if (!count) {
        const round = start(line, side)
        assert.equal(round.side, 'w')
        assert.equal(turn(round), 'player')
        assert.equal(advance(round, { type: 'reply' }), round)
        assert.deepEqual(record({}, round), {})
        continue
      }
      const completed = finish(line, side)
      const progress = record({}, completed)
      assert.equal(balance(progress), count)
      assert.equal(balance(record(progress, completed)), count)
    }
  }
})

test('short variations show complete move numbers and survive folder storage', () => {
  const [franco] = searchLines(repertoire, 'franco sicilian B32')
  assert.equal(franco.variation, 'Franco-Sicilian Variation')
  assert.equal(linePreview(franco, parentOf(franco)), '3. d4 e6')
  const alapin = familyBranch('sicilian').lines.find(o => o.variation === 'Alapin Variation')
  assert.equal(linePreview(alapin, parentOf(alapin)), '2. c3')
  const folder = { id: 'short', name: 'Short', openingIds: [franco.id, alapin.id] }
  assert.deepEqual(orderedOpenings(JSON.parse(JSON.stringify(folder)), false), [franco, alapin])
})

test('search finds specific nested variations from the root, with or without accents', () => {
  const [attack] = searchLines(repertoire, 'english attack B90 najdorf sicilian')
  assert.equal(parentOf(attack).label, 'Najdorf Variation')
  assert.equal(parentOf(attack).parent, familyBranch('sicilian'))
  assert.ok(searchLines(repertoire, 'maroczy bind').length > 0)
  assert.ok(searchLines(repertoire, 'sicilian fischer-sozin').length > 0)
  assert.ok(searchLines(repertoire, 'najdorf adams').length > 0)
  const branch = parentOf(attack)
  const [adams] = searchLines(branch.lines, 'adams')
  assert.equal(linePreview(adams, branch), '6. h3 e5')
  const [poisoned] = searchLines(branch.lines, 'poisoned pawn variation')
  assert.equal(linePreview(poisoned, branch), '7. f4 Qb6')
  assert.equal(searchLines(branch.lines, 'french').length, 0)
  assert.ok(searchLines(branch.lines, 'poisoned pawn').length >= 2)
  const original = [...branch.lines]
  const sorted = practiceLines(branch, true)
  assert.deepEqual(branch.lines, original)
  assert.equal(sorted[0].variation, 'Najdorf Variation')
  assert.equal(sorted[1].variation, 'Najdorf Variation, Adams Attack')
})

test('mixed folders reload by id and resetting one line preserves sibling scores and first rewards', () => {
  const root = openings[0]
  const [originalLine, a, b] = familyBranch(root.familyId).lines
  const folder = { id: 'mixed', name: 'Mixed', openingIds: [b.id, root.id, a.id] }
  assert.deepEqual(orderedOpenings(JSON.parse(JSON.stringify(folder)), false), [b, root, a])
  assert.deepEqual(orderedOpenings(folder, true), [root, a, b])
  const original = { 'sicilian/w': { completions: 2, mastered: true, pedro: 5 } }
  const white = finish(prepareLine(a), 'w')
  const black = finish(prepareLine(a), 'b')
  const progress = record(record(record(original, white), black), finish(prepareLine(b), 'b'))
  const reset = resetOpeningProgress(progress, a)
  assert.equal(scoreFor(reset, a, 'w'), undefined)
  assert.equal(scoreFor(reset, a, 'b'), undefined)
  assert.equal(scoreFor(reset, originalLine, 'w'), original['sicilian/w'])
  assert.equal(scoreFor(reset, root, 'w'), undefined)
  assert.deepEqual(orderedOpenings({ ...folder, openingIds: ['sicilian'] }, false), [originalLine])
  const withBase = record(reset, finish(prepareLine(root), 'w'))
  assert.equal(scoreFor(withBase, root, 'w').pedro, 1)
  assert.equal(scoreFor(withBase, originalLine, 'w').pedro, 5)
  assert.ok(scoreFor(reset, b, 'b').mastered)
  assert.equal(balance(record(record(reset, white), black)), balance(progress))
})

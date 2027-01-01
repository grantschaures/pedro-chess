import test from 'node:test'
import assert from 'node:assert/strict'
import { originalLines as openings } from '../src/openings.ts'
import { advance, balance, isMastered, prepareLine, record, resetOpeningProgress, scoreFor, scoreKey, start } from '../src/trainer.ts'

const opening = openings[0]
const line = prepareLine(opening)
const white = scoreKey(opening, 'w')
const black = scoreKey(opening, 'b')

function finish(side, firstAction) {
  let round = start(line, side)
  for (const m of line.moves) {
    if (m.color === side && firstAction) {
      round = advance(round, firstAction)
      firstAction = undefined
    }
    round = advance(round, m.color === side ? { type: 'play', from: m.from, to: m.to } : { type: 'reply' })
  }
  return round
}

test('reset clears both colors and legacy mastery while preserving all pedro and other openings', () => {
  const other = scoreKey(openings[2], 'w')
  const progress = {
    [white]: { completions: 2, mastered: true, pedro: 5 },
    [black]: { completions: 4, perfect: 1, pedro: 5 },
    [other]: { completions: 3, mastered: true, pedro: 7 },
  }
  const reset = resetOpeningProgress(progress, opening)
  assert.equal(progress[white].completions, 2)
  assert.deepEqual(reset[other], progress[other])
  assert.equal(scoreFor(reset, opening, 'w'), undefined)
  assert.equal(scoreFor(reset, opening, 'b'), undefined)
  for (const key of [white, black]) {
    assert.equal(reset[key].completions, 0)
    assert.equal(isMastered(reset[key]), false)
  }
  assert.equal(balance(reset), 17)
  assert.deepEqual(resetOpeningProgress(reset, opening), reset)
  const reloaded = JSON.parse(JSON.stringify(reset))
  const replay = record(record(reloaded, finish('w')), finish('b'))
  assert.equal(balance(replay), 17)
  assert.equal(scoreFor(replay, opening, 'w').completions, 1)
  assert.equal(isMastered(replay[white]), true)
  assert.equal(isMastered(replay[black]), true)
})

test('repeated resets and assisted runs preserve claimed rewards and leave unpaid colors eligible', () => {
  let progress = record({}, finish('w'))
  progress = record(progress, finish('b', { type: 'hint' }))
  for (const action of [{ type: 'hint' }, { type: 'play', from: 'd2', to: 'd4' }]) {
    progress = resetOpeningProgress(progress, opening)
    assert.equal(progress[black]?.completions ?? 0, 0)
    progress = record(progress, finish('w', action))
    assert.equal(progress[white].completions, 1)
    assert.equal(isMastered(progress[white]), false)
    assert.equal(balance(progress), 5)
    progress = record(progress, finish('w'))
    assert.equal(isMastered(progress[white]), true)
    assert.equal(balance(progress), 5)
  }
  progress = record(progress, finish('b'))
  assert.equal(balance(progress), 10)
  assert.equal(balance(record(resetOpeningProgress(progress, opening), finish('b'))), 10)
})

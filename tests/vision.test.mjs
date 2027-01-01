import test from 'node:test'
import assert from 'node:assert/strict'
import { SQUARES } from 'chess.js'
import { attempt, bestKey, durations, modes, nextTarget, recordBest, secondsLeft } from '../src/visionDrills.ts'

const ranks = [...'12345678']
const files = [...'abcdefgh']
for (const [mode, values] of Object.entries({ rank: ranks, file: files, mixed: [...ranks, ...files], square: SQUARES })) {
  test(mode + ' prompts can reach every target except the previous one', t => {
    let fraction = 0
    t.mock.method(Math, 'random', () => fraction)
    for (const previous of [undefined, ...values]) {
      const expected = values.filter(value => value !== previous)
      expected.forEach((value, index) => {
        fraction = (index + 0.5) / expected.length
        assert.equal(nextTarget(mode, previous), value)
      })
    }
  })
}

test('every rank and file accepts its eight squares and each coordinate accepts only itself', () => {
  for (const target of [...ranks, ...files, ...SQUARES]) {
    const matches = SQUARES.filter(sq => attempt(target, sq).correct)
    assert.deepEqual(matches, SQUARES.filter(sq => sq.includes(target)))
  }
  assert.deepEqual(attempt('5', 'h3'), { target: '5', guess: '3', correct: false })
  assert.deepEqual(attempt('a', 'h3'), { target: 'a', guess: 'h', correct: false })
  assert.deepEqual(attempt('h3', 'h3'), { target: 'h3', guess: 'h3', correct: true })
})

test('the timer rounds up until expiry and never goes negative', () => {
  for (const seconds of durations) {
    const end = 500 + seconds * 1000
    assert.equal(secondsLeft(end, 500), seconds)
    assert.equal(secondsLeft(end, end - 0.1), 1)
    assert.equal(secondsLeft(end, end), 0)
    assert.equal(secondsLeft(end, end + 2500), 0)
  }
})

test('all 24 records are independent and ties preserve the first timestamp', () => {
  const keys = new Set()
  for (const mode of Object.keys(modes)) for (const color of ['w', 'b']) for (const seconds of durations) {
    keys.add(bestKey({ mode, color, seconds }))
  }
  assert.equal(keys.size, 24)
  const best = recordBest(undefined, 6, 0, 100)
  assert.deepEqual(best, { score: 6, date: 100 })
  assert.equal(recordBest(best, 4, 0, 200), best)
  assert.equal(recordBest(best, 6, 0, 300), best)
  assert.deepEqual(recordBest(best, 8, 0, 400), { score: 8, date: 400 })
})

test('a best permits at most one miss per two correct answers', () => {
  const best = { score: 2, date: 100 }
  assert.deepEqual(recordBest(best, 4, 2, 200), { score: 4, date: 200 })
  assert.equal(recordBest(best, 4, 3, 200), best)
  assert.equal(recordBest(undefined, 5, 3, 200), undefined)
  assert.deepEqual(recordBest(undefined, 5, 2, 200), { score: 5, date: 200 })
  assert.equal(recordBest(undefined, 0, 0, 200), undefined)
  assert.equal(recordBest(undefined, 0, 1, 200), undefined)
})

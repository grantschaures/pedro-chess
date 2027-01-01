import test from 'node:test'
import assert from 'node:assert/strict'
import { enginePosition } from '../src/continuation.ts'
import { evaluationCommand, finalEvaluation, parseEvaluation } from '../src/evaluation.ts'
import { originalLines as openings } from '../src/openings.ts'
import { prepareLine } from '../src/trainer.ts'

const info = score => 'info depth 16 seldepth 24 multipv 1 score ' + score + ' nodes 72794 time 117 pv e7e5'

test('evaluation targets each selectable depth without the former 350 ms cutoff', () => {
  for (let depth = 4; depth <= 20; depth++) assert.equal(evaluationCommand(depth), 'go depth ' + depth)
  assert.equal(evaluationCommand(undefined), 'go depth 16')
  assert.equal(evaluationCommand(99), 'go depth 20')
})

test('analysis uses only the visible move history, including the initial position', () => {
  const { moves } = prepareLine(openings[0])
  assert.equal(enginePosition([]), 'position startpos')
  assert.equal(enginePosition(moves.slice(0, 1)), 'position startpos moves e2e4')
  assert.equal(enginePosition(moves.slice(0, 3)), 'position startpos moves e2e4 c7c5 g1f3')
})

test('centipawn scores are oriented to White and displayed in pawns', () => {
  const white = parseEvaluation(info('cp 105'), 'w')
  assert.deepEqual(parseEvaluation(info('cp -105'), 'b'), white)
  assert.equal(white.label, '1.1')
  assert.ok(white.whitePercent > 50)
  const black = parseEvaluation(info('cp 105'), 'b')
  assert.equal(black.description, 'Black +1.1')
  assert.equal(white.whitePercent + black.whitePercent, 100)
  assert.equal(parseEvaluation(info('cp 0'), 'w').whitePercent, 50)
  assert.ok(parseEvaluation(info('cp 1000'), 'w').whitePercent < 100)
})

test('forced mates, checkmate and draws use the correct score and end of the bar', () => {
  const mate = parseEvaluation(info('mate 3'), 'b')
  assert.equal(mate.label, 'M3')
  assert.equal(mate.whitePercent, 0)
  assert.deepEqual(parseEvaluation(info('mate -3'), 'w'), mate)
  assert.equal(parseEvaluation(info('mate -2'), 'b').whitePercent, 100)
  assert.deepEqual(parseEvaluation(info('mate 0'), 'w'), finalEvaluation('b'))
  assert.deepEqual(parseEvaluation(info('mate 0'), 'b'), finalEvaluation('w'))
  assert.equal(finalEvaluation('draw').whitePercent, 50)
})

test('provisional bounds, alternate lines and engine diagnostics do not replace valid scores', () => {
  for (const data of [info('cp 20 lowerbound'), info('cp -25 upperbound'), 'info depth 1 nodes 3',
    'info string score cp 40', 'info depth 14 multipv 2 score cp -6', 'bestmove e7e5']) {
    assert.equal(parseEvaluation(data, 'w'), undefined)
  }
})

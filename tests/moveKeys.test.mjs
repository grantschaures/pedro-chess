import test from 'node:test'
import assert from 'node:assert/strict'
import { bindMoveNavigation } from '../src/moveKeys.ts'

function setup(t) {
  t.mock.timers.enable({ apis: ['setInterval'] })
  const target = Object.assign(new EventTarget(), { setInterval, clearInterval })
  const moves = []
  const { press, close } = bindMoveNavigation(target, direction => {
    moves.push(direction)
    return moves.length < 4
  })
  const send = (type, key, extra) => target.dispatchEvent(Object.assign(new Event(type), { key, ...extra }))
  return { moves, send, press, close, tick: ms => t.mock.timers.tick(ms) }
}

for (const [key, direction] of [['ArrowLeft', -1], ['ArrowRight', 1]]) {
  test(key + ' steps immediately, repeats every 150 ms and stops at the boundary', t => {
    const { moves, send, tick } = setup(t)
    send('keydown', key)
    tick(149)
    send('keydown', key, { repeat: true })
    assert.deepEqual(moves, [direction])
    tick(1)
    assert.deepEqual(moves, [direction, direction])
    tick(500)
    tick(1000)
    assert.deepEqual(moves, Array(4).fill(direction))
  })

  test(key + ' panel button shares the 150 ms interval and stops on release', t => {
    const { moves, send, press, tick } = setup(t)
    press(direction, 7)
    tick(149)
    assert.deepEqual(moves, [direction])
    tick(1)
    send('pointerup', null, { pointerId: 7 })
    tick(500)
    assert.deepEqual(moves, [direction, direction])
  })
}

test('cancelling a press or losing pointer capture stops button navigation', t => {
  const { moves, send, press, tick } = setup(t)
  for (const type of ['pointercancel', 'lostpointercapture']) {
    press(-1, 2)
    send(type, null, { pointerId: 2 })
    tick(500)
  }
  assert.deepEqual(moves, [-1, -1])
})

test('release, loss of focus and cleanup cancel held navigation', t => {
  const { moves, send, tick, close } = setup(t)
  send('keydown', 'ArrowLeft')
  send('keyup', 'ArrowLeft')
  tick(500)
  send('keydown', 'ArrowRight')
  send('blur')
  tick(500)
  send('keydown', 'ArrowLeft')
  close()
  tick(500)
  assert.deepEqual(moves, [-1, 1, -1])
})

test('changing direction replaces the timer and ignores the previous key release', t => {
  const { moves, send, tick } = setup(t)
  send('keydown', 'ArrowUp')
  send('keydown', 'ArrowRight', { ctrlKey: true })
  send('keydown', 'ArrowLeft')
  tick(50)
  send('keydown', 'ArrowRight')
  send('keyup', 'ArrowLeft')
  tick(150)
  assert.deepEqual(moves, [-1, 1, 1])
})

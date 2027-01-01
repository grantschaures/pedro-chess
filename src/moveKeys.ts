export function bindMoveNavigation(target: Window, step: (direction: -1 | 1) => boolean) {
  let held: string | number | undefined
  let timer: number | undefined

  function stop() {
    target.clearInterval(timer)
    timer = undefined
    held = undefined
  }

  function press(direction: -1 | 1, source: string | number) {
    if (held === source) return
    stop()
    if (!step(direction)) return
    held = source
    timer = target.setInterval(() => {
      if (!step(direction)) stop()
    }, 150)
  }

  function down(event: KeyboardEvent) {
    if (event.key === 'Escape') stop()
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    if (event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return
    event.preventDefault()
    // Ignore system key repeat. Its delay and rate vary by device.
    if (!event.repeat) press(event.key === 'ArrowLeft' ? -1 : 1, event.key)
  }

  function up(event: KeyboardEvent) {
    if (event.key === held) stop()
  }

  function release(event: PointerEvent) {
    if (event.pointerId === held) stop()
  }

  target.addEventListener('keydown', down)
  target.addEventListener('keyup', up)
  target.addEventListener('pointerup', release)
  target.addEventListener('pointercancel', release)
  target.addEventListener('lostpointercapture', release)
  target.addEventListener('blur', stop)
  function close() {
    stop()
    target.removeEventListener('keydown', down)
    target.removeEventListener('keyup', up)
    target.removeEventListener('pointerup', release)
    target.removeEventListener('pointercancel', release)
    target.removeEventListener('lostpointercapture', release)
    target.removeEventListener('blur', stop)
  }
  return { press, close }
}

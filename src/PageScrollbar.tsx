import { useLayoutEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react'

export default function PageScrollbar() {
  const track = useRef<HTMLDivElement>(null)
  const thumb = useRef<HTMLDivElement>(null)
  const grabOffset = useRef(0)

  useLayoutEffect(() => {
    const rail = track.current!
    const handle = thumb.current!
    const page = document.documentElement
    let idle: number
    let range = 0
    let travel = 0

    function update() {
      if (!range) return
      const progress = Math.min(1, Math.max(0, window.scrollY / range))
      handle.style.transform = 'translateY(' + progress * travel + 'px)'
      rail.setAttribute('aria-valuenow', String(Math.round(progress * 100)))
      rail.classList.add('scrolling')
      window.clearTimeout(idle)
      idle = window.setTimeout(() => rail.classList.remove('scrolling'), 900)
    }

    function measure() {
      range = Math.max(0, page.scrollHeight - page.clientHeight)
      rail.hidden = range === 0
      const height = rail.clientHeight
      if (!height) return
      const size = Math.min(height, Math.max(36, height * page.clientHeight / page.scrollHeight))
      travel = height - size
      handle.style.height = size + 'px'
      update()
    }

    // Filtering, loading a tab, and opening a dialog can all change the available range.
    const observer = new ResizeObserver(measure)
    observer.observe(document.body)
    observer.observe(rail)
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', update, { passive: true })
    measure()
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', update)
      window.clearTimeout(idle)
    }
  }, [])

  function drag(event: PointerEvent<HTMLDivElement>) {
    const rail = event.currentTarget
    if (!rail.classList.contains('dragging') || !rail.hasPointerCapture(event.pointerId)) return
    const travel = rail.clientHeight - thumb.current!.getBoundingClientRect().height
    if (travel <= 0) return
    const offset = event.clientY - rail.getBoundingClientRect().top - grabOffset.current
    const page = document.documentElement
    window.scrollTo(0, (page.scrollHeight - page.clientHeight) * offset / travel)
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return
    const onThumb = event.target === thumb.current
    if (!onThumb && event.pointerType === 'touch') return
    const rect = thumb.current!.getBoundingClientRect()
    grabOffset.current = onThumb ? event.clientY - rect.top : rect.height / 2
    event.currentTarget.setPointerCapture(event.pointerId)
    event.currentTarget.classList.add('dragging')
    if (!onThumb) drag(event)
  }

  function keyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = window.innerHeight * .9
    const positions: Record<string, number> = {
      ArrowUp: scrollY - 40, ArrowDown: scrollY + 40,
      PageUp: scrollY - step, PageDown: scrollY + step,
      Home: 0, End: document.documentElement.scrollHeight,
    }
    if (!Object.hasOwn(positions, event.key)) return
    event.preventDefault()
    window.scrollTo(0, positions[event.key])
  }

  return <div ref={track} className="page-scrollbar" role="scrollbar" tabIndex={0}
    aria-label="Page scroll" aria-controls="root" aria-orientation="vertical" aria-valuenow={0}
    onPointerDown={startDrag} onPointerMove={drag}
    onLostPointerCapture={e => e.currentTarget.classList.remove('dragging')} onKeyDown={keyDown}>
    <div ref={thumb} className="page-thumb"/>
  </div>
}

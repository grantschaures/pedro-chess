import { useEffect, useRef } from 'react'
import type { Color } from 'chess.js'
import type { Opening } from './openings'
import { Pedro } from './Pedro'
import './mastery.css'

const colors = ['#ffd24c', '#fff0b0', '#9ee45d', '#ff8063', '#62def1', '#c4a2ff']

function rainConfetti(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  if (!ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  // Use a square coordinate system so a resize doesn't interrupt the stream.
  const size = canvas.width
  const flakes = Array.from({ length: 175 }, (_, i) => ({
    color: colors[i % colors.length],
    x: Math.random() * size,
    start: Math.random() * 2.45 - .15,
    speed: 360 + Math.random() * 370,
    phase: Math.random() * Math.PI * 2,
    spin: (Math.random() - .5) * 11,
    width: 6 + Math.random() * 8,
    length: 10 + Math.random() * 18,
  }))
  const start = performance.now()
  let frame: number
  const draw = (now: number) => {
    const time = (now - start) / 1000
    ctx.clearRect(0, 0, size, size)
    if (time >= 3) return
    const opacity = Math.min(1, (3 - time) / .4)
    for (const f of flakes) {
      const age = time - f.start
      if (age < 0) continue
      const y = age * (f.speed + 65 * age) - 24
      if (y > size + 24) continue
      const x = f.x + 48 * Math.sin(f.phase + age * 3)
      const tilt = Math.cos(f.phase + age * 7)
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(f.phase + age * f.spin)
      ctx.globalAlpha = opacity * (tilt < 0 ? .6 : .95)
      ctx.fillStyle = f.color
      const width = f.width * Math.max(.1, Math.abs(tilt))
      ctx.fillRect(-width / 2, -f.length / 2, width, f.length)
      ctx.restore()
    }
    frame = requestAnimationFrame(draw)
  }
  frame = requestAnimationFrame(draw)
  return () => cancelAnimationFrame(frame)
}

type Props = { opening: Opening; side: Color; earned: number; dismiss: () => void }

export default function MasteryCelebration({ opening, side, earned, dismiss }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const stop = rainConfetti(canvas.current!)
    const timer = window.setTimeout(dismiss, 5000)
    return () => {
      stop?.()
      window.clearTimeout(timer)
    }
  }, [dismiss])

  return <div className="mastery" role="status" aria-atomic="true">
    <canvas ref={canvas} width="1000" height="1000" aria-hidden="true"/>
    <p className="mastery-title">
      Congrats, you've mastered the <strong>{opening.name}</strong>
      <span className="mastery-line">{opening.variation} <span>(as {side === 'w' ? 'white' : 'black'})</span></span>
    </p>
    <div className="mastery-star" aria-hidden="true">
      <img src="/mastery-star.svg" alt=""/>
      <i/><i/><i/><i/>
    </div>
    <div className="mastery-payout"><Pedro/>{earned > 0 ? '+' : ''}{earned} pedro</div>
  </div>
}

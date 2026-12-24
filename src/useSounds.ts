import { useEffect, useRef } from 'react'
import { soundForPly, type Round } from './trainer'
import move from './sounds/move.wav?inline'
import capture from './sounds/capture.wav?inline'
import complete from './sounds/complete.wav?inline'

function createPlayer() {
  const context = new AudioContext({ latencyHint: 'interactive' })
  async function decode(url: string) {
    try {
      const response = await fetch(url)
      return await context.decodeAudioData(await response.arrayBuffer())
    } catch {
      return null
    }
  }
  return { context, clips: { move: decode(move), capture: decode(capture), complete: decode(complete) } }
}

export function useSounds({ line, ply }: Round, enabled: boolean) {
  const player = useRef<ReturnType<typeof createPlayer> | null>(null)

  useEffect(() => {
    if (!enabled || !window.AudioContext) return
    // Unlock playback on a user gesture, including when the computer moves first.
    function activate() {
      try {
        const { context } = player.current ??= createPlayer()
        if (context.state === 'suspended') void context.resume().catch(() => {})
      } catch { /* Audio may be unavailable. Keep practice playable. */ }
    }
    const gestures = ['pointerdown', 'pointerup', 'keydown', 'click']
    for (const event of gestures) window.addEventListener(event, activate, true)
    return () => {
      for (const event of gestures) window.removeEventListener(event, activate, true)
      void player.current?.context.close()
      player.current = null
    }
  }, [enabled])

  // Only a new move on the live board triggers playback. Reviewing a position,
  // requesting a hint or unmuting must never replay the previous sound.
  useEffect(() => {
    const audio = player.current
    const cue = soundForPly(line, ply)
    if (!audio || !cue) return
    const source = audio.context.createBufferSource()
    let cancelled = false
    audio.clips[cue].then(buffer => {
      if (cancelled || !buffer || audio.context.state === 'closed') return
      source.buffer = buffer
      source.connect(audio.context.destination)
      source.start()
    })
    return () => {
      cancelled = true
      source.disconnect()
    }
  }, [line, ply])
}

import { useEffect, useRef } from 'react'
import { soundForPly, type Round } from './trainer'
import move from './sounds/move.wav?inline'
import capture from './sounds/capture.wav?inline'
import complete from './sounds/complete.wav?inline'

const openingSounds = { move, capture, complete }

function createPlayer() {
  const context = new AudioContext({ latencyHint: 'interactive' })
  const clips = new Map<string, Promise<AudioBuffer | null>>()
  async function decode(url: string) {
    try {
      const response = await fetch(url)
      return await context.decodeAudioData(await response.arrayBuffer())
    } catch {
      return null
    }
  }
  for (const url of Object.values(openingSounds)) clips.set(url, decode(url))

  function play(url: string) {
    // Vision clips arrive with the lazy-loaded drill. Decode each only once.
    const clip = clips.get(url) ?? decode(url)
    clips.set(url, clip)
    let cancelled = false
    let source: AudioBufferSourceNode | undefined
    clip.then(buffer => {
      if (cancelled || !buffer || context.state === 'closed') return
      source = context.createBufferSource()
      source.buffer = buffer
      source.connect(context.destination)
      source.start()
    })
    return () => {
      cancelled = true
      source?.disconnect()
    }
  }
  return { context, play }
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

  // A take-back may land on the opening's final move. Don't replay its reward sound.
  const previousPly = useRef(ply)
  useEffect(() => {
    const previous = previousPly.current
    previousPly.current = ply
    if (ply <= previous) return
    const cue = soundForPly(line, ply)
    if (cue) return player.current?.play(openingSounds[cue])
  }, [line, ply])

  return (url: string) => {
    if (enabled) player.current?.play(url)
  }
}

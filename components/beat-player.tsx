"use client"

import { useEffect, useRef, useState } from "react"
import { KITS } from "@/lib/kits"
import { claimPlayback, onPlayback } from "@/lib/playback"
import type { KitName } from "@/lib/types"

const LIMIT = 30

function midi(note: number): number {
  return 440 * 2 ** ((note - 69) / 12)
}

function noise(ctx: AudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1
  return buffer
}

function envGain(ctx: AudioContext, when: number, peak: number, hold: number): GainNode {
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, when)
  gain.gain.exponentialRampToValueAtTime(peak, when + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, when + hold)
  return gain
}

export function BeatPlayer({ kit, label, playerId }: { kit: KitName; label: string; playerId: string }) {
  const [on, setOn] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const stopRef = useRef<(() => void) | null>(null)

  function stop() {
    stopRef.current?.()
    stopRef.current = null
    setOn(false)
  }

  useEffect(() => {
    const release = onPlayback((owner) => {
      if (owner !== playerId) {
        stopRef.current?.()
        stopRef.current = null
        setOn(false)
      }
    })
    return () => {
      release()
      stopRef.current?.()
    }
  }, [playerId])

  function play() {
    claimPlayback(playerId)
    stop()
    const ctx = new AudioContext()
    const pattern = KITS[kit]
    const master = ctx.createGain()
    master.gain.value = 0.22
    const filter = ctx.createBiquadFilter()
    filter.type = "lowpass"
    filter.frequency.value = 4200
    master.connect(filter)
    filter.connect(ctx.destination)
    const hat = noise(ctx)
    const started = ctx.currentTime
    const until = started + LIMIT
    const stepDur = 60 / pattern.bpm / 4
    let next = started + 0.05
    let step = 0

    const timer = window.setInterval(() => {
      const now = ctx.currentTime
      setElapsed(Math.min(LIMIT, now - started))
      if (now >= until) {
        window.clearInterval(timer)
        ctx.close()
        setOn(false)
        setElapsed(LIMIT)
        return
      }
      while (next < now + 0.25 && next < until) {
        const index = step % 16
        if (pattern.kick[index]) {
          const osc = ctx.createOscillator()
          const gain = envGain(ctx, next, 0.9, 0.16)
          osc.type = "sine"
          osc.frequency.setValueAtTime(150, next)
          osc.frequency.exponentialRampToValueAtTime(48, next + 0.08)
          osc.connect(gain)
          gain.connect(master)
          osc.start(next)
          osc.stop(next + 0.18)
        }
        if (pattern.snare[index]) {
          const src = ctx.createBufferSource()
          src.buffer = hat
          const gain = envGain(ctx, next, 0.35, 0.12)
          const band = ctx.createBiquadFilter()
          band.type = "highpass"
          band.frequency.value = 1800
          src.connect(band)
          band.connect(gain)
          gain.connect(master)
          src.start(next)
          src.stop(next + 0.14)
        }
        if (pattern.hat[index]) {
          const src = ctx.createBufferSource()
          src.buffer = hat
          const gain = envGain(ctx, next, 0.12, 0.04)
          const band = ctx.createBiquadFilter()
          band.type = "highpass"
          band.frequency.value = 7000
          src.connect(band)
          band.connect(gain)
          gain.connect(master)
          src.start(next)
          src.stop(next + 0.05)
        }
        const bassNote = pattern.bass[index]
        if (bassNote) {
          const osc = ctx.createOscillator()
          const gain = envGain(ctx, next, 0.28, 0.22)
          osc.type = "triangle"
          osc.frequency.setValueAtTime(midi(bassNote), next)
          osc.connect(gain)
          gain.connect(master)
          osc.start(next)
          osc.stop(next + 0.24)
        }
        const leadNote = pattern.lead[index]
        if (leadNote) {
          const osc = ctx.createOscillator()
          const gain = envGain(ctx, next, 0.12, 0.18)
          osc.type = "sine"
          osc.frequency.setValueAtTime(midi(leadNote), next)
          osc.connect(gain)
          gain.connect(master)
          osc.start(next)
          osc.stop(next + 0.2)
        }
        next += stepDur
        step += 1
      }
    }, 40)

    stopRef.current = () => {
      window.clearInterval(timer)
      void ctx.close()
    }
    setElapsed(0)
    setOn(true)
    void ctx.resume()
  }

  const shown = Math.min(LIMIT, Math.floor(elapsed))

  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm">{label}</p>
        <button
          type="button"
          className="h-11 rounded-lg bg-white/15 px-4 text-sm font-medium"
          onClick={() => (on ? stop() : play())}
        >
          {on ? "Pausa" : "Play"} · {shown}s / 30s
        </button>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/20" aria-hidden="true">
        <div className="h-full bg-white" style={{ width: `${(shown / LIMIT) * 100}%` }} />
      </div>
      <p className="text-xs text-white/75">Boceto rítmico de 30 segundos, hecho en el navegador.</p>
    </div>
  )
}

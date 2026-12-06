import { useEffect, useRef, useState } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 2 · follow-the-whisper
 * За стеной шепчут слева и справа. Послушайте (звук идёт из нужной стороны, она ещё и светится)
 * и повторите, касаясь стен. Ответ серверу: 'L,R,L'.
 */

type Side = 'L' | 'R'
const SEQUENCE: Side[] = ['L', 'R', 'L']

const text = {
  ru: {
    hint: 'За стеной кто-то шепчет. Слушайте, откуда идёт голос, и повторите. Если звук выключен, следите за светом.',
    listening: 'Слушайте…',
    again: 'Прислушаться снова',
    left: 'Левая стена',
    right: 'Правая стена',
    repeat: 'Повторяйте'
  },
  en: {
    hint: 'Someone is whispering behind the wall. Listen to where the voice comes from, then repeat it. If sound is off, watch the light.',
    listening: 'Listen…',
    again: 'Listen again',
    left: 'Left wall',
    right: 'Right wall',
    repeat: 'Repeat it'
  }
}

export default function WhisperWall({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [listening, setListening] = useState(false)
  const [lit, setLit] = useState<{ side: Side; kind: 'voice' | 'touch'; n: number } | null>(null)
  const [input, setInput] = useState<Side[]>([])
  const timers = useRef<number[]>([])
  const counter = useRef(0)
  const done = result === 'success'

  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms)
    timers.current.push(id)
  }

  const flash = (side: Side, kind: 'voice' | 'touch') => {
    counter.current += 1
    setLit({ side, kind, n: counter.current })
    later(() => setLit(null), 650)
  }

  const playback = () => {
    timers.current.forEach(id => window.clearTimeout(id))
    timers.current = []
    setInput([])
    onResetResult()
    setListening(true)
    SEQUENCE.forEach((side, index) => {
      later(() => {
        flash(side, 'voice')
        audio.whisper(side)
      }, 600 + index * 1000)
    })
    later(() => setListening(false), 600 + SEQUENCE.length * 1000)
  }

  useEffect(() => {
    playback()
    return () => {
      timers.current.forEach(id => window.clearTimeout(id))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const tap = (side: Side) => {
    if (listening || busy || done) return
    onResetResult()
    audio.knock('wood')
    flash(side, 'touch')
    const next = input.length >= SEQUENCE.length ? [side] : [...input, side]
    setInput(next)
    if (next.length === SEQUENCE.length) {
      later(() => onSubmit(next.join(',')), 450)
    }
  }

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className="mg-scene mg-whisper">
        {(['L', 'R'] as Side[]).map(side => (
          <button
            key={side}
            className={`mg-wallhalf ${side === 'L' ? 'left' : 'right'} ${lit?.side === side ? `lit ${lit.kind}` : ''}`}
            onClick={() => tap(side)}
            disabled={done}
            aria-label={side === 'L' ? t.left : t.right}
          >
            {lit?.side === side && <i key={lit.n} className="mg-ripple" />}
            <span>{side === 'L' ? t.left : t.right}</span>
          </button>
        ))}
      </div>

      <div className="mg-whisper-bar">
        <div className="mg-pips" aria-hidden="true">
          {SEQUENCE.map((_, i) => (
            <i key={i} className={i < input.length ? 'on' : ''} />
          ))}
        </div>
        <span className="mg-status">{listening ? t.listening : done ? '' : t.repeat}</span>
        <button className="mg-chip" onClick={playback} disabled={busy || done}>
          {t.again}
        </button>
      </div>

      <MiniFooter
        lang={lang}
        busy={busy}
        result={result}
        message={message}
        canSubmit={false}
        submitLabel=""
        hideSubmit
        onSubmit={() => undefined}
        onClose={onClose}
      />
    </div>
  )
}

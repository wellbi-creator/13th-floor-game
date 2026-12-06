import { useEffect, useRef, useState } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 4 · follow-stair-echo
 * Шаги доносятся сверху, слева и справа. Запомните порядок и повторите.
 * Ответ серверу: 'UP,LEFT,RIGHT'.
 */

type Dir = 'UP' | 'LEFT' | 'RIGHT'
const SEQUENCE: Dir[] = ['UP', 'LEFT', 'RIGHT']

const text = {
  ru: {
    hint: 'Из темноты доносятся шаги. Запомните, откуда они идут, и повторите в том же порядке. Если звук выключен, следите за светом.',
    listening: 'Слушайте…',
    repeat: 'Повторяйте',
    again: 'Прислушаться снова',
    up: 'Сверху',
    left: 'Слева',
    right: 'Справа'
  },
  en: {
    hint: 'Footsteps come from the dark. Remember where they come from and repeat the order. If sound is off, watch the light.',
    listening: 'Listen…',
    repeat: 'Repeat it',
    again: 'Listen again',
    up: 'Above',
    left: 'Left',
    right: 'Right'
  }
}

export default function StairEcho({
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
  const [lit, setLit] = useState<{ dir: Dir; kind: 'voice' | 'touch'; n: number } | null>(null)
  const [input, setInput] = useState<Dir[]>([])
  const timers = useRef<number[]>([])
  const counter = useRef(0)
  const done = result === 'success'

  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms)
    timers.current.push(id)
  }

  const flash = (dir: Dir, kind: 'voice' | 'touch') => {
    counter.current += 1
    setLit({ dir, kind, n: counter.current })
    later(() => setLit(null), 700)
  }

  const playback = () => {
    timers.current.forEach(id => window.clearTimeout(id))
    timers.current = []
    setInput([])
    onResetResult()
    setListening(true)
    SEQUENCE.forEach((dir, index) => {
      later(() => {
        flash(dir, 'voice')
        audio.step(dir)
      }, 700 + index * 1300)
    })
    later(() => setListening(false), 700 + SEQUENCE.length * 1300)
  }

  useEffect(() => {
    playback()
    return () => {
      timers.current.forEach(id => window.clearTimeout(id))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const tap = (dir: Dir) => {
    if (listening || busy || done) return
    onResetResult()
    audio.knock('wood')
    flash(dir, 'touch')
    const next = input.length >= SEQUENCE.length ? [dir] : [...input, dir]
    setInput(next)
    if (next.length === SEQUENCE.length) {
      later(() => onSubmit(next.join(',')), 450)
    }
  }

  const zone = (dir: Dir, label: string) => (
    <button
      className={`mg-zone ${dir.toLowerCase()} ${lit?.dir === dir ? `lit ${lit.kind}` : ''}`}
      onClick={() => tap(dir)}
      disabled={done}
      aria-label={label}
    >
      {lit?.dir === dir && <i key={lit.n} className="mg-ripple" />}
      <span>{label}</span>
    </button>
  )

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className="mg-scene mg-stairwell">
        {zone('UP', t.up)}
        {zone('LEFT', t.left)}
        {zone('RIGHT', t.right)}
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

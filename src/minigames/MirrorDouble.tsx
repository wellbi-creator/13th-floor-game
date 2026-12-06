import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 6 · identify-the-double
 * Вы двигаете свою фигуру, а три отражения повторяют её. Одно запаздывает и живёт своей жизнью.
 * Ответ серверу: 'DOUBLE', 'NORMAL' или 'SHADOW'.
 */

type Id = 'DOUBLE' | 'NORMAL' | 'SHADOW'
const PANELS: Array<{ id: Id; ru: string; en: string }> = [
  { id: 'DOUBLE', ru: 'Зеркало слева', en: 'Left mirror' },
  { id: 'NORMAL', ru: 'Зеркало справа', en: 'Right mirror' },
  { id: 'SHADOW', ru: 'Тень у стены', en: 'Shadow on the wall' }
]

const LAG_MS = 650

const text = {
  ru: {
    hint: 'Перетащите свою фигуру влево и вправо. Два отражения повторяют вас. Одно перестало. Выберите его.',
    you: 'Вы',
    submit: 'Это оно'
  },
  en: {
    hint: 'Drag your figure left and right. Two reflections copy you. One has stopped. Pick it.',
    you: 'You',
    submit: 'This one'
  }
}

function Figure({ x, dark }: { x: number; dark?: boolean }) {
  return (
    <svg className={`mg-fig ${dark ? 'dark' : ''}`} viewBox="0 0 24 44" style={{ left: `${x}%` }} aria-hidden="true">
      <circle cx="12" cy="8" r="6" />
      <path d="M2 44c0-14 4-22 10-22s10 8 10 22z" />
    </svg>
  )
}

export default function MirrorDouble({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [x, setX] = useState(50)
  const [picked, setPicked] = useState<Id | null>(null)
  const [, setTick] = useState(0)
  const history = useRef<Array<{ t: number; x: number }>>([{ t: Date.now(), x: 50 }])
  const dragging = useRef(false)
  const done = result === 'success'

  useEffect(() => {
    const id = window.setInterval(() => setTick(n => n + 1), 50)
    return () => window.clearInterval(id)
  }, [])

  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return
    const rect = event.currentTarget.getBoundingClientRect()
    const next = Math.max(8, Math.min(92, ((event.clientX - rect.left) / rect.width) * 100))
    setX(next)
    const now = Date.now()
    history.current.push({ t: now, x: next })
    history.current = history.current.filter(item => now - item.t < 2000)
  }

  const now = Date.now()
  const delayed =
    [...history.current].reverse().find(item => now - item.t >= LAG_MS)?.x ?? history.current[0].x
  const wobble = 5 * Math.sin(now / 420)
  const doubleX = Math.max(8, Math.min(92, 100 - delayed + wobble))
  const normalX = 100 - x
  const shadowX = x

  const positions: Record<Id, number> = { DOUBLE: doubleX, NORMAL: normalX, SHADOW: shadowX }

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div
        className="mg-stage"
        onPointerDown={event => {
          dragging.current = true
          event.currentTarget.setPointerCapture?.(event.pointerId)
          move(event)
        }}
        onPointerMove={move}
        onPointerUp={() => {
          dragging.current = false
        }}
        onPointerCancel={() => {
          dragging.current = false
        }}
      >
        <Figure x={x} />
        <span className="mg-stage-label">{t.you}</span>
      </div>

      <div className="mg-mirrors">
        {PANELS.map(panel => (
          <button
            key={panel.id}
            className={`mg-mirror ${panel.id === 'SHADOW' ? 'wall' : ''} ${picked === panel.id ? 'sel' : ''}`}
            onClick={() => {
              if (done) return
              audio.play('tap')
              setPicked(panel.id)
              onResetResult()
            }}
            disabled={done}
            aria-label={lang === 'ru' ? panel.ru : panel.en}
          >
            <Figure x={positions[panel.id]} dark={panel.id === 'SHADOW'} />
            <span>{lang === 'ru' ? panel.ru : panel.en}</span>
          </button>
        ))}
      </div>

      <MiniFooter
        lang={lang}
        busy={busy}
        result={result}
        message={message}
        canSubmit={picked !== null}
        submitLabel={t.submit}
        onSubmit={() => picked && onSubmit(picked)}
        onClose={onClose}
      />
    </div>
  )
}

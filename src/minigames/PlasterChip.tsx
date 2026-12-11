import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 9 · decode-hidden-message
 * Под штукатуркой проступают надписи. Скалывайте её пальцем, затем соберите код из двух нужных:
 * сначала этаж, затем дверь. Ответ серверу: четыре цифры ('0913').
 */

const COLS = 10
const ROWS = 7

type Mark = { id: string; value: string; x: number; y: number; w: number; ru: string; en: string }

const MARKS: Mark[] = [
  { id: 'floor', value: '09', x: 6, y: 12, w: 38, ru: 'ЭТАЖ 9', en: 'FLOOR 9' },
  { id: 'door', value: '13', x: 50, y: 40, w: 42, ru: 'ДВЕРЬ № 13', en: 'DOOR No. 13' },
  { id: 'year', value: '1927', x: 8, y: 68, w: 30, ru: '1927', en: '1927' },
  { id: 'time', value: '2317', x: 58, y: 76, w: 30, ru: '23:17', en: '23:17' }
]

const text = {
  ru: {
    hint: 'Под штукатуркой проступают надписи. Проведите по стене, чтобы сколоть её. Затем коснитесь нужных надписей: сначала этаж, затем дверь из старой схемы.',
    code: 'Код',
    clear: 'Сбросить',
    submit: 'Ввести код'
  },
  en: {
    hint: 'Writing shows through the plaster. Drag across the wall to chip it away. Then tap the right inscriptions: first the floor, then the door from the old plan.',
    code: 'Code',
    clear: 'Reset',
    submit: 'Enter the code'
  }
}

const tilesUnder = (mark: Mark) => {
  const x1 = Math.floor((mark.x / 100) * COLS)
  const x2 = Math.floor(((mark.x + mark.w) / 100) * COLS)
  const y1 = Math.floor((mark.y / 100) * ROWS)
  const y2 = Math.floor(((mark.y + 14) / 100) * ROWS)
  const list: number[] = []
  for (let r = y1; r <= Math.min(ROWS - 1, y2); r++) {
    for (let c = x1; c <= Math.min(COLS - 1, x2); c++) list.push(r * COLS + c)
  }
  return list
}

export default function PlasterChip({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [broken, setBroken] = useState<boolean[]>(() => Array.from({ length: COLS * ROWS }, () => false))
  const [parts, setParts] = useState<string[]>([])
  const pace = useRef(0)
  const done = result === 'success'

  const chip = (event: PointerEvent<HTMLDivElement>) => {
    if (event.buttons === 0 || done) return
    const rect = event.currentTarget.getBoundingClientRect()
    const col = Math.floor(((event.clientX - rect.left) / rect.width) * COLS)
    const row = Math.floor(((event.clientY - rect.top) / rect.height) * ROWS)
    const targets = [[col, row], [col - 1, row], [col + 1, row], [col, row - 1], [col, row + 1]]
    let changed = false
    const next = [...broken]
    for (const [c, r] of targets) {
      if (c < 0 || c >= COLS || r < 0 || r >= ROWS) continue
      if (!next[r * COLS + c]) {
        next[r * COLS + c] = true
        changed = true
      }
    }
    if (changed) {
      setBroken(next)
      const now = Date.now()
      if (now - pace.current > 90) {
        pace.current = now
        audio.knock('wood')
      }
    }
  }

  const revealed = (mark: Mark) => {
    const list = tilesUnder(mark)
    return list.filter(i => broken[i]).length / list.length >= 0.7
  }

  const add = (mark: Mark) => {
    if (done || busy || parts.length >= 2) return
    audio.play('tap')
    onResetResult()
    setParts([...parts, mark.value])
  }

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className="mg-scene mg-plasterscene" onPointerDown={chip} onPointerMove={chip}>
        <div className="mg-wallbehind" />
        {MARKS.map(mark => {
          const open = revealed(mark)
          return (
            <button
              key={mark.id}
              className={`mg-mark ${open ? 'open' : ''}`}
              style={{ left: `${mark.x}%`, top: `${mark.y}%`, width: `${mark.w}%` }}
              onClick={() => open && add(mark)}
              disabled={!open || done}
              aria-label={lang === 'ru' ? mark.ru : mark.en}
            >
              {lang === 'ru' ? mark.ru : mark.en}
            </button>
          )
        })}
        <div className="mg-plaster" aria-hidden="true">
          {broken.map((gone, i) => (
            <i key={i} className={gone ? 'gone' : ''} />
          ))}
        </div>
      </div>

      <div className="mg-codeline">
        <span>{t.code}:</span>
        {parts.length === 0 ? <em>—</em> : parts.map((part, i) => <b key={i}>{part}</b>)}
        {parts.length > 0 && !done && (
          <button
            className="mg-chip"
            onClick={() => {
              setParts([])
              onResetResult()
            }}
          >
            {t.clear}
          </button>
        )}
      </div>

      <MiniFooter
        lang={lang}
        busy={busy}
        result={result}
        message={message}
        canSubmit={parts.length === 2}
        submitLabel={t.submit}
        onSubmit={() => onSubmit(parts.join(''))}
        onClose={onClose}
      />
    </div>
  )
}

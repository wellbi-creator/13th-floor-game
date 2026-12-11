import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 9 · identify-erased-guest
 * Строка в списке выселенных выскоблена, но на бумаге остался продавленный след от букв.
 * Затрите бумагу карандашом (фроттаж): буквы проступят светлым. Затем решите, кого стёрли.
 * Ответ серверу: 'ERASED-GUEST', 'CHECKED-OUT' или 'NO-RECORD'.
 */

const IMPRINT = { ru: 'Комната 1313', en: 'Room 1313' }
const NEED = 520

const CHOICES = [
  { id: 'ERASED-GUEST', ru: 'Гость из комнаты 1313', en: 'The guest from room 1313' },
  { id: 'CHECKED-OUT', ru: 'Гость, выехавший утром', en: 'The guest who checked out in the morning' },
  { id: 'NO-RECORD', ru: 'Человек, которого никогда не заселяли', en: 'A person who was never checked in' }
]

const text = {
  ru: {
    hint: 'В списке выселенных одна строка выскоблена. Но на бумаге остался след от букв. Заштрихуйте карандашом скоблёное место: пальцем или мышью, пока не проступят буквы.',
    title: 'Список выселенных гостей',
    progress: 'Штриховка',
    who: 'Кто был удалён из журнала?',
    submit: 'Это он'
  },
  en: {
    hint: 'One line in the departed guests list has been scraped away, but the pressure of the letters remains in the paper. Shade the scraped patch with a pencil until the letters show.',
    title: 'Departed guests list',
    progress: 'Shading',
    who: 'Who was erased from the registry?',
    submit: 'This is him'
  }
}

export default function PencilRubbing({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const canvas = useRef<HTMLCanvasElement>(null)
  const last = useRef<{ x: number; y: number } | null>(null)
  const rubbed = useRef(0)
  const [amount, setAmount] = useState(0)
  const [choice, setChoice] = useState<string | null>(null)
  const done = result === 'success'
  const ready = amount >= NEED

  useEffect(() => {
    const el = canvas.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const ratio = window.devicePixelRatio || 1
    el.width = Math.max(1, Math.round(rect.width * ratio))
    el.height = Math.max(1, Math.round(rect.height * ratio))
    el.getContext('2d')?.scale(ratio, ratio)
  }, [])

  const rub = (event: PointerEvent<HTMLCanvasElement>) => {
    if (event.buttons === 0) {
      last.current = null
      return
    }
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx) return
    const rect = el.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    const from = last.current ?? { x, y }

    ctx.save()
    ctx.globalCompositeOperation = 'source-over'
    ctx.lineCap = 'round'
    ctx.lineWidth = 3
    ctx.strokeStyle = 'rgba(38, 38, 42, 0.12)'
    // штриховка: несколько тонких линий рядом, как у настоящего карандаша
    for (let offset = -13; offset <= 13; offset += 4) {
      const jitter = (Math.random() - 0.5) * 2
      ctx.beginPath()
      ctx.moveTo(from.x, from.y + offset + jitter)
      ctx.lineTo(x, y + offset + jitter)
      ctx.stroke()
    }

    // продавленные буквы не берут графит
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fillStyle = '#000'
    ctx.font = '700 30px Georgia, serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(IMPRINT[lang], rect.width / 2, rect.height / 2)
    ctx.restore()

    const moved = Math.hypot(x - from.x, y - from.y)
    last.current = { x, y }
    if (moved > 0) {
      rubbed.current += moved
      setAmount(Math.round(rubbed.current))
    }
  }

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className="mg-frot">
        <h4>{t.title}</h4>
        <p className="mg-frot-line">Е. Корн — 16.03</p>
        <p className="mg-frot-line">Д. Осин — 22.03</p>
        <div className="mg-scrapedpatch">
          <canvas
            ref={canvas}
            onPointerDown={rub}
            onPointerMove={rub}
            onPointerUp={() => {
              last.current = null
            }}
            onPointerLeave={() => {
              last.current = null
            }}
          />
        </div>
        <p className="mg-frot-line">А. Рихтер — 13.03</p>
      </div>

      <p className="mg-count">{t.progress}: {Math.min(100, Math.round((amount / NEED) * 100))}%</p>

      {ready && !done && (
        <>
          <p className="mg-lead">{t.who}</p>
          <div className="mini-options">
            {CHOICES.map((option, index) => (
              <button
                key={option.id}
                className={`mini-option ${choice === option.id ? 'selected' : ''}`}
                onClick={() => {
                  audio.play('tap')
                  setChoice(option.id)
                  onResetResult()
                }}
              >
                <span className="mini-number">{String(index + 1).padStart(2, '0')}</span>
                <span>{lang === 'ru' ? option.ru : option.en}</span>
              </button>
            ))}
          </div>
        </>
      )}

      <MiniFooter
        lang={lang}
        busy={busy}
        result={result}
        message={message}
        canSubmit={ready && choice !== null}
        submitLabel={t.submit}
        onSubmit={() => choice && onSubmit(choice)}
        onClose={onClose}
      />
    </div>
  )
}

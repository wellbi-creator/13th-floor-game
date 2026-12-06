import { useRef, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 4 · stair-wet-tracks
 * Мокрые следы видны только там, где вы провели пальцем. Пройдите по цепочке до начала,
 * затем решите, откуда пришла вода. Ответ серверу: 'drain', 'ceiling' или 'boots'.
 */

const COUNT = 9
const PRINTS = Array.from({ length: COUNT }, (_, i) => {
  const t = i / (COUNT - 1)
  const side = i % 2 === 0 ? 1 : -1
  return {
    x: 78 - 54 * t + 3.2 * side,
    y: 84 - 44 * t + 1.2 * side,
    mirror: side === -1
  }
})
const ANGLE = (Math.atan2(-44, -54) * 180) / Math.PI + 90

const CHOICES = [
  { id: 'drain', ru: 'Из сливного отверстия под перилами', en: 'A drain beneath the handrail' },
  { id: 'ceiling', ru: 'С потолка над площадкой', en: 'The ceiling above the landing' },
  { id: 'boots', ru: 'С подошв ваших ботинок', en: 'Your own boots' }
]

const text = {
  ru: {
    hint: 'Ступени сухие, но на площадке есть мокрые следы. В темноте они проступают только под пальцем. Проведите по ним до самого начала.',
    progress: 'Следы',
    traced: 'Цепочка начинается у стены, под перилами. Откуда вода?',
    submit: 'Это источник'
  },
  en: {
    hint: 'The steps are dry, yet wet footprints cross the landing. In the dark they only show under your finger. Follow them to the very beginning.',
    progress: 'Footprints',
    traced: 'The trail begins at the wall, under the handrail. Where does the water come from?',
    submit: 'This is the source'
  }
}

export default function StairTracks({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [seen, setSeen] = useState<boolean[]>(() => PRINTS.map(() => false))
  const [choice, setChoice] = useState<string | null>(null)
  const pace = useRef(0)
  const done = result === 'success'
  const count = seen.filter(Boolean).length
  const traced = count === COUNT

  const reveal = (event: PointerEvent<HTMLDivElement>) => {
    if (traced) return
    const rect = event.currentTarget.getBoundingClientRect()
    let changed = false
    const next = seen.map((value, i) => {
      if (value) return true
      const px = rect.left + (PRINTS[i].x / 100) * rect.width
      const py = rect.top + (PRINTS[i].y / 100) * rect.height
      if (Math.hypot(event.clientX - px, event.clientY - py) < 34) {
        changed = true
        return true
      }
      return false
    })
    if (changed) {
      setSeen(next)
      const now = Date.now()
      if (now - pace.current > 120) {
        pace.current = now
        audio.knock('wood')
      }
    }
  }

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className="mg-scene mg-stairs" onPointerDown={reveal} onPointerMove={reveal}>
        <svg className="mg-stairsart" viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="320" height="240" fill="#0d0e10" />
          <rect y="0" width="320" height="30" fill="#14161a" />
          <path d="M0 10H320M0 22H320" stroke="#2a2e34" strokeWidth="4" />
          <rect y="30" width="320" height="60" fill="#181b1f" />
          <path d="M0 64H320" stroke="#5d6b78" strokeWidth="3" />
          {Array.from({ length: 14 }, (_, i) => (
            <path key={i} d={`M${12 + i * 24} 64V84`} stroke="#3a424a" strokeWidth="2" />
          ))}
          <path d="M0 90H320V240H0Z" fill="#1d2024" />
          <path d="M0 130H320M0 175H320M0 215H320M70 90V240M150 90V240M230 90V240" stroke="#25292e" strokeWidth="1" />
          <path d="M0 90L60 90L40 240H0Z" fill="#16181b" />
          <path d="M0 120H50M0 150H44M0 180H38M0 210H32" stroke="#2c3036" strokeWidth="3" />
          <rect x="62" y="82" width="34" height="22" fill="#08090a" stroke="#4a525a" />
          <path d="M70 84V102M78 84V102M86 84V102" stroke="#4a525a" />
          <ellipse cx="79" cy="96" rx="34" ry="9" fill="#10141a" opacity=".6" />
        </svg>

        {PRINTS.map((print, i) => (
          <svg
            key={i}
            className={`mg-print ${seen[i] ? 'on' : ''}`}
            viewBox="0 0 16 28"
            style={{
              left: `${print.x}%`,
              top: `${print.y}%`,
              ['--r' as string]: `${ANGLE}deg`,
              ['--m' as string]: print.mirror ? -1 : 1
            } as CSSProperties}
            aria-hidden="true"
          >
            <ellipse cx="8" cy="19" rx="5.6" ry="8" />
            <ellipse cx="8" cy="7" rx="4.2" ry="4.8" />
          </svg>
        ))}

        {traced && <span className="mg-drainring" />}
      </div>

      <p className="mg-count">{t.progress}: {count}/{COUNT}</p>

      {traced && !done && (
        <>
          <p className="mg-lead">{t.traced}</p>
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
        canSubmit={traced && choice !== null}
        submitLabel={t.submit}
        onSubmit={() => choice && onSubmit(choice)}
        onClose={onClose}
      />
    </div>
  )
}

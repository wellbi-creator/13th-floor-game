import { useState } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 5 · identify-unknown-guest
 * Три фотографии под архивным стеклом. Поворачивайте лампу: в одном стекле на миг проступает
 * лицо, которого нет на снимке. Ответ серверу: 'PORTRAIT', 'EMPTY' или 'MIRROR'.
 */

type Frame = { id: 'PORTRAIT' | 'EMPTY' | 'MIRROR'; sweet: number; ru: string; en: string }

const FRAMES: Frame[] = [
  { id: 'PORTRAIT', sweet: 18, ru: 'Мужчина на фотографии у окна', en: 'The man photographed by the window' },
  { id: 'EMPTY', sweet: 48, ru: 'Пустая рамка без фотографии', en: 'An empty frame with no photograph' },
  { id: 'MIRROR', sweet: 80, ru: 'Лицо в отражении стекла', en: 'The face in the glass reflection' }
]

const text = {
  ru: {
    hint: 'Под стеклом три рамки. Двигайте лампу: стекло ловит свет под разными углами. Найдите того, чьё лицо вы видите в отражении, и выберите эту рамку.',
    lamp: 'Угол лампы',
    submit: 'Это он'
  },
  en: {
    hint: 'Three frames under glass. Move the lamp: the glass catches the light at different angles. Find the one whose face you see in the reflection, then pick that frame.',
    lamp: 'Lamp angle',
    submit: 'It is him'
  }
}

const gain = (angle: number, sweet: number) => Math.max(0, 1 - Math.abs(angle - sweet) / 14)

export default function GlassReflections({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [angle, setAngle] = useState(0)
  const [picked, setPicked] = useState<Frame['id'] | null>(null)
  const done = result === 'success'

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className="mg-gallery">
        {FRAMES.map(frame => {
          const light = gain(angle, frame.sweet)
          return (
            <button
              key={frame.id}
              className={`mg-photoframe ${frame.id.toLowerCase()} ${picked === frame.id ? 'sel' : ''}`}
              onClick={() => {
                if (done) return
                audio.play('tap')
                setPicked(frame.id)
                onResetResult()
              }}
              disabled={done}
              aria-label={lang === 'ru' ? frame.ru : frame.en}
            >
              <span className="mg-photo" />
              {frame.id === 'PORTRAIT' && (
                <svg className="mg-man" viewBox="0 0 60 80" aria-hidden="true">
                  <circle cx="30" cy="26" r="11" fill="#3a2e22" />
                  <path d="M8 80C10 54 20 46 30 46s20 8 22 34z" fill="#2c2219" />
                  <rect x="40" y="6" width="16" height="30" fill="#8a7a5a" opacity=".5" />
                </svg>
              )}
              <span className="mg-glass">
                <i style={{ opacity: light * 0.85 }} />
                {frame.id === 'MIRROR' && (
                  <svg viewBox="0 0 60 80" style={{ opacity: light }} aria-hidden="true">
                    <ellipse cx="30" cy="28" rx="12" ry="15" fill="#b9c4cc" opacity=".55" />
                    <path d="M6 80C8 58 20 52 30 52s22 6 24 28z" fill="#b9c4cc" opacity=".4" />
                    <circle cx="25" cy="26" r="1.6" fill="#0b0d0f" />
                    <circle cx="35" cy="26" r="1.6" fill="#0b0d0f" />
                  </svg>
                )}
              </span>
            </button>
          )
        })}
      </div>

      <div className="mg-lampbar">
        <span>{t.lamp}</span>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={angle}
          onChange={(event: { target: { value: string } }) => setAngle(Number(event.target.value))}
          aria-label={t.lamp}
          disabled={done}
        />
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

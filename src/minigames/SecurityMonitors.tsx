import { useEffect, useState } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 7 · inspect-observation-monitors
 * Четыре монитора с камер. На всех бежит время, кроме одного: оно застыло, а картинка продолжает двигаться.
 * Ответ серверу: id камеры ('CORRIDOR-13' верный).
 */

type Cam = { id: string; ru: string; en: string; base: number | null; variant: number }

const CAMS: Cam[] = [
  { id: 'LOBBY', ru: 'КАМ 01 · Холл', en: 'CAM 01 · Lobby', base: 23 * 3600 + 17 * 60, variant: 0 },
  { id: 'CORRIDOR-13', ru: 'КАМ 02 · Коридор 13', en: 'CAM 02 · Corridor 13', base: null, variant: 1 },
  { id: 'STAIRS', ru: 'КАМ 03 · Лестница', en: 'CAM 03 · Stairwell', base: 23 * 3600 + 19 * 60, variant: 2 },
  { id: 'BASEMENT', ru: 'КАМ 04 · Подвал', en: 'CAM 04 · Basement', base: 23 * 3600 + 5 * 60 + 40, variant: 3 }
]

const text = {
  ru: {
    hint: 'На четырёх мониторах разные коридоры. Понаблюдайте за ними несколько секунд. Найдите экран, где время остановилось, хотя изображение продолжает двигаться.',
    submit: 'Это эта камера'
  },
  en: {
    hint: 'Four monitors show different corridors. Watch them for a few seconds. Find the screen where the time has stopped even though the picture keeps moving.',
    submit: 'This camera'
  }
}

const pad = (n: number) => String(n).padStart(2, '0')
const stamp = (seconds: number) => {
  const s = ((seconds % 86400) + 86400) % 86400
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`
}

export default function SecurityMonitors({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [elapsed, setElapsed] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const done = result === 'success'

  useEffect(() => {
    const id = window.setInterval(() => setElapsed(n => n + 1), 1000)
    return () => window.clearInterval(id)
  }, [])

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className="mg-monitors">
        {CAMS.map(cam => (
          <button
            key={cam.id}
            className={`mg-monitor v${cam.variant} ${picked === cam.id ? 'sel' : ''}`}
            onClick={() => {
              if (done) return
              audio.play('tap')
              setPicked(cam.id)
              onResetResult()
            }}
            disabled={done}
            aria-label={lang === 'ru' ? cam.ru : cam.en}
          >
            <span className="mg-cam-view">
              <i className="mg-cam-lines" />
              <i className="mg-cam-walker" />
              <i className="mg-cam-noise" />
            </span>
            <span className="mg-cam-name">{lang === 'ru' ? cam.ru : cam.en}</span>
            <span className="mg-cam-time">{cam.base === null ? '00:00:00' : stamp(cam.base + elapsed)}</span>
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

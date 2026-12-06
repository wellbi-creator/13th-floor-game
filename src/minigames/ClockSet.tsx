import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 6 · unlock-tomorrows-room
 * Все часы на этаже показывают одно время (24-часовой циферблат). Поставьте такое же время
 * на замке, вращая стрелку пальцем или кнопками. Ответ серверу: 'ЧЧММ' ('2317' верный).
 */

const TARGET = 23 * 60 + 17
const START = 4 * 60 + 20
const DAY = 1440

const text = {
  ru: {
    hint: 'Все часы на этаже остановились на одном времени. Это 24-часовые часы. Поставьте такое же время на замке: вращайте стрелку пальцем или нажимайте кнопки.',
    others: 'Часы на этаже',
    hourMinus: '−1 ч',
    hourPlus: '+1 ч',
    minMinus: '−1 мин',
    minPlus: '+1 мин',
    submit: 'Поставить время'
  },
  en: {
    hint: 'Every clock on this floor has stopped at the same time. These are 24-hour clocks. Set the same time on the lock: turn the hand with your finger or use the buttons.',
    others: 'Clocks on this floor',
    hourMinus: '−1 h',
    hourPlus: '+1 h',
    minMinus: '−1 min',
    minPlus: '+1 min',
    submit: 'Set the time'
  }
}

const pad = (n: number) => String(n).padStart(2, '0')

function Dial({ minutes, small }: { minutes: number; small?: boolean }) {
  const hourAngle = (minutes / 60) * 15
  const minuteAngle = (minutes % 60) * 6
  return (
    <svg viewBox="0 0 200 200" className={small ? 'mg-dial24 small' : 'mg-dial24'} aria-hidden="true">
      <circle cx="100" cy="100" r="94" fill="#cbbfa6" stroke="#4a3622" strokeWidth="5" />
      {Array.from({ length: 24 }, (_, i) => (
        <line
          key={i}
          x1="100" y1="12" x2="100" y2={i % 3 === 0 ? '26' : '19'}
          stroke="#2a2016" strokeWidth={i % 3 === 0 ? 3 : 1.5}
          transform={`rotate(${i * 15} 100 100)`}
        />
      ))}
      {[0, 3, 6, 9, 12, 15, 18, 21].map(h => {
        const a = ((h * 15 - 90) * Math.PI) / 180
        return (
          <text key={h} x={100 + 64 * Math.cos(a)} y={100 + 64 * Math.sin(a) + 5} textAnchor="middle" fontSize="15" fill="#2a2016" fontFamily="Georgia, serif">
            {h}
          </text>
        )
      })}
      <line x1="100" y1="100" x2="100" y2="52" stroke="#2a2016" strokeWidth="7" strokeLinecap="round" transform={`rotate(${hourAngle} 100 100)`} />
      <line x1="100" y1="100" x2="100" y2="24" stroke="#8a3a36" strokeWidth="4" strokeLinecap="round" transform={`rotate(${minuteAngle} 100 100)`} />
      <circle cx="100" cy="100" r="6" fill="#2a2016" />
    </svg>
  )
}

export default function ClockSet({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [minutes, setMinutes] = useState(START)
  const lastAngle = useRef<number | null>(null)
  const done = result === 'success'
  const value = ((Math.round(minutes) % DAY) + DAY) % DAY
  const hh = Math.floor(value / 60)
  const mm = value % 60

  const shift = (delta: number) => {
    if (done || busy) return
    audio.play('tap')
    onResetResult()
    setMinutes(old => (((old + delta) % DAY) + DAY) % DAY)
  }

  const angleOf = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    return Math.atan2(event.clientY - (rect.top + rect.height / 2), event.clientX - (rect.left + rect.width / 2)) * (180 / Math.PI)
  }

  const down = (event: PointerEvent<HTMLDivElement>) => {
    if (done || busy) return
    lastAngle.current = angleOf(event)
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }

  const drag = (event: PointerEvent<HTMLDivElement>) => {
    if (lastAngle.current === null) return
    const angle = angleOf(event)
    let delta = angle - lastAngle.current
    if (delta > 180) delta -= 360
    if (delta < -180) delta += 360
    lastAngle.current = angle
    onResetResult()
    setMinutes(old => (((old + delta / 6) % DAY) + DAY) % DAY)
  }

  const release = () => {
    lastAngle.current = null
  }

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <p className="mg-count">{t.others}</p>
      <div className="mg-clockrow">
        <Dial minutes={TARGET} small />
        <Dial minutes={TARGET} small />
        <Dial minutes={TARGET} small />
      </div>

      <div className="mg-clockbox">
        <div
          className="mg-clockdrag"
          onPointerDown={down}
          onPointerMove={drag}
          onPointerUp={release}
          onPointerCancel={release}
        >
          <Dial minutes={value} />
        </div>
        <div className={`mg-timeout ${result === 'wrong' ? 'wrong' : ''} ${done ? 'ok' : ''}`} aria-live="polite">
          {pad(hh)}:{pad(mm)}
        </div>
      </div>

      {!done && (
        <div className="mg-clockbtns">
          <button className="mg-chip" onClick={() => shift(-60)}>{t.hourMinus}</button>
          <button className="mg-chip" onClick={() => shift(60)}>{t.hourPlus}</button>
          <button className="mg-chip" onClick={() => shift(-1)}>{t.minMinus}</button>
          <button className="mg-chip" onClick={() => shift(1)}>{t.minPlus}</button>
        </div>
      )}

      <MiniFooter
        lang={lang}
        busy={busy}
        result={result}
        message={message}
        canSubmit
        submitLabel={t.submit}
        onSubmit={() => onSubmit(`${pad(hh)}${pad(mm)}`)}
        onClose={onClose}
      />
    </div>
  )
}

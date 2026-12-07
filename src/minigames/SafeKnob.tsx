import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 8 · open-staff-locker
 * Шкафчик с кодовой ручкой. На дверце выцарапано, какое время нужно, а в журнале обхода записаны
 * звонки из подвала. Вращайте ручку, фиксируйте цифры. Ответ серверу: четыре цифры ('2317').
 */

const CALLS = ['23:05', '23:11', '23:17']

const text = {
  ru: {
    hint: 'На дверце шкафчика выцарапано: «Время последнего звонка из подвала». Посмотрите на журнал обхода, затем наберите четыре цифры времени: вращайте ручку и фиксируйте цифры.',
    scratch: 'Время последнего звонка из подвала',
    log: 'Журнал ночного обхода',
    call: 'звонок из подвала',
    lock: 'Зафиксировать цифру',
    back: 'Стереть',
    next: 'Следующая цифра',
    prev: 'Предыдущая цифра',
    submit: 'Открыть шкафчик'
  },
  en: {
    hint: 'The locker door is scratched: "Time of the last call from the basement". Check the night-round log, then dial the four digits of the time: turn the knob and lock in each digit.',
    scratch: 'Time of the last call from the basement',
    log: 'Night-round log',
    call: 'call from the basement',
    lock: 'Lock in the digit',
    back: 'Delete',
    next: 'Next digit',
    prev: 'Previous digit',
    submit: 'Open the locker'
  }
}

export default function SafeKnob({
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
  const [code, setCode] = useState('')
  const last = useRef<number | null>(null)
  const done = result === 'success'
  const digit = ((Math.round(-angle / 36) % 10) + 10) % 10

  const angleOf = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    return Math.atan2(event.clientY - (rect.top + rect.height / 2), event.clientX - (rect.left + rect.width / 2)) * (180 / Math.PI)
  }

  const down = (event: PointerEvent<HTMLDivElement>) => {
    if (done || busy) return
    last.current = angleOf(event)
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }

  const drag = (event: PointerEvent<HTMLDivElement>) => {
    if (last.current === null) return
    const now = angleOf(event)
    let delta = now - last.current
    if (delta > 180) delta -= 360
    if (delta < -180) delta += 360
    last.current = now
    setAngle(old => old + delta)
  }

  const release = () => {
    if (last.current === null) return
    last.current = null
    setAngle(old => Math.round(old / 36) * 36)
    audio.play('tap')
  }

  const step = (delta: number) => {
    if (done || busy) return
    audio.play('tap')
    setAngle(old => Math.round(old / 36) * 36 - delta * 36)
  }

  const lockIn = () => {
    if (done || busy || code.length >= 4) return
    audio.knock('metal')
    onResetResult()
    setCode(code + digit)
  }

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className="mg-locker8">
        <p className="mg-scratch">{t.scratch}</p>
        <div className="mg-calllog">
          <b>{t.log}</b>
          {CALLS.map(time => (
            <span key={time}>{time} — {t.call}</span>
          ))}
        </div>
      </div>

      <div className={`mg-lockdisplay ${result === 'wrong' ? 'wrong' : ''} ${done ? 'ok' : ''}`} aria-live="polite">
        {[0, 1, 2, 3].map(i => (
          <span key={i}>{code[i] ?? '·'}</span>
        ))}
      </div>

      {!done && (
        <div className="mg-knobwrap">
          <div className="mg-knob-top">
            <button className="mg-nudge" onClick={() => step(-1)} aria-label={t.prev}>◀</button>
            <div
              className="mg-knob"
              onPointerDown={down}
              onPointerMove={drag}
              onPointerUp={release}
              onPointerCancel={release}
            >
              <span className="mg-knob-mark" />
              <svg viewBox="0 0 200 200" style={{ transform: `rotate(${angle}deg)` }} aria-hidden="true">
                <circle cx="100" cy="100" r="92" fill="#2a2e32" stroke="#6a7078" strokeWidth="4" />
                <circle cx="100" cy="100" r="30" fill="#1a1d20" stroke="#8a7650" strokeWidth="3" />
                {Array.from({ length: 10 }, (_, i) => {
                  const a = ((i * 36 - 90) * Math.PI) / 180
                  return (
                    <text key={i} x={100 + 62 * Math.cos(a)} y={100 + 62 * Math.sin(a) + 7} textAnchor="middle" fontSize="20" fill="#e0c68f" fontFamily="Georgia, serif" fontWeight="600">
                      {i}
                    </text>
                  )
                })}
              </svg>
            </div>
            <button className="mg-nudge" onClick={() => step(1)} aria-label={t.next}>▶</button>
          </div>
          <div className="mg-dialbtns">
            <button className="mg-chip on" onClick={lockIn} disabled={code.length >= 4}>
              {t.lock}: {digit}
            </button>
            <button className="mg-chip" onClick={() => setCode(code.slice(0, -1))} disabled={!code}>
              {t.back}
            </button>
          </div>
        </div>
      )}

      <MiniFooter
        lang={lang}
        busy={busy}
        result={result}
        message={message}
        canSubmit={code.length === 4}
        submitLabel={t.submit}
        onSubmit={() => onSubmit(code)}
        onClose={onClose}
      />
    </div>
  )
}

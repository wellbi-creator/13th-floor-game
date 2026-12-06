import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 3 · enter-room-1313
 * Механический замок с четырьмя дисками: крутите их пальцем вверх и вниз или стрелками.
 * Ответ серверу: четыре цифры.
 */

const START = [2, 9, 5, 0]
const STEP = 34

const text = {
  ru: {
    hint: 'Вращайте диски пальцем или стрелками. Голос за дверью ждёт номер.',
    voice: '— …повтори… номер, который нельзя произносить…',
    submit: 'Повернуть ручку',
    up: 'Следующая цифра',
    down: 'Предыдущая цифра'
  },
  en: {
    hint: 'Turn the discs with your finger or the arrows. The voice behind the door waits for the number.',
    voice: '— …repeat… the number that must not be spoken…',
    submit: 'Turn the handle',
    up: 'Next digit',
    down: 'Previous digit'
  }
}

const wrap = (n: number) => ((n % 10) + 10) % 10

export default function CombinationLock({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [digits, setDigits] = useState<number[]>(START)
  const drag = useRef<{ index: number; y: number; carry: number } | null>(null)
  const done = result === 'success'

  const turn = (index: number, delta: number) => {
    audio.play('tap')
    onResetResult()
    setDigits(old => old.map((d, i) => (i === index ? wrap(d + delta) : d)))
  }

  const down = (event: PointerEvent<HTMLDivElement>, index: number) => {
    if (done || busy) return
    drag.current = { index, y: event.clientY, carry: 0 }
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current
    if (!current) return
    const total = current.carry + (current.y - event.clientY)
    const steps = Math.trunc(total / STEP)
    if (steps !== 0) {
      turn(current.index, steps)
      drag.current = { ...current, y: event.clientY, carry: total - steps * STEP }
    } else {
      drag.current = { ...current, y: event.clientY, carry: total }
    }
  }

  const up = () => {
    drag.current = null
  }

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className="mg-scene mg-wide mg-lockdoor">
        <svg className="mg-doorart" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="320" height="180" fill="#120c0c" />
          <rect x="92" y="6" width="136" height="174" fill="#2b1a17" stroke="#4a2a24" strokeWidth="3" />
          <rect x="104" y="20" width="112" height="62" fill="none" stroke="#3a211d" strokeWidth="2" />
          <rect x="104" y="96" width="112" height="76" fill="none" stroke="#3a211d" strokeWidth="2" />
          <rect x="126" y="34" width="68" height="24" fill="#8a6a50" stroke="#4a3624" strokeWidth="2" opacity=".75" />
          <text x="160" y="52" textAnchor="middle" fontSize="17" fill="#2a1a10" fontFamily="Georgia, serif" letterSpacing="3" opacity=".8">
            1313
          </text>
          <path d="M150 34l10 12-6 12" stroke="#120c0c" strokeWidth="1.2" fill="none" />
          <rect x="146" y="62" width="28" height="4" fill="#0a0707" />
        </svg>
        <p className="mg-voice">{t.voice}</p>
      </div>

      <div className="mg-wheels" aria-label="code">
        {digits.map((digit, index) => (
          <div className="mg-wheelcol" key={index}>
            <button
              className="mg-arrow"
              onClick={() => !done && !busy && turn(index, 1)}
              aria-label={t.up}
              disabled={done}
            >
              ▲
            </button>
            <div
              className="mg-wheel"
              onPointerDown={event => down(event, index)}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
            >
              <span className="mg-wheel-n side">{wrap(digit + 1)}</span>
              <span className="mg-wheel-n cur">{digit}</span>
              <span className="mg-wheel-n side">{wrap(digit - 1)}</span>
            </div>
            <button
              className="mg-arrow"
              onClick={() => !done && !busy && turn(index, -1)}
              aria-label={t.down}
              disabled={done}
            >
              ▼
            </button>
          </div>
        ))}
      </div>

      <MiniFooter
        lang={lang}
        busy={busy}
        result={result}
        message={message}
        canSubmit
        submitLabel={t.submit}
        onSubmit={() => onSubmit(digits.join(''))}
        onClose={onClose}
      />
    </div>
  )
}

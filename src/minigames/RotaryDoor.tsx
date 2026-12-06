import { useEffect, useRef, useState } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 4 · open-unmarked-door
 * Дверь без номера, рядом дисковый телефон. Код: сначала номер этажа, затем число, которое
 * отель пытается скрыть. Крашеный клочок на стене можно отколупнуть.
 * Ответ серверу: четыре цифры.
 */

const STOP = 45
const RADIUS = 98
const rotation = (n: number) => 40 + 28 * ((n === 0 ? 10 : n) - 1)
const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0]

const text = {
  ru: {
    hint: 'Дверь без номера. Введите код на диске: сначала номер этажа, затем число, которое отель пытается скрыть. Не всё на стене закрашено до конца.',
    flake: 'Отколупнуть краску',
    submit: 'Открыть дверь',
    clear: 'Сбросить',
    back: 'Стереть цифру'
  },
  en: {
    hint: 'A door with no number. Dial the code: first the floor number, then the number the hotel is trying to hide. Not everything on the wall is painted over completely.',
    flake: 'Peel the paint',
    submit: 'Open the door',
    clear: 'Reset',
    back: 'Delete digit'
  }
}

export default function RotaryDoor({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [code, setCode] = useState('')
  const [angle, setAngle] = useState(0)
  const [phase, setPhase] = useState<'idle' | 'out' | 'back'>('idle')
  const [peeled, setPeeled] = useState(false)
  const timers = useRef<number[]>([])
  const done = result === 'success'

  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms)
    timers.current.push(id)
  }

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach(id => window.clearTimeout(id))
  }, [])

  const dial = (digit: number) => {
    if (phase !== 'idle' || busy || done || code.length >= 4) return
    onResetResult()
    audio.knock('wood')
    const turn = rotation(digit)
    setPhase('out')
    setAngle(turn)
    later(() => {
      setPhase('back')
      setAngle(0)
      const ticks = Math.ceil(turn / 32)
      for (let i = 0; i < ticks; i++) later(() => audio.play('tap'), i * 85)
    }, 420)
    later(() => {
      setCode(old => old + digit)
      setPhase('idle')
    }, 420 + 920)
  }

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className="mg-scene mg-wide mg-stairdoor">
        <svg className="mg-doorart" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="320" height="180" fill="#101214" />
          <rect x="0" y="0" width="320" height="180" fill="#171a1d" />
          <text x="46" y="128" textAnchor="middle" fontSize="110" fill="#26292d" fontFamily="Georgia, serif" fontWeight="700">4</text>
          <rect x="120" y="14" width="86" height="166" fill="#1f2326" stroke="#3a4046" strokeWidth="3" />
          <rect x="132" y="28" width="62" height="64" fill="none" stroke="#2d3237" strokeWidth="2" />
          <rect x="132" y="104" width="62" height="64" fill="none" stroke="#2d3237" strokeWidth="2" />
          <rect x="146" y="38" width="34" height="16" fill="none" stroke="#3a4046" strokeDasharray="3 2" />
          <circle cx="196" cy="100" r="5" fill="#5d6b78" />
          {peeled && (
            <text x="262" y="104" textAnchor="middle" fontSize="40" fill="#7a3a34" fontFamily="Georgia, serif" fontWeight="700" opacity=".85">13</text>
          )}
        </svg>
        {!peeled && (
          <button
            className="mg-flake"
            onClick={() => {
              audio.play('creak')
              setPeeled(true)
            }}
            aria-label={t.flake}
          />
        )}
      </div>

      <div className={`mg-lockdisplay ${result === 'wrong' ? 'wrong' : ''} ${done ? 'ok' : ''}`} aria-live="polite">
        {[0, 1, 2, 3].map(i => (
          <span key={i}>{code[i] ?? '·'}</span>
        ))}
      </div>

      {!done && (
        <div className="mg-dialwrap">
          <div className="mg-dial">
            <div
              className={`mg-disc ${phase}`}
              style={{ transform: `rotate(${angle}deg)` }}
            >
              {DIGITS.map(digit => {
                const a = ((STOP - rotation(digit)) * Math.PI) / 180
                return (
                  <button
                    key={digit}
                    className="mg-hole"
                    style={{
                      left: `calc(50% + ${(RADIUS * Math.cos(a)).toFixed(1)}px)`,
                      top: `calc(50% + ${(RADIUS * Math.sin(a)).toFixed(1)}px)`
                    }}
                    onClick={() => dial(digit)}
                    aria-label={String(digit)}
                  >
                    {digit}
                  </button>
                )
              })}
            </div>
            <span className="mg-dialstop" />
            <span className="mg-dialcenter" />
          </div>
          <div className="mg-dialbtns">
            <button className="mg-chip" onClick={() => setCode(code.slice(0, -1))} disabled={!code || phase !== 'idle'}>
              {t.back}
            </button>
            <button className="mg-chip" onClick={() => setCode('')} disabled={!code || phase !== 'idle'}>
              {t.clear}
            </button>
          </div>
        </div>
      )}

      <MiniFooter
        lang={lang}
        busy={busy}
        result={result}
        message={message}
        canSubmit={code.length === 4 && phase === 'idle'}
        submitLabel={t.submit}
        onSubmit={() => onSubmit(code)}
        onClose={onClose}
      />
    </div>
  )
}

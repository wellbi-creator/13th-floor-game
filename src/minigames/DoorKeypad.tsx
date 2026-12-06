import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 2 · check-room-1208
 * Дверь покрыта пылью: сотрите её пальцем, прочитайте номер и введите на панели.
 * Ответ серверу: четыре цифры.
 */

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫']

const text = {
  ru: {
    hint: 'Дверь покрыта пылью. Проведите по ней пальцем, чтобы стереть её, затем введите номер комнаты.',
    submit: 'Открыть замок',
    clear: 'Стереть'
  },
  en: {
    hint: 'The door is covered in dust. Wipe it with your finger, then enter the room number.',
    submit: 'Open the lock',
    clear: 'Clear'
  }
}

export default function DoorKeypad({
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
  const [code, setCode] = useState('')
  const done = result === 'success'

  // Слой пыли рисуется один раз по размеру сцены.
  useEffect(() => {
    const el = canvas.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const ratio = window.devicePixelRatio || 1
    el.width = Math.max(1, Math.round(rect.width * ratio))
    el.height = Math.max(1, Math.round(rect.height * ratio))
    const ctx = el.getContext('2d')
    if (!ctx) return
    ctx.scale(ratio, ratio)
    ctx.fillStyle = '#4b4741'
    ctx.fillRect(0, 0, rect.width, rect.height)
    for (let i = 0; i < 900; i++) {
      const shade = 70 + Math.floor(Math.random() * 50)
      ctx.fillStyle = `rgba(${shade}, ${shade - 4}, ${shade - 10}, ${0.25 + Math.random() * 0.35})`
      ctx.fillRect(Math.random() * rect.width, Math.random() * rect.height, 1 + Math.random() * 3, 1 + Math.random() * 2)
    }
  }, [])

  const wipe = (event: PointerEvent<HTMLCanvasElement>) => {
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
    ctx.save()
    ctx.globalCompositeOperation = 'destination-out'
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 34
    ctx.beginPath()
    const from = last.current ?? { x, y }
    ctx.moveTo(from.x, from.y)
    ctx.lineTo(x, y)
    ctx.stroke()
    ctx.restore()
    last.current = { x, y }
  }

  const press = (key: string) => {
    if (done || busy) return
    audio.play('tap')
    onResetResult()
    if (key === 'C') setCode('')
    else if (key === '⌫') setCode(code.slice(0, -1))
    else if (code.length < 4) setCode(code + key)
  }

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className="mg-scene mg-wide">
        <svg className="mg-doorart" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="320" height="180" fill="#120e0b" />
          <rect x="92" y="6" width="136" height="174" fill="#2a1d13" stroke="#4a3822" strokeWidth="3" />
          <rect x="104" y="20" width="112" height="62" fill="none" stroke="#3a2a1a" strokeWidth="2" />
          <rect x="104" y="96" width="112" height="76" fill="none" stroke="#3a2a1a" strokeWidth="2" />
          <rect x="124" y="30" width="72" height="26" fill="#b99a65" stroke="#6a5530" strokeWidth="2" />
          <text x="160" y="50" textAnchor="middle" fontSize="20" fill="#2a1d0e" fontFamily="Georgia, serif" letterSpacing="3">
            1208
          </text>
          <circle cx="206" cy="112" r="5" fill="#8a7650" />
        </svg>
        <canvas
          ref={canvas}
          className="mg-dust"
          onPointerDown={wipe}
          onPointerMove={wipe}
          onPointerUp={() => {
            last.current = null
          }}
          onPointerLeave={() => {
            last.current = null
          }}
        />
      </div>

      <div className={`mg-lockdisplay ${result === 'wrong' ? 'wrong' : ''} ${done ? 'ok' : ''}`} aria-live="polite">
        {[0, 1, 2, 3].map(i => (
          <span key={i}>{code[i] ?? '·'}</span>
        ))}
      </div>

      {!done && (
        <div className="mg-keys">
          {KEYS.map(key => (
            <button
              key={key}
              className="mg-key"
              onClick={() => press(key)}
              aria-label={key === 'C' ? t.clear : key}
            >
              {key}
            </button>
          ))}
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

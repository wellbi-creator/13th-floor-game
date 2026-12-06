import { useState } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 3 · inspect-the-floor-plan
 * Две схемы этажа: на стене и из архива. Найдите, чем они отличаются, и поставьте штамп
 * с номером на дверь, которой не должно быть. Ответ серверу: '12', '13' или '15'.
 */

const ROOMS: Array<number | null> = [10, 11, 12, null, 14, 15, 16]
const STAMPS = ['12', '13', '15']

const text = {
  ru: {
    hint: 'Сравните две схемы этажа. Найдите место, где они не совпадают, и коснитесь его.',
    wall: 'Схема на стене',
    corridor: 'КОРИДОР',
    archive: 'Архивная схема',
    same: 'Здесь схемы совпадают.',
    found: 'Нашли. На стенной схеме у этой двери нет номера.',
    stamp: 'Какой номер должен быть на двери? Выберите штамп.',
    submit: 'Поставить штамп'
  },
  en: {
    hint: 'Compare the two floor plans. Find where they do not match and tap that spot.',
    wall: 'Plan on the wall',
    corridor: 'CORRIDOR',
    archive: 'Archive plan',
    same: 'The plans match here.',
    found: 'Found it. On the wall plan this door has no number.',
    stamp: 'What number belongs on this door? Choose a stamp.',
    submit: 'Apply the stamp'
  }
}

function Plan({ archive, stamp, label }: { archive: boolean; stamp: string | null; label: string }) {
  const id = archive ? 'hatch-b' : 'hatch-a'
  return (
    <svg viewBox="0 0 320 112" aria-hidden="true">
      <defs>
        <pattern id={id} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M0 0V6" stroke={archive ? '#6a5a40' : '#5d6b78'} strokeWidth="1.4" />
        </pattern>
      </defs>
      <rect x="4" y="64" width="312" height="22" fill="none" stroke={archive ? '#6a5a40' : '#5d6b78'} strokeDasharray="3 3" />
      {ROOMS.map((room, i) => {
        const x = 10 + i * 43
        const ink = archive ? '#4a3a24' : '#9db0c0'
        if (room === null) {
          return archive ? (
            <rect key={i} x={x} y="14" width="40" height="50" fill={`url(#${id})`} stroke={ink} />
          ) : (
            <g key={i}>
              <rect x={x} y="14" width="40" height="50" fill="none" stroke={ink} />
              <rect x={x + 14} y="62" width="12" height="4" fill="#16202a" />
              {stamp ? (
                <text x={x + 20} y="45" textAnchor="middle" fontSize="17" fill="#c06058" fontFamily="Georgia, serif" fontWeight="700">
                  {stamp}
                </text>
              ) : null}
            </g>
          )
        }
        return (
          <g key={i}>
            <rect x={x} y="14" width="40" height="50" fill="none" stroke={ink} />
            <rect x={x + 14} y="62" width="12" height="4" fill={archive ? '#cbbfa6' : '#16202a'} />
            <text x={x + 20} y="45" textAnchor="middle" fontSize="15" fill={ink} fontFamily="Georgia, serif">
              {room}
            </text>
          </g>
        )
      })}
      <text x="160" y="80" textAnchor="middle" fontSize="8" letterSpacing="3" fill={archive ? '#6a5a40' : '#5d6b78'}>
        {label}
      </text>
    </svg>
  )
}

export default function PlanCompare({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [found, setFound] = useState(false)
  const [stamp, setStamp] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const done = result === 'success'

  const miss = () => {
    if (found || done) return
    audio.play('deny')
    setNote(t.same)
  }

  const hit = () => {
    if (done) return
    audio.play('tap')
    setFound(true)
    setNote(t.found)
  }

  const spot = (
    <button
      className="mg-spot"
      onClick={event => {
        event.stopPropagation()
        hit()
      }}
      aria-label={t.found}
    >
      {found && <i />}
    </button>
  )

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <p className="mg-count">{t.wall}</p>
      <div className="mg-sheet blue" onClick={miss}>
        <Plan archive={false} stamp={stamp} label={t.corridor} />
        {spot}
      </div>

      <p className="mg-count">{t.archive}</p>
      <div className="mg-sheet paper" onClick={miss}>
        <Plan archive stamp={null} label={t.corridor} />
        {spot}
      </div>

      <p className="mg-note">{note || '\u00a0'}</p>

      {found && !done && (
        <>
          <p className="mg-lead">{t.stamp}</p>
          <div className="mg-rack">
            {STAMPS.map(value => (
              <button
                key={value}
                className={`mg-stamp ${stamp === value ? 'picked' : ''}`}
                onClick={() => {
                  audio.knock('wood')
                  setStamp(value)
                  onResetResult()
                }}
              >
                {value}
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
        canSubmit={found && stamp !== null}
        submitLabel={t.submit}
        onSubmit={() => stamp && onSubmit(stamp)}
        onClose={onClose}
      />
    </div>
  )
}

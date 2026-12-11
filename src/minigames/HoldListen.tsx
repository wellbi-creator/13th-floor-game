import { useEffect, useRef, useState } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 9 · trace-wall-voices
 * Приложите ухо к трём местам на стене и держите: голос слышен только пока вы слушаете.
 * Затем расставьте фрагменты по времени. Ответ серверу: 'FIRST,SECOND,THIRD'.
 */

type Id = 'FIRST' | 'SECOND' | 'THIRD'
type Spot = { id: Id; x: number; y: number; time: string; ru: string; en: string; side: 'L' | 'R' }

const SPOTS: Spot[] = [
  { id: 'SECOND', x: 20, y: 38, time: '23:09', ru: '«Он уже внутри…»', en: '"He is already inside…"', side: 'L' },
  { id: 'THIRD', x: 50, y: 66, time: '23:13', ru: '«Он стоит за тобой».', en: '"He is standing behind you."', side: 'R' },
  { id: 'FIRST', x: 80, y: 36, time: '23:04', ru: '«Не открывай дверь…»', en: '"Do not open the door…"', side: 'R' }
]

const HOLD_MS = 900

const text = {
  ru: {
    hint: 'За стеной три голоса. Приложите ухо к тёмным местам и держите. Голос слышен, пока вы слушаете. Запомните, когда каждый был записан, и расставьте фрагменты по времени.',
    idle: 'Приложите ухо к стене и держите.',
    heard: 'Услышано',
    order: 'Расставьте фрагменты по времени, от раннего к позднему.',
    reset: 'Сбросить порядок',
    submit: 'Склеить запись'
  },
  en: {
    hint: 'Three voices sound behind the wall. Press your ear to the dark spots and hold. The voice is audible only while you listen. Remember when each was recorded and put the fragments in time order.',
    idle: 'Press your ear to the wall and hold.',
    heard: 'Heard',
    order: 'Put the fragments in time order, earliest first.',
    reset: 'Reset order',
    submit: 'Splice the recording'
  }
}

export default function HoldListen({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [holding, setHolding] = useState<Id | null>(null)
  const [heard, setHeard] = useState<Id[]>([])
  const [order, setOrder] = useState<Id[]>([])
  const timer = useRef<number | null>(null)
  const done = result === 'success'
  const complete = heard.length === SPOTS.length
  const current = SPOTS.find(spot => spot.id === holding) ?? null

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current)
    }
  }, [])

  const press = (spot: Spot) => {
    if (done) return
    setHolding(spot.id)
    audio.whisper(spot.side)
    window.setTimeout(() => audio.whisper(spot.side), 650)
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      setHeard(old => (old.includes(spot.id) ? old : [...old, spot.id]))
    }, HOLD_MS)
  }

  const release = () => {
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = null
    setHolding(null)
  }

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className="mg-scene mg-holdwall" onPointerUp={release} onPointerLeave={release} onPointerCancel={release}>
        {SPOTS.map(spot => (
          <button
            key={spot.id}
            className={`mg-listen ${holding === spot.id ? 'on' : ''} ${heard.includes(spot.id) ? 'heard' : ''}`}
            style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
            onPointerDown={() => press(spot)}
            aria-label={spot.id}
            disabled={done}
          />
        ))}
      </div>

      <div className="mg-voicebox">
        {current ? (
          <>
            <b>{current.time}</b>
            <p>{lang === 'ru' ? current.ru : current.en}</p>
          </>
        ) : (
          <p className="dim">{t.idle}</p>
        )}
      </div>
      <p className="mg-count">{t.heard}: {heard.length}/{SPOTS.length}</p>

      {complete && !done && (
        <>
          <p className="mg-lead">{t.order}</p>
          <div className="mini-options">
            {SPOTS.map(spot => {
              const position = order.indexOf(spot.id)
              return (
                <button
                  key={spot.id}
                  className={`mini-option ${position >= 0 ? 'selected' : ''}`}
                  onClick={() => {
                    if (position >= 0 || busy) return
                    audio.play('tap')
                    onResetResult()
                    setOrder([...order, spot.id])
                  }}
                >
                  <span className="mini-number">{position >= 0 ? position + 1 : '··'}</span>
                  <span>{spot.time} — {lang === 'ru' ? spot.ru : spot.en}</span>
                </button>
              )
            })}
          </div>
          {order.length > 0 && (
            <button
              className="secondary-action"
              onClick={() => {
                setOrder([])
                onResetResult()
              }}
            >
              {t.reset}
            </button>
          )}
        </>
      )}

      <MiniFooter
        lang={lang}
        busy={busy}
        result={result}
        message={message}
        canSubmit={complete && order.length === SPOTS.length}
        submitLabel={t.submit}
        onSubmit={() => onSubmit(order.join(','))}
        onClose={onClose}
      />
    </div>
  )
}

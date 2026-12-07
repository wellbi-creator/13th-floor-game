import { useState } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 8 · reconstruct-night-round
 * Прокрутите ночь на часах дежурного и наблюдайте, что происходит. Затем отметьте события
 * в том порядке, в каком они случились. Ответ серверу: 'CLOCK-IN,POWER-FAILURE,BASEMENT-CALL'.
 */

type Id = 'CLOCK-IN' | 'POWER-FAILURE' | 'BASEMENT-CALL'
type Event = { id: Id; at: number; time: string; ru: string; en: string }

// минуты от 22:50
const EVENTS: Event[] = [
  { id: 'BASEMENT-CALL', at: 27, time: '23:17', ru: 'Поступил звонок из подвала', en: 'A call came from the basement' },
  { id: 'CLOCK-IN', at: 10, time: '23:00', ru: 'Дежурный отметил начало смены', en: 'The guard checked in' },
  { id: 'POWER-FAILURE', at: 22, time: '23:12', ru: 'На этаже погас свет', en: 'The floor lost power' }
]

const START = 22 * 60 + 50
const pad = (n: number) => String(n).padStart(2, '0')

const text = {
  ru: {
    hint: 'Двигайте время на часах дежурного от 22:50 до 23:30 и смотрите, что происходит на этаже. Потом коснитесь событий в том порядке, в котором они случились.',
    time: 'Время',
    reset: 'Сбросить порядок',
    submit: 'Записать в журнал',
    unknown: 'время неизвестно',
    stamp: 'Табельные часы',
    lamp: 'Лампа',
    phone: 'Телефон'
  },
  en: {
    hint: 'Move the duty clock from 10:50 PM to 11:30 PM and watch what happens on the floor. Then tap the events in the order they happened.',
    time: 'Time',
    reset: 'Reset order',
    submit: 'Write to the log',
    unknown: 'time unknown',
    stamp: 'Time clock',
    lamp: 'Lamp',
    phone: 'Phone'
  }
}

export default function NightScrub({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [minute, setMinute] = useState(0)
  const [seen, setSeen] = useState<Id[]>([])
  const [order, setOrder] = useState<Id[]>([])
  const done = result === 'success'
  const now = START + minute
  const clock = `${pad(Math.floor(now / 60) % 24)}:${pad(now % 60)}`

  const move = (value: number) => {
    setMinute(value)
    const reached = EVENTS.filter(e => value >= e.at && !seen.includes(e.id)).map(e => e.id)
    if (reached.length) {
      audio.play('tap')
      setSeen(old => [...old, ...reached])
    }
  }

  const on = (id: Id) => EVENTS.find(e => e.id === id)!.at <= minute
  const dark = on('POWER-FAILURE')

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className={`mg-duty ${dark ? 'dark' : ''}`}>
        <div className={`mg-duty-item ${on('CLOCK-IN') ? 'on' : ''}`}>
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <rect x="6" y="6" width="28" height="28" rx="3" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M12 20h16M20 12v16" stroke="currentColor" strokeWidth="2" />
          </svg>
          <span>{t.stamp}</span>
        </div>
        <div className={`mg-duty-item ${dark ? 'off' : 'on'}`}>
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <path d="M12 22L16 8h8l4 14z" fill="currentColor" />
            <rect x="19" y="22" width="2" height="12" fill="currentColor" />
          </svg>
          <span>{t.lamp}</span>
        </div>
        <div className={`mg-duty-item ${on('BASEMENT-CALL') ? 'on ring' : ''}`}>
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <path d="M8 14c0-4 8-6 12-6s12 2 12 6v4h-6v-3c-4-1-8-1-12 0v3H8z" fill="currentColor" />
            <rect x="10" y="22" width="20" height="10" rx="2" fill="currentColor" />
          </svg>
          <span>{t.phone}</span>
        </div>
      </div>

      <div className="mg-lampbar">
        <span>{t.time}</span>
        <input
          type="range"
          min={0}
          max={40}
          step={1}
          value={minute}
          onChange={(event: { target: { value: string } }) => move(Number(event.target.value))}
          aria-label={t.time}
          disabled={done}
        />
        <b className="mg-duty-clock">{clock}</b>
      </div>

      <div className="mini-options">
        {EVENTS.map(event => {
          const position = order.indexOf(event.id)
          const known = seen.includes(event.id)
          return (
            <button
              key={event.id}
              className={`mini-option ${position >= 0 ? 'selected' : ''}`}
              onClick={() => {
                if (position >= 0 || done || busy) return
                audio.play('tap')
                onResetResult()
                setOrder([...order, event.id])
              }}
              disabled={done}
            >
              <span className="mini-number">{position >= 0 ? position + 1 : '··'}</span>
              <span>
                {known ? `${event.time} — ` : ''}
                {lang === 'ru' ? event.ru : event.en}
                {known ? '' : ` (${t.unknown})`}
              </span>
            </button>
          )
        })}
      </div>

      {order.length > 0 && !done && (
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

      <MiniFooter
        lang={lang}
        busy={busy}
        result={result}
        message={message}
        canSubmit={order.length === EVENTS.length}
        submitLabel={t.submit}
        onSubmit={() => onSubmit(order.join(','))}
        onClose={onClose}
      />
    </div>
  )
}

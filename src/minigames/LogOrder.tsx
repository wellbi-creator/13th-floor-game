import { useState } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 7 · reconstruct-night-shift
 * Журнал охраны с закрытым временем. Откройте время у каждой записи (коснитесь замка),
 * затем выберите события по порядку. Ответ серверу: 'ARRIVAL,CAMERA-OFF,DOOR-OPEN'.
 */

type Entry = { id: 'ARRIVAL' | 'CAMERA-OFF' | 'DOOR-OPEN'; time: string; ru: string; en: string }

const ENTRIES: Entry[] = [
  { id: 'CAMERA-OFF', time: '23:52', ru: 'Камера коридора отключилась', en: 'The corridor camera went offline' },
  { id: 'DOOR-OPEN', time: '00:03', ru: 'Дверь наблюдательной открылась', en: 'The observation room door opened' },
  { id: 'ARRIVAL', time: '23:41', ru: 'Гость появился у входа', en: 'The guest appeared at the entrance' }
]

const text = {
  ru: {
    hint: 'В журнале охраны время записей закрыто. Коснитесь замка, чтобы открыть время. Затем выберите события в том порядке, в котором они произошли.',
    reveal: 'Показать время',
    reset: 'Сбросить порядок',
    submit: 'Записать в журнал'
  },
  en: {
    hint: 'The times in the security log are covered. Tap the lock to reveal a time. Then pick the events in the order they happened.',
    reveal: 'Show the time',
    reset: 'Reset order',
    submit: 'Write to the log'
  }
}

export default function LogOrder({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [shown, setShown] = useState<string[]>([])
  const [order, setOrder] = useState<Entry['id'][]>([])
  const done = result === 'success'

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className="mg-log">
        {ENTRIES.map(entry => {
          const position = order.indexOf(entry.id)
          const open = shown.includes(entry.id)
          return (
            <div className="mg-logrow" key={entry.id}>
              <button
                className={`mg-logtime ${open ? 'open' : ''}`}
                onClick={() => {
                  if (open || done) return
                  audio.play('tap')
                  setShown([...shown, entry.id])
                }}
                aria-label={t.reveal}
                disabled={done}
              >
                {open ? entry.time : '🔒'}
              </button>
              <button
                className={`mg-logtext ${position >= 0 ? 'picked' : ''}`}
                onClick={() => {
                  if (position >= 0 || done || busy) return
                  audio.play('tap')
                  onResetResult()
                  setOrder([...order, entry.id])
                }}
                disabled={done}
              >
                <span className="mg-logbadge">{position >= 0 ? position + 1 : '·'}</span>
                {lang === 'ru' ? entry.ru : entry.en}
              </button>
            </div>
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
        canSubmit={order.length === ENTRIES.length}
        submitLabel={t.submit}
        onSubmit={() => onSubmit(order.join(','))}
        onClose={onClose}
      />
    </div>
  )
}

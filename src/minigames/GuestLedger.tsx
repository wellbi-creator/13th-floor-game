import { useState } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 5 · inspect-guest-ledger
 * Журнал регистрации: читайте записи и отметьте ту, которой не должно быть
 * (гость заселился, но так и не выехал). Ответ серверу: 'STILL-HERE', 'CHECKED-OUT' или 'NO-RECORD'.
 */

type Kind = 'out' | 'ghost' | 'here'
type Row = { id: string; ru: string; en: string; inn: string; out: string; kind: Kind }

const ROWS: Row[] = [
  { id: 'r1', ru: 'А. Рихтер', en: 'A. Richter', inn: '12.03', out: '13.03', kind: 'out' },
  { id: 'r2', ru: 'М. Лаптев', en: 'M. Laptev', inn: '14.03', out: '15.03', kind: 'out' },
  { id: 'r3', ru: '▒▒▒▒▒▒▒', en: '▒▒▒▒▒▒▒', inn: '', out: '', kind: 'ghost' },
  { id: 'r4', ru: 'Е. Корн', en: 'E. Korn', inn: '16.03', out: '16.03', kind: 'out' },
  { id: 'r5', ru: 'И. Ветров', en: 'I. Vetrov', inn: '20.03', out: '', kind: 'here' },
  { id: 'r6', ru: 'Д. Осин', en: 'D. Osin', inn: '21.03', out: '22.03', kind: 'out' }
]

const ANSWER: Record<Kind, string> = { out: 'CHECKED-OUT', ghost: 'NO-RECORD', here: 'STILL-HERE' }

const READING = {
  ru: {
    out: 'Гость выехал вчера утром.',
    ghost: 'Такого гостя никогда не было.',
    here: 'Гость всё ещё находится в отеле.'
  },
  en: {
    out: 'The guest checked out yesterday morning.',
    ghost: 'This guest was never registered.',
    here: 'The guest is still in the hotel.'
  }
}

const text = {
  ru: {
    hint: 'В журнале шесть записей. Коснитесь строки, чтобы прочитать её. Найдите ту, которая не должна существовать: гость заселился, но так и не выехал.',
    title: 'Журнал регистрации',
    name: 'Гость',
    inn: 'Заселён',
    out: 'Выехал',
    stamp: 'ВЫЕХАЛ',
    pick: 'Коснитесь строки журнала.',
    submit: 'Этой записи не должно быть'
  },
  en: {
    hint: 'The registry has six entries. Tap a row to read it. Find the one that should not exist: a guest checked in but never checked out.',
    title: 'Guest registry',
    name: 'Guest',
    inn: 'In',
    out: 'Out',
    stamp: 'OUT',
    pick: 'Tap a row of the registry.',
    submit: 'This entry should not exist'
  }
}

export default function GuestLedger({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [selected, setSelected] = useState<string | null>(null)
  const row = ROWS.find(item => item.id === selected) ?? null
  const done = result === 'success'

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className="mg-ledger">
        <h4>{t.title}</h4>
        <div className="mg-ledger-head">
          <span>{t.name}</span>
          <span>{t.inn}</span>
          <span>{t.out}</span>
        </div>
        {ROWS.map(item => (
          <button
            key={item.id}
            className={`mg-ledger-row ${item.kind} ${selected === item.id ? 'sel' : ''}`}
            onClick={() => {
              if (done) return
              audio.play('creak')
              setSelected(item.id)
              onResetResult()
            }}
            disabled={done}
          >
            <span>{lang === 'ru' ? item.ru : item.en}</span>
            <span>{item.inn || '—'}</span>
            <span>
              {item.kind === 'out' ? (
                <>
                  <b className="mg-outstamp">{t.stamp}</b>
                  {item.out}
                </>
              ) : (
                item.out || '—'
              )}
            </span>
          </button>
        ))}
      </div>

      <div className="mg-info compact">
        <p>{row ? READING[lang][row.kind] : t.pick}</p>
      </div>

      <MiniFooter
        lang={lang}
        busy={busy}
        result={result}
        message={message}
        canSubmit={row !== null}
        submitLabel={t.submit}
        onSubmit={() => row && onSubmit(ANSWER[row.kind])}
        onClose={onClose}
      />
    </div>
  )
}

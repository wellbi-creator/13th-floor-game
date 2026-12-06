import { useState } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 3 · find-the-original-guestbook
 * Кабинет: осмотрите предметы, возьмите один в руки и приложите к тайнику в стене.
 * Сервер решает, подошёл ли предмет. Ответ: id предмета ('brass-key' верный).
 */

type Copy = { name: string; note: string }
type Thing = { id: 'brass-key' | 'lamp' | 'clock'; x: number; y: number; w: number; ru: Copy; en: Copy }

const THINGS: Thing[] = [
  {
    id: 'lamp', x: 20, y: 66, w: 18,
    ru: { name: 'Настольная лампа', note: 'Зелёный абажур. Лампа не включается.' },
    en: { name: 'Desk lamp', note: 'A green shade. The lamp will not turn on.' }
  },
  {
    id: 'brass-key', x: 52, y: 78, w: 18,
    ru: { name: 'Латунный ключ', note: 'На головке выбита цифра 13. Бородка стёрта: им пользовались часто.' },
    en: { name: 'Brass key', note: 'The number 13 is stamped on the bow. The bit is worn: it was used often.' }
  },
  {
    id: 'clock', x: 82, y: 22, w: 16,
    ru: { name: 'Остановившиеся часы', note: 'Стрелки замерли без пяти полночь. Маятник не качается.' },
    en: { name: 'Stopped clock', note: 'The hands stopped at five to midnight. The pendulum is still.' }
  }
]

const text = {
  ru: {
    hint: 'Один из этих предметов указывает на тайник старого журнала. Осмотрите комнату, возьмите предмет и приложите его к стене.',
    take: 'Взять в руки',
    drop: 'Положить обратно',
    holding: 'В руках',
    nothing: 'Ничего',
    cabinet: 'Приложить к тайнику',
    empty: 'Сначала возьмите что-нибудь в руки.',
    wall: 'Панель в стене'
  },
  en: {
    hint: 'One of these objects points to the hiding place of the old guestbook. Search the room, pick one up and try it on the wall.',
    take: 'Pick up',
    drop: 'Put back',
    holding: 'Holding',
    nothing: 'Nothing',
    cabinet: 'Try it on the hiding place',
    empty: 'Pick something up first.',
    wall: 'Wall panel'
  }
}

function Art({ id }: { id: string }) {
  if (id === 'lamp') {
    return (
      <svg viewBox="0 0 60 70" aria-hidden="true">
        <path d="M14 30L22 8h16l8 22z" fill="#2f5a46" stroke="#1b3328" />
        <rect x="28" y="30" width="4" height="26" fill="#8a7650" />
        <ellipse cx="30" cy="60" rx="14" ry="4" fill="#5b4630" />
      </svg>
    )
  }
  if (id === 'clock') {
    return (
      <svg viewBox="0 0 60 60" aria-hidden="true">
        <circle cx="30" cy="30" r="26" fill="#cbbfa6" stroke="#5b4630" strokeWidth="4" />
        <path d="M30 30V12M30 30L16 38" stroke="#2a1d0e" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="30" cy="30" r="2.4" fill="#2a1d0e" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 70 30" aria-hidden="true">
      <circle cx="11" cy="15" r="9" fill="none" stroke="#b99a65" strokeWidth="5" />
      <rect x="20" y="13" width="44" height="4" fill="#b99a65" />
      <rect x="52" y="17" width="5" height="8" fill="#b99a65" />
      <rect x="60" y="17" width="4" height="6" fill="#b99a65" />
      <text x="11" y="19" textAnchor="middle" fontSize="9" fill="#2a1d0e" fontFamily="Georgia, serif" fontWeight="700">13</text>
    </svg>
  )
}

export default function StudyRoom({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [look, setLook] = useState<Thing['id'] | null>(null)
  const [held, setHeld] = useState<Thing['id'] | null>(null)
  const [note, setNote] = useState('')
  const done = result === 'success'
  const current = THINGS.find(item => item.id === look) ?? null
  const heldThing = THINGS.find(item => item.id === held) ?? null

  const tryWall = () => {
    if (done || busy) return
    if (!held) {
      audio.play('deny')
      setNote(t.empty)
      return
    }
    audio.knock('hollow')
    setNote('')
    onSubmit(held)
  }

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className="mg-scene mg-study">
        <div className="mg-study-wall" />
        <div className="mg-study-floor" />
        <div className="mg-desk-top" />

        <button
          className={`mg-cabinet ${result === 'wrong' ? 'wrong' : ''} ${done ? 'open' : ''}`}
          onClick={tryWall}
          aria-label={t.wall}
        >
          <span className="mg-keyhole" />
        </button>

        {THINGS.map(item => (
          <button
            key={item.id}
            className={`mg-thing ${look === item.id ? 'look' : ''} ${held === item.id ? 'held' : ''}`}
            style={{ left: `${item.x}%`, top: `${item.y}%`, width: `${item.w}%` }}
            onClick={() => {
              audio.play('tap')
              setLook(item.id)
              setNote('')
            }}
            aria-label={lang === 'ru' ? item.ru.name : item.en.name}
            disabled={done}
          >
            <Art id={item.id} />
          </button>
        ))}
      </div>

      {!done && (
        <div className="mg-info">
          {current ? (
            <>
              <b>{lang === 'ru' ? current.ru.name : current.en.name}</b>
              <p>{lang === 'ru' ? current.ru.note : current.en.note}</p>
              <button
                className={`mg-chip ${held === current.id ? 'on' : ''}`}
                onClick={() => {
                  audio.play('tap')
                  onResetResult()
                  setHeld(held === current.id ? null : current.id)
                }}
              >
                {held === current.id ? t.drop : t.take}
              </button>
            </>
          ) : (
            <p>{t.cabinet}…</p>
          )}
          <span className="mg-count">
            {t.holding}: {heldThing ? (lang === 'ru' ? heldThing.ru.name : heldThing.en.name) : t.nothing}
          </span>
          {note && <p className="mg-warn">{note}</p>}
        </div>
      )}

      <MiniFooter
        lang={lang}
        busy={busy}
        result={result}
        message={message}
        canSubmit={false}
        submitLabel=""
        hideSubmit
        onSubmit={() => undefined}
        onClose={onClose}
      />
    </div>
  )
}

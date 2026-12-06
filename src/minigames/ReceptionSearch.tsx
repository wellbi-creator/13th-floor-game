import { useState } from 'react'
import type { PointerEvent } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 1 · inspect-reception
 * Стойка регистрации в темноте: водите пальцем, чтобы светить фонарём,
 * рассматривайте предметы и отметьте три подозрительных.
 * Ответ серверу: 'key|ledger|photo' (в фиксированном порядке, как и раньше).
 */

type Copy = { name: string; note: string }
type Item = { id: string; x: number; y: number; w: number; ru: Copy; en: Copy }

const ITEMS: Item[] = [
  {
    id: 'ledger', x: 22, y: 64, w: 28,
    ru: { name: 'Журнал регистрации', note: 'Одна страница вырвана. Край бумаги выглядит свежим.' },
    en: { name: 'Guest registry', note: 'One page has been torn out. The paper edge looks fresh.' }
  },
  {
    id: 'cup', x: 48, y: 50, w: 15,
    ru: { name: 'Чашка кофе', note: 'Обычная чашка. Кофе давно остыл.' },
    en: { name: 'Coffee cup', note: 'An ordinary cup. The coffee went cold long ago.' }
  },
  {
    id: 'key', x: 66, y: 76, w: 24,
    ru: { name: 'Ключ', note: 'Латунный ключ. На бирке нет номера комнаты.' },
    en: { name: 'Key', note: 'A brass key. The tag has no room number.' }
  },
  {
    id: 'photo', x: 82, y: 55, w: 17,
    ru: { name: 'Фотография', note: 'Снимок пустого коридора. Кто-то положил его так, чтобы вы заметили.' },
    en: { name: 'Photograph', note: 'A photograph of an empty corridor. Someone placed it where you would notice.' }
  },
  {
    id: 'pen', x: 38, y: 83, w: 22,
    ru: { name: 'Ручка', note: 'Обычная ручка. Пишет.' },
    en: { name: 'Pen', note: 'An ordinary pen. It still writes.' }
  }
]

const text = {
  ru: {
    hint: 'Проведите пальцем по стойке, чтобы посветить. Коснитесь предмета, чтобы рассмотреть его.',
    mark: 'Отметить как подозрительное',
    unmark: 'Снять отметку',
    full: 'Уже отмечено три предмета. Снимите одну отметку.',
    count: 'Отмечено',
    submit: 'Записать улики',
    lamp: 'Лампа не горит'
  },
  en: {
    hint: 'Drag across the desk to shine the light. Tap an object to examine it.',
    mark: 'Mark as suspicious',
    unmark: 'Remove mark',
    full: 'Three objects are already marked. Remove one mark first.',
    count: 'Marked',
    submit: 'Record the clues',
    lamp: 'The lamp is dead'
  }
}

function ItemArt({ id }: { id: string }) {
  switch (id) {
    case 'ledger':
      return (
        <svg viewBox="0 0 80 56" aria-hidden="true">
          <rect x="4" y="6" width="72" height="44" rx="3" fill="#4a2f22" stroke="#2a1a12" />
          <rect x="9" y="10" width="62" height="36" fill="#cbbfa6" />
          <path d="M40 10V46" stroke="#8a7a60" />
          <path d="M14 18H34M14 24H34M14 30H30M46 18H62M46 24H60" stroke="#7a6a50" strokeWidth="1.5" />
          <path d="M66 10l5 6-5 4 5 6-5 4 5 6-5 4 5 6V10z" fill="#14100c" />
        </svg>
      )
    case 'key':
      return (
        <svg viewBox="0 0 80 40" aria-hidden="true">
          <circle cx="14" cy="16" r="10" fill="none" stroke="#b99a65" strokeWidth="5" />
          <rect x="24" y="14" width="46" height="5" fill="#b99a65" />
          <rect x="58" y="19" width="5" height="9" fill="#b99a65" />
          <rect x="66" y="19" width="4" height="7" fill="#b99a65" />
          <path d="M8 26l-3 4" stroke="#8a7a60" />
          <rect x="1" y="29" width="18" height="10" rx="1" fill="#b8a98a" />
        </svg>
      )
    case 'photo':
      return (
        <svg viewBox="0 0 70 56" aria-hidden="true">
          <rect x="2" y="2" width="66" height="52" fill="#3a2a1c" stroke="#b99a65" />
          <rect x="7" y="7" width="56" height="42" fill="#111" />
          <path d="M7 7l21 15M63 7L42 22M7 49l21-15M63 49L42 34" stroke="#6a6254" />
          <rect x="28" y="22" width="14" height="12" fill="#1c1a17" stroke="#6a6254" />
        </svg>
      )
    case 'cup':
      return (
        <svg viewBox="0 0 60 50" aria-hidden="true">
          <ellipse cx="26" cy="46" rx="22" ry="4" fill="#cfc6b2" />
          <path d="M10 18h32v14q0 12-16 12T10 32z" fill="#d9d0bd" />
          <path d="M42 22q12 0 10 10-2 6-10 4" fill="none" stroke="#d9d0bd" strokeWidth="3" />
          <ellipse cx="26" cy="18" rx="16" ry="4" fill="#3a2418" />
          <path d="M20 12q-3-4 0-8M30 12q-3-4 0-8" stroke="#8c8678" fill="none" opacity=".6" />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 80 20" aria-hidden="true">
          <rect x="2" y="7" width="64" height="6" rx="3" fill="#20242a" />
          <path d="M66 7l12 3-12 3z" fill="#b99a65" />
          <rect x="30" y="5" width="3" height="10" fill="#b99a65" />
        </svg>
      )
  }
}

export default function ReceptionSearch({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [light, setLight] = useState({ x: '50%', y: '55%' })
  const [selected, setSelected] = useState<string | null>(null)
  const [marked, setMarked] = useState<string[]>([])
  const [full, setFull] = useState(false)

  const moveLight = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    setLight({ x: `${event.clientX - rect.left}px`, y: `${event.clientY - rect.top}px` })
  }

  const inspect = (id: string) => {
    audio.play('tap')
    setSelected(id)
    setFull(false)
  }

  const toggleMark = (id: string) => {
    onResetResult()
    if (marked.includes(id)) {
      audio.play('tap')
      setMarked(marked.filter(item => item !== id))
      setFull(false)
      return
    }
    if (marked.length >= 3) {
      audio.play('deny')
      setFull(true)
      return
    }
    audio.play('tap')
    setMarked([...marked, id])
  }

  const current = ITEMS.find(item => item.id === selected) ?? null
  const done = result === 'success'

  return (
    <div className="minigame mg">
      <div
        className="mg-scene mg-reception"
        onPointerDown={moveLight}
        onPointerMove={moveLight}
      >
        <div className="mg-wall" />
        <div className="mg-lamp-dead" title={t.lamp} />
        <div className="mg-desk" />

        {ITEMS.map(item => (
          <button
            key={item.id}
            className="mg-item"
            style={{ left: `${item.x}%`, top: `${item.y}%`, width: `${item.w}%` }}
            onClick={() => inspect(item.id)}
            aria-label={lang === 'ru' ? item.ru.name : item.en.name}
            disabled={done}
          >
            <ItemArt id={item.id} />
          </button>
        ))}

        <div
          className="mg-dark"
          style={{
            background: `radial-gradient(circle 96px at ${light.x} ${light.y}, rgba(0,0,0,0) 0%, rgba(0,0,0,.4) 55%, rgba(0,0,0,.94) 100%)`
          }}
        />

        {ITEMS.map(item => {
          const isMarked = marked.includes(item.id)
          const isSelected = selected === item.id
          if (!isMarked && !isSelected) return null
          return (
            <span
              key={item.id}
              className={`mg-ring ${isMarked ? 'marked' : 'picked'}`}
              style={{ left: `${item.x}%`, top: `${item.y}%` }}
            />
          )
        })}
      </div>

      {!done && (
        <div className="mg-info">
          {current ? (
            <>
              <b>{lang === 'ru' ? current.ru.name : current.en.name}</b>
              <p>{lang === 'ru' ? current.ru.note : current.en.note}</p>
              <button
                className={`mg-chip ${marked.includes(current.id) ? 'on' : ''}`}
                onClick={() => toggleMark(current.id)}
              >
                {marked.includes(current.id) ? t.unmark : t.mark}
              </button>
            </>
          ) : (
            <p>{t.hint}</p>
          )}
          {full && <p className="mg-warn">{t.full}</p>}
          <span className="mg-count">{t.count}: {marked.length}/3</span>
        </div>
      )}

      <MiniFooter
        lang={lang}
        busy={busy}
        result={result}
        message={message}
        canSubmit={marked.length === 3}
        submitLabel={t.submit}
        onSubmit={() =>
          onSubmit(['key', 'ledger', 'photo'].filter(id => marked.includes(id)).join('|'))
        }
        onClose={onClose}
      />
    </div>
  )
}

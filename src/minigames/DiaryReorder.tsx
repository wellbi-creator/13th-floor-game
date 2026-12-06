import { useState } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 6 · rebuild-yesterdays-entry
 * Три вырванные страницы дневника. Переставляйте их стрелками, пока события не встанут по порядку.
 * Ответ серверу: 'ENTERED,LOCKED,EXITED'.
 */

type Id = 'ENTERED' | 'LOCKED' | 'EXITED'

const COPY: Record<Id, { ru: string; en: string }> = {
  ENTERED: { ru: 'Гость вошёл в комнату', en: 'The guest entered the room' },
  LOCKED: { ru: 'Дверь оказалась заперта', en: 'The door was locked' },
  EXITED: { ru: 'Гость вышел из комнаты', en: 'The guest exited the room' }
}

const text = {
  ru: {
    hint: 'Страницы дневника перепутаны. Расставьте события так, как они происходили. Стрелки переставляют страницу вверх или вниз.',
    up: 'Выше',
    down: 'Ниже',
    submit: 'Вклеить страницы'
  },
  en: {
    hint: 'The diary pages are out of order. Arrange the events as they happened. The arrows move a page up or down.',
    up: 'Move up',
    down: 'Move down',
    submit: 'Glue the pages'
  }
}

function Sketch({ id }: { id: Id }) {
  return (
    <svg viewBox="0 0 72 54" aria-hidden="true">
      <rect x="1" y="1" width="70" height="52" fill="#d8cdb3" stroke="#8a7a5a" />
      {id === 'ENTERED' && (
        <>
          <rect x="24" y="8" width="26" height="42" fill="#2a1d13" />
          <path d="M24 8l-10 4v38l10 0z" fill="#4a3624" />
          <circle cx="40" cy="22" r="4" fill="#cbbfa6" />
          <path d="M34 50V30h12v20z" fill="#cbbfa6" />
          <path d="M6 30h12M14 26l4 4-4 4" stroke="#8a3a36" strokeWidth="1.6" fill="none" />
        </>
      )}
      {id === 'LOCKED' && (
        <>
          <rect x="22" y="8" width="28" height="42" fill="#4a3624" stroke="#2a1d13" />
          <rect x="30" y="26" width="12" height="10" fill="#8a7650" />
          <path d="M32 26v-4a4 4 0 0 1 8 0v4" stroke="#8a7650" strokeWidth="2" fill="none" />
        </>
      )}
      {id === 'EXITED' && (
        <>
          <rect x="8" y="8" width="26" height="42" fill="#2a1d13" />
          <path d="M34 8l10 4v38l-10 0z" fill="#4a3624" />
          <circle cx="56" cy="22" r="4" fill="#cbbfa6" />
          <path d="M50 50V30h12v20z" fill="#cbbfa6" />
          <path d="M40 40h-8M36 36l-4 4 4 4" stroke="#8a3a36" strokeWidth="1.6" fill="none" />
        </>
      )}
    </svg>
  )
}

export default function DiaryReorder({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [order, setOrder] = useState<Id[]>(['EXITED', 'ENTERED', 'LOCKED'])
  const done = result === 'success'

  const move = (index: number, delta: number) => {
    const target = index + delta
    if (target < 0 || target >= order.length || done || busy) return
    audio.play('creak')
    onResetResult()
    const next = [...order]
    ;[next[index], next[target]] = [next[target], next[index]]
    setOrder(next)
  }

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className="mg-pages">
        {order.map((id, index) => (
          <div className="mg-page" key={id}>
            <span className="mg-pagenum">{index + 1}</span>
            <div className="mg-sketch"><Sketch id={id} /></div>
            <span className="mg-pagetext">{lang === 'ru' ? COPY[id].ru : COPY[id].en}</span>
            <div className="mg-movers">
              <button onClick={() => move(index, -1)} disabled={index === 0 || done} aria-label={t.up}>▲</button>
              <button onClick={() => move(index, 1)} disabled={index === order.length - 1 || done} aria-label={t.down}>▼</button>
            </div>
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
        onSubmit={() => onSubmit(order.join(','))}
        onClose={onClose}
      />
    </div>
  )
}

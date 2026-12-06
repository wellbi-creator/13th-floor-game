import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 3 · read-tomorrows-entry
 * Дневник ночной смены на нескольких страницах. Перелистывайте и подчеркните запись,
 * которая не могла быть написана сегодня. Ответ серверу: id записи ('tomorrow' верный).
 */

type Entry = { id: string; ru: string; en: string }

const PAGES: Entry[][] = [
  [
    { id: 'f1', ru: '22:40 — Лифт остановился на втором этаже.', en: '10:40 PM — The elevator stopped on the second floor.' },
    { id: 'today', ru: '23:10 — Гость попросил одеяло.', en: '11:10 PM — Guest asked for a blanket.' },
    { id: 'f2', ru: '23:25 — Свет в коридоре мигает уже в третий раз.', en: '11:25 PM — The corridor light is flickering for the third time.' }
  ],
  [
    { id: 'yesterday', ru: 'Вчера — Администратор закрыл смену.', en: 'Yesterday — The clerk ended his shift.' },
    { id: 'f3', ru: '23:50 — Ключи от третьего этажа на месте.', en: '11:50 PM — The keys to the third floor are in place.' },
    { id: 'tomorrow', ru: 'Завтра, 08:00 — Я проснулся на несуществующем этаже.', en: 'Tomorrow, 8 AM — I woke up on a nonexistent floor.' }
  ]
]

const text = {
  ru: {
    hint: 'Это дневник ночной смены. Перелистайте страницы и подчеркните запись, которая не могла быть написана сегодня.',
    title: 'Журнал ночной смены',
    page: 'Страница',
    next: 'Дальше',
    prev: 'Назад',
    submit: 'Показать запись'
  },
  en: {
    hint: 'This is the night shift diary. Turn the pages and underline the entry that could not have been written today.',
    title: 'Night shift diary',
    page: 'Page',
    next: 'Next',
    prev: 'Back',
    submit: 'Show the entry'
  }
}

export default function DiaryPages({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [page, setPage] = useState(0)
  const [marked, setMarked] = useState<string | null>(null)
  const swipe = useRef<number | null>(null)
  const done = result === 'success'

  const go = (next: number) => {
    if (next < 0 || next >= PAGES.length || next === page) return
    audio.play('creak')
    setPage(next)
  }

  const onDown = (event: PointerEvent<HTMLDivElement>) => {
    swipe.current = event.clientX
  }

  const onUp = (event: PointerEvent<HTMLDivElement>) => {
    if (swipe.current === null) return
    const dx = event.clientX - swipe.current
    swipe.current = null
    if (dx < -50) go(page + 1)
    else if (dx > 50) go(page - 1)
  }

  const toggle = (id: string) => {
    if (done || busy) return
    audio.play('tap')
    onResetResult()
    setMarked(marked === id ? null : id)
  }

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className="mg-diary" onPointerDown={onDown} onPointerUp={onUp}>
        <h4>{t.title}</h4>
        <div className="mg-diary-page" key={page}>
          {PAGES[page].map(entry => (
            <button
              key={entry.id}
              className={`mg-entry ${marked === entry.id ? 'marked' : ''}`}
              onClick={() => toggle(entry.id)}
            >
              <span>{lang === 'ru' ? entry.ru : entry.en}</span>
            </button>
          ))}
        </div>
        <div className="mg-diary-nav">
          <button className="mg-flip" onClick={() => go(page - 1)} disabled={page === 0} aria-label={t.prev}>
            ‹
          </button>
          <span>{t.page} {page + 1} / {PAGES.length}</span>
          <button
            className="mg-flip"
            onClick={() => go(page + 1)}
            disabled={page === PAGES.length - 1}
            aria-label={t.next}
          >
            ›
          </button>
        </div>
      </div>

      <MiniFooter
        lang={lang}
        busy={busy}
        result={result}
        message={message}
        canSubmit={marked !== null}
        submitLabel={t.submit}
        onSubmit={() => marked && onSubmit(marked)}
        onClose={onClose}
      />
    </div>
  )
}

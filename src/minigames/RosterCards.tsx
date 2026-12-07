import { useState } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 8 · inspect-staff-roster
 * Карточки сотрудников ночной смены приколоты к доске. Переворачивайте их и читайте оборот,
 * затем найдите ту, что принадлежит вам. Ответ серверу: 'GUARD', 'PLAYER' или 'CLEANER'.
 */

type Card = {
  id: string
  ru: { name: string; role: string; back: string }
  en: { name: string; role: string; back: string }
}

const CARDS: Card[] = [
  {
    id: 'GUARD',
    ru: { name: 'Иван Петров', role: 'охранник', back: 'Смена с 20:00. Каждое утро сдаёт ключи на стойку.' },
    en: { name: 'Ivan Petrov', role: 'security guard', back: 'On duty from 8 PM. Hands his keys to the desk every morning.' }
  },
  {
    id: 'LOADER',
    ru: { name: 'Л. Громов', role: 'носильщик', back: 'Смена с 18:00. Багаж и грузовой лифт.' },
    en: { name: 'L. Gromov', role: 'porter', back: 'On duty from 6 PM. Luggage and the freight elevator.' }
  },
  {
    id: 'PLAYER',
    ru: { name: 'Ваша фамилия', role: 'ночной сотрудник', back: 'Смена: ночь. В графе «ключ» записан ключ без бирки. Подпись похожа на вашу.' },
    en: { name: 'Your surname', role: 'night employee', back: 'Shift: night. The key column lists a key with no tag. The signature looks like yours.' }
  },
  {
    id: 'CLEANER',
    ru: { name: 'Мария Волкова', role: 'уборщица', back: 'Смена с 22:00. Третий и четвёртый этажи.' },
    en: { name: 'Maria Volkova', role: 'cleaner', back: 'On duty from 10 PM. The third and fourth floors.' }
  },
  {
    id: 'COOK',
    ru: { name: 'Т. Щукин', role: 'повар', back: 'Смена с 06:00. Кухня и буфет.' },
    en: { name: 'T. Shchukin', role: 'cook', back: 'On duty from 6 AM. The kitchen and the buffet.' }
  }
]

const text = {
  ru: {
    hint: 'На доске карточки ночной смены. Коснитесь карточки, чтобы перевернуть её. Среди сотрудников есть человек, который не должен здесь работать. Найдите запись с вашим именем.',
    mine: 'Это я',
    submit: 'Это моя запись',
    board: 'Табель ночной смены'
  },
  en: {
    hint: 'Night shift cards are pinned to the board. Tap a card to turn it over. One of the employees should not be working here. Find the entry with your name.',
    mine: 'This is me',
    submit: 'This is my entry',
    board: 'Night shift roster'
  }
}

export default function RosterCards({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [flipped, setFlipped] = useState<string[]>([])
  const [picked, setPicked] = useState<string | null>(null)
  const done = result === 'success'

  const flip = (id: string) => {
    if (done) return
    audio.play('creak')
    setFlipped(old => (old.includes(id) ? old.filter(x => x !== id) : [...old, id]))
  }

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className="mg-board8">
        <h4>{t.board}</h4>
        <div className="mg-cards8">
          {CARDS.map(card => {
            const copy = lang === 'ru' ? card.ru : card.en
            const back = flipped.includes(card.id)
            return (
              <div key={card.id} className={`mg-card8 ${back ? 'back' : ''} ${picked === card.id ? 'sel' : ''}`}>
                <span className="mg-pin" />
                <button className="mg-card8-body" onClick={() => flip(card.id)} disabled={done}>
                  {back ? (
                    <span className="mg-card8-back">{copy.back}</span>
                  ) : (
                    <>
                      <b>{copy.name}</b>
                      <em>{copy.role}</em>
                    </>
                  )}
                </button>
                <button
                  className="mg-card8-mine"
                  onClick={() => {
                    if (done) return
                    audio.play('tap')
                    setPicked(card.id)
                    onResetResult()
                  }}
                  disabled={done}
                >
                  {t.mine}
                </button>
              </div>
            )
          })}
        </div>
      </div>

      <MiniFooter
        lang={lang}
        busy={busy}
        result={result}
        message={message}
        canSubmit={picked !== null}
        submitLabel={t.submit}
        onSubmit={() => picked && onSubmit(picked)}
        onClose={onClose}
      />
    </div>
  )
}

import { useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 1 · talk-to-clerk
 * Лупа над биркой ключа: чтобы заметить, чего на ней нет, нужно рассмотреть место
 * для номера. Затем открывается разговор с администратором.
 * Ответ серверу: id выбранной реплики ('reflection' — верный).
 */

const ASK = [
  { id: 'weather', ru: 'Какая сегодня погода?', en: 'What is the weather?' },
  { id: 'reflection', ru: 'Почему на бирке нет номера комнаты?', en: 'Why is there no room number on the tag?' },
  { id: 'dinner', ru: 'Что было на ужин?', en: 'What was served for dinner?' }
]

const text = {
  ru: {
    hint: 'Проведите лупой по бирке и рассмотрите её внимательно.',
    seen: 'Вы заметили то, что не сходится.',
    clerk: '— Я же уже выдавал вам ключ. Что-то не так?',
    wrong: '— Не думаю, что это важно.',
    submit: 'Спросить',
    tag: 'АВРОРА'
  },
  en: {
    hint: 'Move the magnifier across the tag and look closely.',
    seen: 'You notice what does not add up.',
    clerk: '— I have already given you the key. Is something wrong?',
    wrong: '— I do not think that matters.',
    submit: 'Ask',
    tag: 'AURORA'
  }
}

function Tag({ crisp, label }: { crisp: boolean; label: string }) {
  return (
    <svg viewBox="0 0 220 130" aria-hidden="true">
      <defs>
        <linearGradient id={crisp ? 'brass-c' : 'brass-b'} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d7bc87" />
          <stop offset="1" stopColor="#8a6a3c" />
        </linearGradient>
      </defs>
      <path
        d="M20 10H170Q205 10 205 45V85Q205 120 170 120H20Q8 120 8 108V22Q8 10 20 10Z"
        fill={`url(#${crisp ? 'brass-c' : 'brass-b'})`}
        stroke="#4a3822"
        strokeWidth="2"
      />
      <circle cx="32" cy="65" r="9" fill="#0c0a08" />
      <text x="118" y="38" textAnchor="middle" fontSize="17" letterSpacing="4" fill="#3a2a16" fontFamily="Georgia, serif">
        {label}
      </text>
      <rect x="74" y="58" width="100" height="40" fill="none" stroke="#3a2a16" strokeWidth="2" />
      {crisp ? (
        <>
          <text x="82" y="85" fontSize="20" fill="#3a2a16" fontFamily="Georgia, serif">№</text>
          <path d="M104 66l30 26M118 64l34 30M136 62l30 28M96 72l24 22" stroke="#5a4528" strokeWidth="1.4" />
          <path d="M146 80h20" stroke="#3a2a16" strokeWidth="2.4" />
        </>
      ) : (
        <rect x="80" y="64" width="88" height="28" fill="#6a5535" opacity=".5" />
      )}
    </svg>
  )
}

export default function ClerkTag({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [lens, setLens] = useState<{ x: number; y: number; px: number; py: number } | null>(null)
  const [seen, setSeen] = useState(false)
  const [choice, setChoice] = useState<string | null>(null)

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const px = event.clientX - rect.left
    const py = event.clientY - rect.top
    const x = (px / rect.width) * 100
    const y = (py / rect.height) * 100
    setLens({ x, y, px, py })
    if (!seen && x > 38 && x < 71 && y > 47 && y < 64) {
      setSeen(true)
      audio.play('creak')
    }
  }

  const mask = lens
    ? `radial-gradient(circle 62px at ${lens.px}px ${lens.py}px, #000 0, #000 88%, transparent 100%)`
    : 'none'
  const crispStyle: CSSProperties = lens
    ? { WebkitMaskImage: mask, maskImage: mask }
    : { opacity: 0 }

  return (
    <div className="minigame mg">
      <div className="mg-scene mg-clerk" onPointerDown={move} onPointerMove={move}>
        <svg className="mg-clerk-figure" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <path d="M60 300C70 200 130 170 200 170S330 200 340 300Z" fill="#14110e" />
          <circle cx="200" cy="112" r="46" fill="#171310" />
          <path d="M150 90Q200 40 250 90L250 100Q200 78 150 100Z" fill="#0e0c0a" />
        </svg>
        <div className="mg-chain" />
        <div className="mg-tag mg-tag-base"><Tag crisp={false} label={t.tag} /></div>
        <div className="mg-tag mg-tag-crisp" style={crispStyle}><Tag crisp label={t.tag} /></div>
        {lens && (
          <span className="mg-lens" style={{ left: lens.px, top: lens.py }} />
        )}
      </div>

      <div className="mg-info">
        <p>{seen ? t.seen : t.hint}</p>
        {seen && <p className="mg-quote">{t.clerk}</p>}
        {result === 'wrong' && <p className="mg-quote mg-cold">{t.wrong}</p>}
      </div>

      {result !== 'success' && (
        <div className={`mini-options ${seen ? '' : 'mg-hidden'}`}>
          {ASK.map((option, index) => (
            <button
              key={option.id}
              className={`mini-option ${choice === option.id ? 'selected' : ''}`}
              tabIndex={seen ? 0 : -1}
              onClick={() => {
                audio.play('tap')
                setChoice(option.id)
                onResetResult()
              }}
            >
              <span className="mini-number">{String(index + 1).padStart(2, '0')}</span>
              <span>{lang === 'ru' ? option.ru : option.en}</span>
            </button>
          ))}
        </div>
      )}

      <MiniFooter
        lang={lang}
        busy={busy}
        result={result}
        message={message}
        canSubmit={seen && choice !== null}
        submitLabel={t.submit}
        onSubmit={() => choice && onSubmit(choice)}
        onClose={onClose}
      />
    </div>
  )
}

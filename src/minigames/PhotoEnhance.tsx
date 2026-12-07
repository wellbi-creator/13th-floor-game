import { useState } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 7 · identify-the-observer
 * Старый архивный снимок комнаты наблюдения. Повышайте резкость, пока не проступят детали человека.
 * Ответ серверу: 'GUARD', 'CLERK' или 'PLAYER'.
 */

const CHOICES = [
  { id: 'GUARD', ru: 'Ночной охранник', en: 'The night guard' },
  { id: 'CLERK', ru: 'Администратор отеля', en: 'The hotel clerk' },
  { id: 'PLAYER', ru: 'Вы сами', en: 'You' }
]

const text = {
  ru: {
    hint: 'На снимке из архива есть человек, которого не должно быть в комнате наблюдения. Снимок размыт: поднимите резкость и рассмотрите его.',
    sharp: 'Резкость',
    blurry: 'Снимок слишком размыт.',
    silhouette: 'Виден силуэт человека. Лица и одежды не разобрать.',
    detail: 'В руке у него ключ без бирки.',
    who: 'Кто это?',
    submit: 'Это он'
  },
  en: {
    hint: 'An archive photograph shows someone who should not be in the observation room. The picture is blurred: raise the sharpness and look closely.',
    sharp: 'Sharpness',
    blurry: 'The photograph is too blurred.',
    silhouette: 'A silhouette of a person. Face and clothes cannot be made out.',
    detail: 'He holds a key with no tag.',
    who: 'Who is it?',
    submit: 'It is him'
  }
}

export default function PhotoEnhance({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [sharp, setSharp] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const done = result === 'success'
  const blur = Math.max(0, (100 - sharp) / 9)
  const detail = Math.max(0, Math.min(1, (sharp - 60) / 25))
  const caption = sharp < 35 ? t.blurry : sharp < 70 ? t.silhouette : t.detail

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className="mg-snapshot">
        <svg viewBox="0 0 320 210" style={{ filter: `blur(${blur.toFixed(1)}px) sepia(.55) contrast(${1 + sharp / 220})` }} aria-hidden="true">
          <rect width="320" height="210" fill="#1b1612" />
          <rect x="10" y="30" width="110" height="64" fill="#0d0b09" stroke="#4a3e2e" strokeWidth="3" />
          <rect x="130" y="30" width="110" height="64" fill="#0d0b09" stroke="#4a3e2e" strokeWidth="3" />
          <rect x="250" y="30" width="60" height="64" fill="#0d0b09" stroke="#4a3e2e" strokeWidth="3" />
          <path d="M0 150H320V210H0Z" fill="#2a2018" />
          <rect x="20" y="120" width="130" height="36" fill="#3a2d20" />
          <circle cx="232" cy="82" r="14" fill="#cbbfa6" />
          <path d="M200 190c0-42 12-66 32-66s32 24 32 66z" fill="#cbbfa6" />
        </svg>
        <svg
          className="mg-snapdetail"
          viewBox="0 0 320 210"
          style={{ opacity: detail }}
          aria-hidden="true"
        >
          <path d="M214 126l18 14 18-14" stroke="#4a3e2e" strokeWidth="2.4" fill="none" />
          <circle cx="226" cy="76" r="1.8" fill="#2a2016" />
          <circle cx="238" cy="76" r="1.8" fill="#2a2016" />
          <circle cx="270" cy="150" r="5.5" fill="none" stroke="#b99a65" strokeWidth="2.4" />
          <path d="M275 152l16 8" stroke="#b99a65" strokeWidth="2.4" />
          <rect x="262" y="154" width="10" height="7" fill="#d8cdb3" stroke="#6a5a40" strokeWidth=".8" />
        </svg>
        <span className="mg-snapstamp">ARCHIVE 1927</span>
      </div>

      <div className="mg-lampbar">
        <span>{t.sharp}</span>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={sharp}
          onChange={(event: { target: { value: string } }) => setSharp(Number(event.target.value))}
          aria-label={t.sharp}
          disabled={done}
        />
      </div>
      <p className="mg-note">{caption}</p>

      {sharp >= 70 && !done && (
        <>
          <p className="mg-lead">{t.who}</p>
          <div className="mini-options">
            {CHOICES.map((choice, index) => (
              <button
                key={choice.id}
                className={`mini-option ${picked === choice.id ? 'selected' : ''}`}
                onClick={() => {
                  audio.play('tap')
                  setPicked(choice.id)
                  onResetResult()
                }}
              >
                <span className="mini-number">{String(index + 1).padStart(2, '0')}</span>
                <span>{lang === 'ru' ? choice.ru : choice.en}</span>
              </button>
            ))}
          </div>
        </>
      )}

      <MiniFooter
        lang={lang}
        busy={busy}
        result={result}
        message={message}
        canSubmit={sharp >= 70 && picked !== null}
        submitLabel={t.submit}
        onSubmit={() => picked && onSubmit(picked)}
        onClose={onClose}
      />
    </div>
  )
}

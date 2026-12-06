import { useEffect, useState } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 5 · restore-archive-recording
 * Фрагменты записи разбросаны по частотам. Настройте приёмник так, чтобы помехи исчезли,
 * соберите все три фрагмента и сложите их в правильном порядке.
 * Ответ серверу: 'FIRST,SECOND,THIRD'.
 */

type Fragment = { id: 'FIRST' | 'SECOND' | 'THIRD'; freq: number; ru: string; en: string }

const FRAGMENTS: Fragment[] = [
  { id: 'THIRD', freq: 89.5, ru: '«…иначе он всё вспомнит».', en: '"…or he will remember everything."' },
  { id: 'FIRST', freq: 97.3, ru: '«Если он снова доберётся до тринадцатого этажа…»', en: '"If he reaches the thirteenth floor again…"' },
  { id: 'SECOND', freq: 104.1, ru: '«…не позволяйте ему открыть архив…»', en: '"…do not let him open the archive…"' }
]

const MIN = 86
const MAX = 108
const LOCK = 0.3
const REACH = 1.4
const GLYPHS = '▒░▓#%&@'

const text = {
  ru: {
    hint: 'Запись размагничена: её куски прячутся на разных частотах. Крутите настройку, пока помехи не исчезнут. Если звук выключен, следите за текстом.',
    found: 'Найдено',
    order: 'Сложите фрагменты в порядке, в котором они звучали в записи.',
    reset: 'Сбросить порядок',
    submit: 'Склеить запись',
    left: 'Ниже',
    right: 'Выше',
    mhz: 'МГц'
  },
  en: {
    hint: 'The recording is damaged: its pieces hide on different frequencies. Turn the tuner until the noise clears. If sound is off, watch the text.',
    found: 'Found',
    order: 'Put the fragments in the order they were spoken in the recording.',
    reset: 'Reset order',
    submit: 'Splice the recording',
    left: 'Lower',
    right: 'Higher',
    mhz: 'MHz'
  }
}

const rand = (n: number) => Math.floor(Math.random() * n)

function garble(source: string, clarity: number) {
  const keep = Math.pow(clarity, 1.6)
  return source
    .split('')
    .map(ch => (ch === ' ' || Math.random() < keep ? ch : GLYPHS[rand(GLYPHS.length)]))
    .join('')
}

export default function RadioTuner({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [freq, setFreq] = useState(92.0)
  const [found, setFound] = useState<Fragment['id'][]>([])
  const [order, setOrder] = useState<Fragment['id'][]>([])
  const [, setTick] = useState(0)
  const done = result === 'success'
  const complete = found.length === FRAGMENTS.length

  const nearest = FRAGMENTS.reduce((best, item) =>
    Math.abs(item.freq - freq) < Math.abs(best.freq - freq) ? item : best
  )
  const distance = Math.abs(nearest.freq - freq)
  const clarity = Math.max(0, Math.min(1, 1 - distance / REACH))

  // помехи: старт при открытии, остановка при уходе
  useEffect(() => {
    audio.startStatic()
    const id = window.setInterval(() => setTick(n => n + 1), 140)
    return () => {
      window.clearInterval(id)
      audio.stopStatic()
    }
  }, [])

  useEffect(() => {
    audio.setStatic(complete ? 0 : 1 - clarity * 0.9)
  }, [clarity, complete])

  // захват фрагмента
  useEffect(() => {
    if (distance <= LOCK && !found.includes(nearest.id)) {
      audio.play('ding')
      setFound(old => [...old, nearest.id])
    }
  }, [distance, nearest.id, found])

  const live = distance <= REACH
    ? garble(lang === 'ru' ? nearest.ru : nearest.en, clarity)
    : Array.from({ length: 30 }, () => GLYPHS[rand(GLYPHS.length)]).join('')

  const nudge = (delta: number) => {
    audio.play('tap')
    setFreq(old => Math.round(Math.max(MIN, Math.min(MAX, old + delta)) * 10) / 10)
  }

  const chosen = (id: Fragment['id']) => order.indexOf(id)

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className="mg-radio">
        <div className="mg-radio-display" aria-live="off">
          <span className="mg-radio-freq">{freq.toFixed(1)} {t.mhz}</span>
          <p className={distance <= LOCK ? 'locked' : ''}>{live}</p>
        </div>

        <div className="mg-tuner">
          <button className="mg-nudge" onClick={() => nudge(-0.1)} aria-label={t.left}>◀</button>
          <input
            type="range"
            min={MIN}
            max={MAX}
            step={0.1}
            value={freq}
            onChange={(event: { target: { value: string } }) => setFreq(Math.round(Number(event.target.value) * 10) / 10)}
            aria-label="frequency"
            disabled={done}
          />
          <button className="mg-nudge" onClick={() => nudge(0.1)} aria-label={t.right}>▶</button>
        </div>
        <div className="mg-scale" aria-hidden="true">
          {[88, 92, 96, 100, 104, 108].map(n => (
            <span key={n}>{n}</span>
          ))}
        </div>
      </div>

      <p className="mg-count">{t.found}: {found.length}/{FRAGMENTS.length}</p>

      {complete && !done && (
        <>
          <p className="mg-lead">{t.order}</p>
          <div className="mini-options">
            {found.map(id => {
              const fragment = FRAGMENTS.find(item => item.id === id)!
              const position = chosen(id)
              return (
                <button
                  key={id}
                  className={`mini-option ${position >= 0 ? 'selected' : ''}`}
                  onClick={() => {
                    if (position >= 0) return
                    audio.play('tap')
                    onResetResult()
                    setOrder([...order, id])
                  }}
                >
                  <span className="mini-number">{position >= 0 ? position + 1 : '··'}</span>
                  <span>{lang === 'ru' ? fragment.ru : fragment.en}</span>
                </button>
              )
            })}
          </div>
          {order.length > 0 && (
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
        </>
      )}

      <MiniFooter
        lang={lang}
        busy={busy}
        result={result}
        message={message}
        canSubmit={complete && order.length === FRAGMENTS.length}
        submitLabel={t.submit}
        onSubmit={() => onSubmit(order.join(','))}
        onClose={onClose}
      />
    </div>
  )
}

import { useEffect, useState } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 6 · inspect-shifting-numbers
 * Номера на табличках дверей и их отражения в полу. Почти все отражения «плывут» и меняют цифры.
 * Найдите номер, который не меняется. Ответ серверу: номер таблички ('0606' верный).
 */

const PLATES = ['0412', '0818', '0606', '0913', '0501']
const STABLE = '0606'

const text = {
  ru: {
    hint: 'Сравните таблички на дверях с их отражениями в полу. Присмотритесь, какие отражения меняются. Найдите номер, который не меняется, и коснитесь его.',
    plate: 'Табличка',
    mirror: 'Отражение',
    submit: 'Это этот номер'
  },
  en: {
    hint: 'Compare the door plates with their reflections in the floor. Watch which reflections change. Find the number that never changes and tap it.',
    plate: 'Plate',
    mirror: 'Reflection',
    submit: 'This is the number'
  }
}

function shifted(plate: string): string {
  const digits = plate.split('')
  let result = plate
  while (result === plate) {
    const next = [...digits]
    const count = 1 + Math.floor(Math.random() * 2)
    for (let i = 0; i < count; i++) {
      next[Math.floor(Math.random() * 4)] = String(Math.floor(Math.random() * 10))
    }
    result = next.join('')
  }
  return result
}

export default function ShiftingNumbers({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [reflections, setReflections] = useState<string[]>(PLATES.map(p => (p === STABLE ? p : shifted(p))))
  const [picked, setPicked] = useState<string | null>(null)
  const done = result === 'success'

  useEffect(() => {
    const id = window.setInterval(() => {
      setReflections(PLATES.map(p => (p === STABLE ? p : shifted(p))))
    }, 900)
    return () => window.clearInterval(id)
  }, [])

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className="mg-doors6">
        <div className="mg-doors6-head">
          <span>{t.plate}</span>
          <span>{t.mirror}</span>
        </div>
        {PLATES.map((plate, i) => (
          <button
            key={plate}
            className={`mg-row6 ${picked === plate ? 'sel' : ''}`}
            onClick={() => {
              if (done) return
              audio.play('tap')
              setPicked(plate)
              onResetResult()
            }}
            disabled={done}
            aria-label={plate}
          >
            <span className="mg-plate6">{plate}</span>
            <span className="mg-reflect">{reflections[i]}</span>
          </button>
        ))}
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

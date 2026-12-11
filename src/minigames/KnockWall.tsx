import { useState } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 9 · answer-the-keeper
 * Хранитель говорит из-за стены. Ответьте ему стуком: постучите столько раз, каков номер этажа,
 * которого не существует. Ответ серверу: число ударов ('13').
 */

const text = {
  ru: {
    hint: 'Голос за стеной не слышит слов, только стук. Он говорит: «Меня назначили охранять этаж, которого не существует». Ответьте ему: постучите столько раз, каков номер этого этажа.',
    voice: '— …назови его… стуком…',
    count: 'Ударов',
    reset: 'Начать заново',
    submit: 'Ответить хранителю'
  },
  en: {
    hint: 'The voice behind the wall cannot hear words, only knocking. It says: "I was appointed to guard the floor that does not exist." Answer it: knock as many times as the number of that floor.',
    voice: '— …name it… by knocking…',
    count: 'Knocks',
    reset: 'Start over',
    submit: 'Answer the Keeper'
  }
}

export default function KnockWall({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [count, setCount] = useState(0)
  const [rings, setRings] = useState<Array<{ id: number; x: number; y: number }>>([])
  const done = result === 'success'

  const knock = (event: { clientX: number; clientY: number; currentTarget: { getBoundingClientRect: () => { left: number; top: number } } }) => {
    if (done || busy || count >= 99) return
    audio.knock('hollow')
    onResetResult()
    const rect = event.currentTarget.getBoundingClientRect()
    const id = Date.now() + count
    setRings(old => [...old.slice(-4), { id, x: event.clientX - rect.left, y: event.clientY - rect.top }])
    window.setTimeout(() => setRings(old => old.filter(r => r.id !== id)), 700)
    setCount(count + 1)
  }

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <button className="mg-scene mg-knockwall" onClick={knock} disabled={done} aria-label={t.count}>
        <span className="mg-voice9">{t.voice}</span>
        {rings.map(ring => (
          <i key={ring.id} className="mg-knockring" style={{ left: ring.x, top: ring.y }} />
        ))}
      </button>

      <div className="mg-knockbar">
        <span className="mg-knockcount" aria-live="polite">{count}</span>
        <span className="mg-status">{t.count}</span>
        <button
          className="mg-chip"
          onClick={() => {
            setCount(0)
            onResetResult()
          }}
          disabled={count === 0 || done}
        >
          {t.reset}
        </button>
      </div>

      <MiniFooter
        lang={lang}
        busy={busy}
        result={result}
        message={message}
        canSubmit={count > 0}
        submitLabel={t.submit}
        onSubmit={() => onSubmit(String(count))}
        onClose={onClose}
      />
    </div>
  )
}

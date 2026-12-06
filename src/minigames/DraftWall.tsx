import { useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 4 · inspect-fire-plan
 * На пожарной схеме только лифт и главная лестница. Проведите огоньком по стене:
 * пламя наклоняется там, где воздух идёт сквозь скрытый проход.
 * Ответ серверу: 'laundry', 'service-stairs' или 'elevator'.
 */

type Spot = { id: 'laundry' | 'service-stairs' | 'elevator'; x: number; ru: string; en: string }

const SPOTS: Spot[] = [
  { id: 'laundry', x: 17, ru: 'Прачечная', en: 'Laundry room' },
  { id: 'service-stairs', x: 50, ru: 'Служебная лестница за стеновой панелью', en: 'Service stairs behind the wall panel' },
  { id: 'elevator', x: 83, ru: 'Грузовой лифт', en: 'Freight elevator' }
]

const SEAM = 50

const text = {
  ru: {
    hint: 'На схеме эвакуации нет одного прохода, который есть перед вами. Проведите пламенем по стене и посмотрите, куда оно клонится. Затем коснитесь нужного места.',
    plan: 'Схема эвакуации',
    lift: 'ЛИФТ',
    stairs: 'ЛЕСТНИЦА',
    open: 'Открыть проход',
    none: 'Выберите проход на стене.'
  },
  en: {
    hint: 'One passage in front of you is missing from the evacuation plan. Move the flame along the wall and watch where it leans. Then tap the right spot.',
    plan: 'Evacuation plan',
    lift: 'ELEVATOR',
    stairs: 'STAIRS',
    open: 'Open the passage',
    none: 'Choose a passage on the wall.'
  }
}

export default function DraftWall({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [flame, setFlame] = useState<{ x: number; y: number; lean: number } | null>(null)
  const [picked, setPicked] = useState<Spot['id'] | null>(null)
  const done = result === 'success'

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    const seamX = (SEAM / 100) * rect.width
    const reach = rect.width * 0.28
    const dx = seamX - x
    const lean = Math.abs(dx) < reach ? Math.max(-1, Math.min(1, dx / reach)) * 46 : 0
    setFlame({ x, y, lean })
  }

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className="mg-planthumb">
        <span>{t.plan}</span>
        <svg viewBox="0 0 160 40" aria-hidden="true">
          <rect x="6" y="6" width="50" height="28" fill="none" stroke="#9db0c0" />
          <text x="31" y="24" textAnchor="middle" fontSize="8" fill="#9db0c0">{t.lift}</text>
          <rect x="104" y="6" width="50" height="28" fill="none" stroke="#9db0c0" />
          <text x="129" y="24" textAnchor="middle" fontSize="8" fill="#9db0c0">{t.stairs}</text>
          <path d="M58 20H102" stroke="#5d6b78" strokeDasharray="3 3" />
        </svg>
      </div>

      <div className="mg-scene mg-draft" onPointerDown={move} onPointerMove={move}>
        <div className="mg-draft-wall" />
        {SPOTS.map(spot => (
          <button
            key={spot.id}
            className={`mg-wallobj ${spot.id} ${picked === spot.id ? 'sel' : ''}`}
            style={{ left: `${spot.x}%` }}
            onClick={() => {
              audio.play('tap')
              setPicked(spot.id)
              onResetResult()
            }}
            disabled={done}
            aria-label={lang === 'ru' ? spot.ru : spot.en}
          />
        ))}

        <div
          className="mg-darkness"
          style={{
            background: flame
              ? `radial-gradient(circle 92px at ${flame.x}px ${flame.y}px, rgba(0,0,0,0) 0%, rgba(0,0,0,.55) 55%, rgba(0,0,0,.95) 100%)`
              : 'rgba(0,0,0,.93)'
          }}
        />

        {flame && (
          <span
            className={`mg-flame ${flame.lean !== 0 ? 'lean' : ''}`}
            style={{ left: flame.x, top: flame.y, ['--lean' as string]: `${flame.lean}deg` } as CSSProperties}
          />
        )}
      </div>

      <div className="mg-info compact">
        <p>
          {picked
            ? lang === 'ru'
              ? SPOTS.find(spot => spot.id === picked)?.ru
              : SPOTS.find(spot => spot.id === picked)?.en
            : t.none}
        </p>
      </div>

      <MiniFooter
        lang={lang}
        busy={busy}
        result={result}
        message={message}
        canSubmit={picked !== null}
        submitLabel={t.open}
        onSubmit={() => picked && onSubmit(picked)}
        onClose={onClose}
      />
    </div>
  )
}

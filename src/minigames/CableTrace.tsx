import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 8 · trace-service-elevator
 * От шахты старого грузового лифта идут три кабеля. Выберите кабель и проведите по нему пальцем
 * до конца. Два оборваны, один доходит до помещения. Ответ серверу: 'KITCHEN', 'STORAGE' или 'LAUNDRY'.
 */

type Cable = { id: number; d: string; room: 'LAUNDRY' | null; end: [number, number] }

const CABLES: Cable[] = [
  { id: 1, d: 'M52 92 C120 92 130 160 196 150', room: null, end: [196, 150] },
  { id: 2, d: 'M52 110 C112 110 128 40 176 62 S226 176 247 176', room: 'LAUNDRY', end: [247, 176] },
  { id: 3, d: 'M52 128 C104 150 144 66 204 74', room: null, end: [204, 74] }
]

const ROOMS = [
  { id: 'KITCHEN', ru: 'Кухня', en: 'Kitchen', y: 10 },
  { id: 'STORAGE', ru: 'Кладовая', en: 'Storage room', y: 85 },
  { id: 'LAUNDRY', ru: 'Прачечная', en: 'Laundry room', y: 150 }
]

const N = 56
const REACH = 15

const text = {
  ru: {
    hint: 'От шахты старого грузового лифта идут три кабеля, они путаются между собой. Выберите кабель и проведите по нему пальцем от шахты до конца. Один из них дойдёт до помещения.',
    cable: 'Кабель',
    shaft: 'ШАХТА',
    cut: 'Кабель оборван.',
    reaches: 'Кабель дошёл до помещения.',
    pickRoom: 'Какое помещение соединено с шахтой?',
    submit: 'Это помещение'
  },
  en: {
    hint: 'Three cables run from the old freight elevator shaft and tangle together. Pick a cable and drag your finger along it from the shaft to the end. One of them reaches a room.',
    cable: 'Cable',
    shaft: 'SHAFT',
    cut: 'The cable is cut.',
    reaches: 'The cable reaches a room.',
    pickRoom: 'Which room connects to the shaft?',
    submit: 'This room'
  }
}

export default function CableTrace({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const svg = useRef<SVGSVGElement>(null)
  const paths = useRef<Record<number, SVGPathElement | null>>({})
  const samples = useRef<Record<number, Array<[number, number]>>>({})
  const [active, setActive] = useState<number | null>(null)
  const [progress, setProgress] = useState<Record<number, number>>({ 1: 0, 2: 0, 3: 0 })
  const [room, setRoom] = useState<string | null>(null)
  const done = result === 'success'

  useEffect(() => {
    for (const cable of CABLES) {
      const el = paths.current[cable.id]
      if (!el) continue
      const length = el.getTotalLength()
      samples.current[cable.id] = Array.from({ length: N }, (_, i) => {
        const point = el.getPointAtLength((length * i) / (N - 1))
        return [point.x, point.y] as [number, number]
      })
    }
  }, [])

  const trace = (event: PointerEvent<HTMLDivElement>) => {
    if (active === null || event.buttons === 0) return
    const el = svg.current
    const points = samples.current[active]
    if (!el || !points) return
    const rect = el.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * 320
    const y = ((event.clientY - rect.top) / rect.height) * 220
    const current = progress[active]
    if (current >= N - 1) return
    let next = current
    for (let j = current + 1; j <= Math.min(N - 1, current + 5); j++) {
      if (Math.hypot(x - points[j][0], y - points[j][1]) < REACH) next = j
    }
    if (next !== current) {
      setProgress(old => ({ ...old, [active]: next }))
      if (next >= N - 2) {
        setProgress(old => ({ ...old, [active]: N - 1 }))
        audio.play(CABLES.find(c => c.id === active)?.room ? 'ding' : 'deny')
      }
    }
  }

  const finished = (id: number) => progress[id] >= N - 1
  const cable = CABLES.find(c => c.id === active) ?? null
  const anyReached = CABLES.some(c => c.room && finished(c.id))

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className="mg-cablebar">
        {CABLES.map(c => (
          <button
            key={c.id}
            className={`mg-chip ${active === c.id ? 'on' : ''}`}
            onClick={() => {
              audio.play('tap')
              setActive(c.id)
            }}
            disabled={done}
          >
            {t.cable} {c.id}
          </button>
        ))}
      </div>

      <div className="mg-scene mg-cables" onPointerDown={trace} onPointerMove={trace}>
        <svg ref={svg} viewBox="0 0 320 220" preserveAspectRatio="none" aria-hidden="true">
          <rect x="8" y="78" width="46" height="64" fill="#1b1f23" stroke="#5d6b78" strokeWidth="2" />
          <text x="31" y="114" textAnchor="middle" fontSize="8" fill="#9db0c0" letterSpacing="1">{t.shaft}</text>
          {ROOMS.map(r => (
            <g key={r.id}>
              <rect
                x="250" y={r.y} width="62" height="50"
                fill={r.id === 'LAUNDRY' && anyReached ? 'rgba(125,151,87,.25)' : 'none'}
                stroke={r.id === 'LAUNDRY' && anyReached ? '#9bbf72' : '#5d6b78'}
                strokeWidth="2"
              />
              <text x="281" y={r.y + 29} textAnchor="middle" fontSize="9" fill="#9db0c0">
                {lang === 'ru' ? r.ru : r.en}
              </text>
            </g>
          ))}
          {CABLES.map(c => (
            <g key={c.id}>
              <path
                ref={el => { paths.current[c.id] = el }}
                d={c.d}
                fill="none"
                stroke={active === c.id ? '#7d8c99' : '#3a424a'}
                strokeWidth="4"
                strokeLinecap="round"
              />
              <path
                d={c.d}
                pathLength={100}
                fill="none"
                stroke={c.room ? '#e0c68f' : '#c06058'}
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={`${(progress[c.id] / (N - 1)) * 100} 100`}
              />
              {finished(c.id) && !c.room && (
                <path
                  d={`M${c.end[0] - 5} ${c.end[1] - 5}l10 10M${c.end[0] + 5} ${c.end[1] - 5}l-10 10`}
                  stroke="#c06058" strokeWidth="2.4"
                />
              )}
            </g>
          ))}
        </svg>
      </div>

      <p className="mg-note">
        {cable && finished(cable.id) ? (cable.room ? t.reaches : t.cut) : '\u00a0'}
      </p>

      {anyReached && !done && (
        <>
          <p className="mg-lead">{t.pickRoom}</p>
          <div className="mini-options">
            {ROOMS.map((r, index) => (
              <button
                key={r.id}
                className={`mini-option ${room === r.id ? 'selected' : ''}`}
                onClick={() => {
                  audio.play('tap')
                  setRoom(r.id)
                  onResetResult()
                }}
              >
                <span className="mini-number">{String(index + 1).padStart(2, '0')}</span>
                <span>{lang === 'ru' ? r.ru : r.en}</span>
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
        canSubmit={anyReached && room !== null}
        submitLabel={t.submit}
        onSubmit={() => room && onSubmit(room)}
        onClose={onClose}
      />
    </div>
  )
}

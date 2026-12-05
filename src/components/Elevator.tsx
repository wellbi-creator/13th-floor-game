import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { audio } from '../lib/audio'
import './Elevator.css'

export type FloorProgress = Record<number, { done: number; total: number }>

type Props = {
  lang: 'ru' | 'en'
  /** Самый дальний этаж, открытый сервером. Закрытые выше него нельзя выбрать. */
  maxFloor: number
  /** Этаж, который игрок сейчас просматривает. */
  viewFloor: number
  /** Сколько обязательных заданий пройдено на каждом этаже. */
  progress: FloorProgress
  titles?: Record<number, string>
  /** Вызывается в момент прибытия — здесь родитель меняет viewFloor. Прогресс не трогаем. */
  onTravel: (floor: number) => void
  onClose: () => void
}

type Phase = 'idle' | 'closing' | 'moving' | 'opening'

const ROWS: number[][] = [
  [13, 12, 11],
  [10, 9, 8],
  [7, 6, 5],
  [4, 3, 2],
  [1]
]

const text = {
  ru: {
    title: 'Лифт',
    close: 'Закрыть лифт',
    idle: 'Выберите этаж. Закрытые кнопки не горят.',
    closing: 'Двери закрываются…',
    moving: 'Лифт едет…',
    opening: 'Двери открываются.',
    locked: 'Этаж закрыт',
    here: 'Вы здесь',
    done: 'Пройден',
    partial: 'Не завершён',
    fresh: 'Открыт',
    of: 'из',
    floor: 'Этаж'
  },
  en: {
    title: 'Elevator',
    close: 'Close elevator',
    idle: 'Choose a floor. Locked buttons stay dark.',
    closing: 'Doors closing…',
    moving: 'Moving…',
    opening: 'Doors opening.',
    locked: 'Floor locked',
    here: 'You are here',
    done: 'Completed',
    partial: 'In progress',
    fresh: 'Unlocked',
    of: 'of',
    floor: 'Floor'
  }
}

const pad = (n: number) => String(n).padStart(2, '0')

function Lock() {
  return (
    <svg className="lb-lock" viewBox="0 0 16 16" width="11" height="11" aria-hidden="true">
      <rect x="3" y="7" width="10" height="7" rx="1" fill="currentColor" />
      <path d="M5.2 7V5a2.8 2.8 0 0 1 5.6 0v2" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}

function Arrow({ dir }: { dir: 'up' | 'down' | null }) {
  return (
    <svg
      className={`lift-arrow ${dir ? 'on' : ''} ${dir === 'down' ? 'down' : ''}`}
      viewBox="0 0 12 10"
      width="14"
      height="12"
      aria-hidden="true"
    >
      <path d="M6 1 11 9H1z" fill="currentColor" />
    </svg>
  )
}

export default function Elevator({
  lang,
  maxFloor,
  viewFloor,
  progress,
  titles,
  onTravel,
  onClose
}: Props) {
  const t = text[lang]
  const [phase, setPhase] = useState<Phase>('idle')
  const [display, setDisplay] = useState(viewFloor)
  const [direction, setDirection] = useState<'up' | 'down' | null>(null)
  const [denied, setDenied] = useState<number | null>(null)
  const [called, setCalled] = useState<number | null>(null)

  const timers = useRef<number[]>([])
  const travelRef = useRef(onTravel)
  const closeRef = useRef(onClose)
  travelRef.current = onTravel
  closeRef.current = onClose

  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms)
    timers.current.push(id)
  }

  useEffect(() => {
    const pending = timers.current
    return () => {
      pending.forEach(id => window.clearTimeout(id))
      audio.stopHum()
    }
  }, [])

  const reduceMotion = () =>
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  const travel = (target: number) => {
    const from = viewFloor
    const steps = Math.abs(target - from)
    const dir = target > from ? 1 : -1
    const calm = reduceMotion()
    const stepMs = calm ? 0 : Math.max(150, Math.min(380, 2200 / steps))

    setCalled(target)
    setDirection(dir === 1 ? 'up' : 'down')
    setPhase('closing')
    audio.play('doorClose')

    later(() => {
      setPhase('moving')
      audio.startHum()
      let i = 0

      const arrive = () => {
        audio.stopHum()
        audio.play('ding')
        setDirection(null)
        setCalled(null)
        travelRef.current(target)
        setPhase('opening')
        audio.play('doorOpen')
        later(() => {
          setPhase('idle')
          closeRef.current()
        }, calm ? 0 : 1300)
      }

      const tick = () => {
        i += 1
        setDisplay(from + dir * i)
        if (i < steps) later(tick, stepMs)
        else later(arrive, calm ? 0 : 450)
      }
      later(tick, stepMs)
    }, calm ? 0 : 750)
  }

  const press = (floor: number) => {
    if (phase !== 'idle') return

    if (floor > maxFloor) {
      audio.play('deny')
      setDenied(floor)
      later(() => setDenied(null), 450)
      return
    }
    audio.play('tap')
    if (floor === viewFloor) {
      closeRef.current()
      return
    }
    travel(floor)
  }

  const statusOf = (floor: number) => {
    if (floor > maxFloor) return 'locked'
    if (floor === viewFloor) return 'current'
    const p = progress[floor]
    if (p && p.total > 0 && p.done >= p.total) return 'done'
    if (p && p.done > 0) return 'partial'
    return 'fresh'
  }

  const statusLabel = (floor: number) => {
    const s = statusOf(floor)
    const p = progress[floor]
    const count = p ? ` (${p.done} ${t.of} ${p.total})` : ''
    if (s === 'locked') return t.locked
    if (s === 'current') return `${t.here}${count}`
    if (s === 'done') return t.done
    if (s === 'partial') return `${t.partial}${count}`
    return t.fresh
  }

  const doorsClosed = phase === 'closing' || phase === 'moving'
  const caption = phase === 'idle' ? t.idle : t[phase]
  const arrivalTitle = titles?.[viewFloor]

  return (
    <div className={`lift ${phase}`} role="dialog" aria-modal="true" aria-label={t.title}>
      <div className="lift-top">
        <button
          className="lift-close"
          onClick={() => {
            if (phase === 'idle') {
              audio.play('tap')
              onClose()
            }
          }}
          disabled={phase !== 'idle'}
          aria-label={t.close}
        >
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.6" fill="none" />
          </svg>
        </button>

        <div className="lift-display" aria-live="polite" aria-atomic="true">
          <Arrow dir={direction === 'up' ? 'up' : null} />
          <span className="lift-number">{pad(display)}</span>
          <Arrow dir={direction === 'down' ? 'down' : null} />
        </div>

        <span className="lift-plate">{t.title}</span>
      </div>

      <div className="lift-doorway">
        <div className="lift-beyond">
          <div className="lift-beyond-lamp" />
          <div className="lift-beyond-floor">
            <span>{t.floor} {pad(viewFloor)}</span>
            {arrivalTitle && <em>{arrivalTitle}</em>}
          </div>
        </div>
        <div className={`lift-door left ${doorsClosed ? 'shut' : ''}`} />
        <div className={`lift-door right ${doorsClosed ? 'shut' : ''}`} />
      </div>

      <div className="lift-panel">
        <div className="lift-buttons">
          {ROWS.map((row, r) => (
            <div className="lift-row" key={r}>
              {row.map(floor => {
                const status = statusOf(floor)
                const p = progress[floor]
                const ratio = p && p.total > 0 ? p.done / p.total : 0
                const style = { '--p': `${Math.round(ratio * 360)}deg` } as CSSProperties
                return (
                  <button
                    key={floor}
                    className={`lb is-${status} ${denied === floor ? 'is-denied' : ''} ${called === floor ? 'is-called' : ''}`}
                    style={style}
                    onClick={() => press(floor)}
                    aria-disabled={status === 'locked'}
                    aria-label={`${t.floor} ${floor}: ${statusLabel(floor)}`}
                  >
                    <span className="lb-ring" />
                    <span className="lb-num">{floor}</span>
                    {status === 'locked' && <Lock />}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
        <p className="lift-caption">{caption}</p>
      </div>
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 1 · find-elevator-page
 * Вырванные страницы журнала нужно приколоть на доску в порядке событий.
 * Карточку можно перетащить или коснуться, а затем коснуться места.
 * Ответ серверу: 'arrival,key,call'.
 */

type Card = { id: string; ru: string; en: string }

const CARDS: Card[] = [
  { id: 'key', ru: '23:09 — Выдан ключ', en: '11:09 PM — Key issued' },
  { id: 'call', ru: '23:17 — Звонок из пустого номера', en: '11:17 PM — Call from an empty room' },
  { id: 'arrival', ru: '23:04 — Гость прибыл', en: '11:04 PM — Guest arrived' }
]

const text = {
  ru: {
    hint: 'Страницы вырваны из журнала. Приколите их к доске в порядке событий: перетащите или коснитесь страницы, затем места.',
    earlier: 'Раньше',
    later: 'Позже',
    empty: 'Свободное место',
    submit: 'Прикрепить страницы'
  },
  en: {
    hint: 'The pages were torn from the registry. Pin them to the board in the order of events: drag a page, or tap a page and then a spot.',
    earlier: 'Earlier',
    later: 'Later',
    empty: 'Free spot',
    submit: 'Pin the pages'
  }
}

type Drag = { id: string; x: number; y: number; sx: number; sy: number; moved: boolean }

export default function TimelinePages({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [slots, setSlots] = useState<(string | null)[]>([null, null, null])
  const [picked, setPicked] = useState<string | null>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const dragRef = useRef<Drag | null>(null)
  const slotsRef = useRef(slots)
  slotsRef.current = slots
  const locked = busy || result === 'success'

  const cardById = (id: string) => CARDS.find(card => card.id === id)!
  const label = (id: string) => (lang === 'ru' ? cardById(id).ru : cardById(id).en)

  const place = (id: string, index: number) => {
    audio.play('tap')
    onResetResult()
    setSlots(old => {
      const next = [...old]
      const from = next.indexOf(id)
      if (from >= 0) next[from] = null
      next[index] = id
      return next
    })
    setPicked(null)
  }

  const release = (id: string) => {
    audio.play('tap')
    onResetResult()
    setSlots(old => old.map(slot => (slot === id ? null : slot)))
  }

  const startDrag = (event: PointerEvent<HTMLButtonElement>, id: string) => {
    if (locked) return
    const next: Drag = {
      id,
      x: event.clientX,
      y: event.clientY,
      sx: event.clientX,
      sy: event.clientY,
      moved: false
    }
    dragRef.current = next
    setDrag(next)
  }

  const dragId = drag?.id ?? null
  useEffect(() => {
    if (!dragId) return undefined

    const onMove = (event: globalThis.PointerEvent) => {
      const current = dragRef.current
      if (!current) return
      const moved =
        current.moved || Math.hypot(event.clientX - current.sx, event.clientY - current.sy) > 8
      const next = { ...current, x: event.clientX, y: event.clientY, moved }
      dragRef.current = next
      setDrag(next)
    }

    const onUp = (event: globalThis.PointerEvent) => {
      const current = dragRef.current
      dragRef.current = null
      setDrag(null)
      if (!current) return

      if (current.moved) {
        const target = document
          .elementsFromPoint(event.clientX, event.clientY)
          .find(node => (node as HTMLElement).dataset?.slot !== undefined) as HTMLElement | undefined
        if (target) place(current.id, Number(target.dataset.slot))
        return
      }

      // простое касание
      if (slotsRef.current.includes(current.id)) release(current.id)
      else setPicked(old => (old === current.id ? null : current.id))
    }

    const onCancel = () => {
      dragRef.current = null
      setDrag(null)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onCancel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragId])

  const tray = CARDS.filter(card => !slots.includes(card.id))
  const filled = slots.every(slot => slot !== null)

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className="mg-board">
        <div className="mg-axis">
          <span>{t.earlier}</span>
          <i />
          <span>{t.later}</span>
        </div>

        <div className="mg-slots">
          {slots.map((slot, index) => (
            <div
              key={index}
              data-slot={index}
              className={`mg-slot ${slot ? 'filled' : ''} ${picked && !slot ? 'ready' : ''}`}
              onClick={() => {
                if (locked || !picked) return
                place(picked, index)
              }}
            >
              <span className="mg-pin" />
              {slot ? (
                <button
                  className={`mg-card pinned ${drag?.id === slot ? 'dragging' : ''}`}
                  onPointerDown={event => startDrag(event, slot)}
                  disabled={locked}
                >
                  {label(slot)}
                </button>
              ) : (
                <em>{t.empty}</em>
              )}
            </div>
          ))}
        </div>
      </div>

      {result !== 'success' && (
        <div className="mg-tray">
          {tray.map(card => (
            <button
              key={card.id}
              className={`mg-card ${picked === card.id ? 'picked' : ''} ${drag?.id === card.id ? 'dragging' : ''}`}
              onPointerDown={event => startDrag(event, card.id)}
              disabled={locked}
            >
              {lang === 'ru' ? card.ru : card.en}
            </button>
          ))}
        </div>
      )}

      {drag?.moved &&
        createPortal(
          <div className="mg-ghost" style={{ left: drag.x, top: drag.y }}>
            {label(drag.id)}
          </div>,
          document.body
        )}

      <MiniFooter
        lang={lang}
        busy={busy}
        result={result}
        message={message}
        canSubmit={filled}
        submitLabel={t.submit}
        onSubmit={() => onSubmit(slots.join(','))}
        onClose={onClose}
      />
    </div>
  )
}

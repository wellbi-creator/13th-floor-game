import { useState } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 2 · examine-corridor
 * Пройдите вдоль двери коридора: у одной нет номера. Выберите табличку и повесьте её.
 * Ответ серверу: номер выбранной таблички ('1209', '1211' или '1309').
 */

const DOORS: Array<number | null> = [1206, 1207, 1208, null, 1210, 1211, 1212]
const PLATES = ['1209', '1211', '1309']

const text = {
  ru: {
    hint: 'Проведите вдоль коридора. У каждой двери должен быть номер. Выберите табличку внизу и коснитесь двери.',
    taken: 'Здесь номер уже есть.',
    need: 'Сначала выберите табличку.',
    placed: 'Коснитесь таблички на двери, чтобы снять её.',
    rack: 'Таблички',
    submit: 'Повесить табличку'
  },
  en: {
    hint: 'Walk along the corridor. Every door should have a number. Pick a plate below and tap a door.',
    taken: 'This door already has a number.',
    need: 'Pick a plate first.',
    placed: 'Tap the plate on the door to take it off.',
    rack: 'Plates',
    submit: 'Hang the plate'
  }
}

export default function CorridorNumbers({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [picked, setPicked] = useState<string | null>(null)
  const [placed, setPlaced] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const done = result === 'success'

  const pickPlate = (id: string) => {
    if (done) return
    audio.play('tap')
    setPicked(picked === id ? null : id)
    setNote('')
  }

  const tapDoor = (index: number) => {
    if (done) return
    if (DOORS[index] !== null) {
      audio.play('deny')
      setNote(t.taken)
      return
    }
    if (placed && !picked) {
      audio.play('tap')
      setPlaced(null)
      onResetResult()
      setNote('')
      return
    }
    if (!picked) {
      audio.play('deny')
      setNote(t.need)
      return
    }
    audio.knock('metal')
    setPlaced(picked)
    setPicked(null)
    setNote(t.placed)
    onResetResult()
  }

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className="mg-scene mg-pan">
        <div className="mg-strip">
          {DOORS.map((number, index) => (
            <button
              key={index}
              className={`mg-door ${number === null ? 'blank' : ''}`}
              onClick={() => tapDoor(index)}
              aria-label={number === null ? (placed ?? '—') : String(number)}
            >
              <span className="mg-door-lamp" />
              <span className="mg-door-body">
                <span className="mg-door-panel" />
                <span className="mg-door-panel" />
              </span>
              {number !== null ? (
                <span className="mg-nameplate">{number}</span>
              ) : placed ? (
                <span className={`mg-nameplate hung ${result === 'wrong' ? 'wrong' : ''}`}>
                  {placed}
                </span>
              ) : (
                <span className="mg-nameplate ghost">
                  <i /><i /><i /><i />
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {!done && (
        <>
          <p className="mg-count">{t.rack}</p>
          <div className="mg-rack">
            {PLATES.map(id => (
              <button
                key={id}
                className={`mg-plate ${picked === id ? 'picked' : ''}`}
                onClick={() => pickPlate(id)}
                disabled={placed === id}
              >
                {id}
              </button>
            ))}
          </div>
          <p className="mg-note">{note || '\u00a0'}</p>
        </>
      )}

      <MiniFooter
        lang={lang}
        busy={busy}
        result={result}
        message={message}
        canSubmit={placed !== null}
        submitLabel={t.submit}
        onSubmit={() => placed && onSubmit(placed)}
        onClose={onClose}
      />
    </div>
  )
}

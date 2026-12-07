import { useState } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 7 · disable-observation-system
 * Терминал отключения принимает код двоичными тумблерами: четыре цифры по четыре тумблера (8-4-2-1).
 * Код: сначала этаж, затем номер скрытой двери. Ответ серверу: четыре цифры ('0713').
 */

const WEIGHTS = [8, 4, 2, 1]

const text = {
  ru: {
    title: 'СИСТЕМА НАБЛЮДЕНИЯ · ТЕРМИНАЛ',
    log: 'Журнал охраны: наблюдателя впервые заметили на 7-м этаже.',
    plan: 'Старая схема: номер скрытой двери — 13.',
    rule: 'Код отключения: сначала этаж, затем номер двери (четыре цифры).',
    switches: 'Тумблеры принимают двоичный код: значения 8, 4, 2, 1.',
    submit: 'Отключить наблюдение',
    ok: 'НАБЛЮДЕНИЕ ОТКЛЮЧЕНО',
    bad: 'ДОПУСТИМЫ ЦИФРЫ 0–9'
  },
  en: {
    title: 'SURVEILLANCE SYSTEM · TERMINAL',
    log: 'Security log: the observer was first seen on floor 7.',
    plan: 'Old plan: the hidden door number is 13.',
    rule: 'Shutdown code: floor first, then door number (four digits).',
    switches: 'The switches take binary code: values 8, 4, 2, 1.',
    submit: 'Disable surveillance',
    ok: 'SURVEILLANCE DISABLED',
    bad: 'DIGITS 0–9 ONLY'
  }
}

export default function DipSwitches({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [bits, setBits] = useState<boolean[][]>(() => [0, 1, 2, 3].map(() => [false, false, false, false]))
  const done = result === 'success'

  const value = (row: boolean[]) => row.reduce((sum, on, i) => sum + (on ? WEIGHTS[i] : 0), 0)
  const digits = bits.map(value)
  const valid = digits.every(d => d <= 9)

  const flip = (row: number, col: number) => {
    if (done || busy) return
    audio.knock('metal')
    onResetResult()
    setBits(old => old.map((r, i) => (i === row ? r.map((b, j) => (j === col ? !b : b)) : r)))
  }

  return (
    <div className="minigame mg">
      <div className="mg-terminal">
        <p className="mg-term-title">{t.title}</p>
        <p>&gt; {t.log}</p>
        <p>&gt; {t.plan}</p>
        <p>&gt; {t.rule}</p>
        <p className="dim">&gt; {t.switches}</p>
        {done && <p className="ok">&gt; {t.ok}</p>}
        {!valid && !done && <p className="bad">&gt; {t.bad}</p>}
      </div>

      <div className="mg-dips">
        <div className="mg-dip-head">
          {WEIGHTS.map(w => (
            <span key={w}>{w}</span>
          ))}
          <span />
        </div>
        {bits.map((row, r) => (
          <div className="mg-dip-row" key={r}>
            {row.map((on, c) => (
              <button
                key={c}
                className={`mg-dip ${on ? 'on' : ''}`}
                onClick={() => flip(r, c)}
                aria-pressed={on}
                aria-label={`${r + 1}:${WEIGHTS[c]}`}
                disabled={done}
              >
                <i />
              </button>
            ))}
            <span className={`mg-dip-read ${digits[r] > 9 ? 'bad' : ''}`}>{digits[r] > 9 ? '×' : digits[r]}</span>
          </div>
        ))}
      </div>

      <MiniFooter
        lang={lang}
        busy={busy}
        result={result}
        message={message}
        canSubmit={valid}
        submitLabel={t.submit}
        onSubmit={() => onSubmit(digits.join(''))}
        onClose={onClose}
      />
    </div>
  )
}

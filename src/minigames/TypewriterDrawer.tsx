import { useState } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 5 · open-personal-file
 * Ящик с личными делами заперт. На табличке написан вопрос, ответ печатается на машинке.
 * Ответ серверу: четыре цифры.
 */

const ROW1 = ['1', '2', '3', '4', '5']
const ROW2 = ['6', '7', '8', '9', '0']

const text = {
  ru: {
    hint: 'Ящик личных дел заперт. Вставьте в машинку лист и напечатайте код.',
    plate: 'Номер двери, которую нельзя вспоминать',
    submit: 'Открыть ящик',
    back: 'Забой'
  },
  en: {
    hint: 'The personal files drawer is locked. Feed a sheet into the typewriter and type the code.',
    plate: 'The number of the door you must not remember',
    submit: 'Open the drawer',
    back: 'Backspace'
  }
}

export default function TypewriterDrawer({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [code, setCode] = useState('')
  const done = result === 'success'

  const type = (key: string) => {
    if (done || busy || code.length >= 4) return
    audio.clack()
    onResetResult()
    setCode(code + key)
  }

  const erase = () => {
    if (done || busy || !code) return
    audio.clack()
    onResetResult()
    setCode(code.slice(0, -1))
  }

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className={`mg-drawer ${done ? 'open' : ''}`}>
        <div className="mg-drawer-front">
          <span className="mg-drawer-plate">{t.plate}</span>
          <span className="mg-drawer-lock" />
        </div>
        <div className="mg-drawer-file" />
      </div>

      <div className="mg-paper" aria-live="polite">
        <span className="mg-paper-head">№ ____</span>
        <div className={`mg-typed ${result === 'wrong' ? 'wrong' : ''}`}>
          {[0, 1, 2, 3].map(i => (
            <span key={i}>{code[i] ?? '_'}</span>
          ))}
        </div>
      </div>

      {!done && (
        <div className="mg-typewriter">
          {[ROW1, ROW2].map((row, r) => (
            <div className="mg-trow" key={r}>
              {row.map(key => (
                <button key={key} className="mg-tkey" onClick={() => type(key)}>
                  {key}
                </button>
              ))}
            </div>
          ))}
          <button className="mg-tspace" onClick={erase} disabled={!code}>
            {t.back}
          </button>
        </div>
      )}

      <MiniFooter
        lang={lang}
        busy={busy}
        result={result}
        message={message}
        canSubmit={code.length === 4}
        submitLabel={t.submit}
        onSubmit={() => onSubmit(code)}
        onClose={onClose}
      />
    </div>
  )
}

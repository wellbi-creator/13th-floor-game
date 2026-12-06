import { useState } from 'react'
import { audio } from '../lib/audio'
import type { MiniGameProps } from './types'
import { MiniFooter } from './shared'
import './minigames.css'

/**
 * Этаж 2 · find-hidden-plan
 * Три панели на стене. Стучите по ним и слушайте, что за каждой. Затем снимите одну.
 * Ответ серверу: id панели ('wood', 'metal' или 'wall').
 */

type Copy = { name: string; note: string }
type Panel = { id: 'wood' | 'metal' | 'wall'; sound: 'wood' | 'metal' | 'hollow'; ru: Copy; en: Copy }

const PANELS: Panel[] = [
  {
    id: 'wood', sound: 'wood',
    ru: { name: 'Деревянная панель', note: 'Глухой плотный звук. Дерево приколочено к самой стене.' },
    en: { name: 'Wooden panel', note: 'A dull, solid sound. The wood is nailed straight to the wall.' }
  },
  {
    id: 'metal', sound: 'metal',
    ru: { name: 'Металлическая панель', note: 'Звонкий отклик. Похоже на обшивку вентиляции.' },
    en: { name: 'Metal panel', note: 'A ringing reply. It sounds like ventilation housing.' }
  },
  {
    id: 'wall', sound: 'hollow',
    ru: { name: 'Панель с царапиной', note: 'Царапина в форме стрелки. Звук гулкий: за панелью пустота.' },
    en: { name: 'Scratched panel', note: 'An arrow-shaped scratch. The sound is hollow: there is empty space behind it.' }
  }
]

const text = {
  ru: {
    hint: 'Одна из панелей скрывает схему этажа. Коснитесь панели, чтобы постучать, и прислушайтесь.',
    pick: 'Постучите по панели.',
    remove: 'Снять эту панель'
  },
  en: {
    hint: 'One of these panels hides the floor plan. Tap a panel to knock on it and listen.',
    pick: 'Knock on a panel.',
    remove: 'Remove this panel'
  }
}

export default function HiddenPanels({
  lang,
  busy,
  result,
  message,
  onSubmit,
  onResetResult,
  onClose
}: MiniGameProps) {
  const t = text[lang]
  const [selected, setSelected] = useState<Panel['id'] | null>(null)
  const [knocked, setKnocked] = useState<Panel['id'] | null>(null)
  const current = PANELS.find(panel => panel.id === selected) ?? null
  const done = result === 'success'

  const knock = (panel: Panel) => {
    if (done) return
    audio.knock(panel.sound)
    setSelected(panel.id)
    setKnocked(panel.id)
    window.setTimeout(() => setKnocked(null), 450)
    onResetResult()
  }

  return (
    <div className="minigame mg">
      <p className="mg-lead">{t.hint}</p>

      <div className="mg-scene mg-panels">
        {PANELS.map(panel => (
          <button
            key={panel.id}
            className={`mg-wallpanel ${panel.id} ${selected === panel.id ? 'sel' : ''} ${knocked === panel.id ? 'knock' : ''}`}
            onClick={() => knock(panel)}
            disabled={done}
            aria-label={lang === 'ru' ? panel.ru.name : panel.en.name}
          >
            {panel.id === 'wall' && (
              <svg viewBox="0 0 60 90" aria-hidden="true">
                <path d="M14 70L42 24M42 24l-12 2M42 24l-3 11" stroke="#a89878" strokeWidth="1.3" fill="none" opacity=".55" />
              </svg>
            )}
          </button>
        ))}
      </div>

      <div className="mg-info">
        {current ? (
          <>
            <b>{lang === 'ru' ? current.ru.name : current.en.name}</b>
            <p>{lang === 'ru' ? current.ru.note : current.en.note}</p>
          </>
        ) : (
          <p>{t.pick}</p>
        )}
      </div>

      <MiniFooter
        lang={lang}
        busy={busy}
        result={result}
        message={message}
        canSubmit={selected !== null}
        submitLabel={t.remove}
        onSubmit={() => selected && onSubmit(selected)}
        onClose={onClose}
      />
    </div>
  )
}

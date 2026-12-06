import type { MiniLang } from './types'

type FooterProps = {
  lang: MiniLang
  busy: boolean
  result: 'success' | 'wrong' | null
  message: string
  canSubmit: boolean
  submitLabel: string
  onSubmit: () => void
  /** Не показывать кнопку отправки (ответ уходит сам, когда игрок закончил). */
  hideSubmit?: boolean
  onClose: () => void
}

const text = {
  ru: { checking: 'Проверяем…', next: 'Продолжить', back: 'Вернуться' },
  en: { checking: 'Checking…', next: 'Continue', back: 'Return' }
}

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" width="17" height="17" aria-hidden="true">
      <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.6" fill="none" />
    </svg>
  )
}

function Back() {
  return (
    <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
      <path d="M13 8H3M7 4L3 8l4 4" stroke="currentColor" strokeWidth="1.6" fill="none" />
    </svg>
  )
}

/** Общий низ задания: сообщение, кнопка отправки и «Вернуться». Стили — из styles.css. */
export function MiniFooter({
  lang,
  busy,
  result,
  message,
  canSubmit,
  submitLabel,
  onSubmit,
  hideSubmit,
  onClose
}: FooterProps) {
  const t = text[lang]
  return (
    <>
      {result && (
        <div className={`result ${result === 'wrong' ? 'error-result' : 'success-result'}`}>
          {message}
        </div>
      )}

      {result !== 'success' ? (
        hideSubmit ? null : (
          <button className="primary" onClick={onSubmit} disabled={busy || !canSubmit}>
            {busy ? t.checking : submitLabel}
            <Chevron />
          </button>
        )
      ) : (
        <button className="primary" onClick={onClose}>
          {t.next}
          <Chevron />
        </button>
      )}

      <button className="secondary-action" onClick={onClose}>
        <Back />
        {t.back}
      </button>
    </>
  )
}

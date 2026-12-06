export type MiniLang = 'ru' | 'en'

/**
 * Контракт игровой сцены. Сцена сама отвечает за механику, а в App отправляет
 * ту же строку ответа, которую раньше собирали кнопки (сервер не меняется).
 */
export type MiniGameProps = {
  lang: MiniLang
  /** Идёт проверка на сервере. */
  busy: boolean
  /** Итог последней отправки. После 'success' сцена показывает только финал. */
  result: 'success' | 'wrong' | null
  message: string
  /** Отправить ответ на сервер в формате, который ждёт game-progress. */
  onSubmit: (answer: string) => void
  /** Сбросить красное/зелёное сообщение, когда игрок снова что-то меняет. */
  onResetResult: () => void
  /** Закрыть задание. */
  onClose: () => void
}

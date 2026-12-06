import type { ComponentType } from 'react'
import type { MiniGameProps } from './types'
import ReceptionSearch from './ReceptionSearch'
import ClerkTag from './ClerkTag'
import TimelinePages from './TimelinePages'

/**
 * Игровые сцены по slug задания. Если slug здесь нет, App показывает
 * прежнюю версию задания (кнопки), поэтому игру можно переделывать по частям.
 */
export const miniGameScenes: Record<string, ComponentType<MiniGameProps>> = {
  'inspect-reception': ReceptionSearch,
  'talk-to-clerk': ClerkTag,
  'find-elevator-page': TimelinePages
}

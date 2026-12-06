import type { ComponentType } from 'react'
import type { MiniGameProps } from './types'
import ReceptionSearch from './ReceptionSearch'
import ClerkTag from './ClerkTag'
import TimelinePages from './TimelinePages'
import CorridorNumbers from './CorridorNumbers'
import DoorKeypad from './DoorKeypad'
import WhisperWall from './WhisperWall'
import HiddenPanels from './HiddenPanels'

/**
 * Игровые сцены по slug задания. Если slug здесь нет, App показывает
 * прежнюю версию задания (кнопки), поэтому игру можно переделывать по частям.
 */
export const miniGameScenes: Record<string, ComponentType<MiniGameProps>> = {
  // этаж 1
  'inspect-reception': ReceptionSearch,
  'talk-to-clerk': ClerkTag,
  'find-elevator-page': TimelinePages,
  // этаж 2
  'examine-corridor': CorridorNumbers,
  'check-room-1208': DoorKeypad,
  'follow-the-whisper': WhisperWall,
  'find-hidden-plan': HiddenPanels
}

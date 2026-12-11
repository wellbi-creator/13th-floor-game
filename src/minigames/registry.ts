import type { ComponentType } from 'react'
import type { MiniGameProps } from './types'
import ReceptionSearch from './ReceptionSearch'
import ClerkTag from './ClerkTag'
import TimelinePages from './TimelinePages'
import CorridorNumbers from './CorridorNumbers'
import DoorKeypad from './DoorKeypad'
import WhisperWall from './WhisperWall'
import HiddenPanels from './HiddenPanels'
import PlanCompare from './PlanCompare'
import CombinationLock from './CombinationLock'
import DiaryPages from './DiaryPages'
import StudyRoom from './StudyRoom'
import StairTracks from './StairTracks'
import DraftWall from './DraftWall'
import StairEcho from './StairEcho'
import RotaryDoor from './RotaryDoor'
import GuestLedger from './GuestLedger'
import RadioTuner from './RadioTuner'
import GlassReflections from './GlassReflections'
import TypewriterDrawer from './TypewriterDrawer'
import ShiftingNumbers from './ShiftingNumbers'
import DiaryReorder from './DiaryReorder'
import MirrorDouble from './MirrorDouble'
import ClockSet from './ClockSet'
import SecurityMonitors from './SecurityMonitors'
import LogOrder from './LogOrder'
import PhotoEnhance from './PhotoEnhance'
import DipSwitches from './DipSwitches'
import RosterCards from './RosterCards'
import NightScrub from './NightScrub'
import CableTrace from './CableTrace'
import SafeKnob from './SafeKnob'
import PencilRubbing from './PencilRubbing'
import HoldListen from './HoldListen'
import PlasterChip from './PlasterChip'
import KnockWall from './KnockWall'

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
  'find-hidden-plan': HiddenPanels,
  // этаж 3
  'inspect-the-floor-plan': PlanCompare,
  'enter-room-1313': CombinationLock,
  'read-tomorrows-entry': DiaryPages,
  'find-the-original-guestbook': StudyRoom,
  // этаж 4
  'stair-wet-tracks': StairTracks,
  'inspect-fire-plan': DraftWall,
  'follow-stair-echo': StairEcho,
  'open-unmarked-door': RotaryDoor,
  // этаж 5
  'inspect-guest-ledger': GuestLedger,
  'restore-archive-recording': RadioTuner,
  'identify-unknown-guest': GlassReflections,
  'open-personal-file': TypewriterDrawer,
  // этаж 6
  'inspect-shifting-numbers': ShiftingNumbers,
  'rebuild-yesterdays-entry': DiaryReorder,
  'identify-the-double': MirrorDouble,
  'unlock-tomorrows-room': ClockSet,
  // этаж 7
  'inspect-observation-monitors': SecurityMonitors,
  'reconstruct-night-shift': LogOrder,
  'identify-the-observer': PhotoEnhance,
  'disable-observation-system': DipSwitches,
  // этаж 8
  'inspect-staff-roster': RosterCards,
  'reconstruct-night-round': NightScrub,
  'trace-service-elevator': CableTrace,
  'open-staff-locker': SafeKnob,
  // этаж 9
  'identify-erased-guest': PencilRubbing,
  'trace-wall-voices': HoldListen,
  'decode-hidden-message': PlasterChip,
  'answer-the-keeper': KnockWall
}

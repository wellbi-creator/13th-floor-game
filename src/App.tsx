import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft, BookOpen, Check, ChevronRight, Eye, KeyRound,
  LockKeyhole, Package, Settings as SettingsIcon, X
} from 'lucide-react'
import { initTelegram } from './lib/telegram'
import { isSupabaseConfigured, supabase } from './lib/supabase'

type Lang = 'ru' | 'en'
type Tab = 'story' | 'journal' | 'inventory' | 'floors'

type Quest = {
  slug: string
  title: string
  description: string
  sort_order: number
  is_required: boolean
}

type Floor = {
  id: number
  slug: string
  title: string
  summary: string
  quests: Quest[]
}

type Option = {
  id: string
  ru: string
  en: string
}

type MiniGame = {
  titleRu: string
  titleEn: string
  promptRu: string
  promptEn: string
  answerType: 'single' | 'multi' | 'order' | 'text'
  options?: Option[]
  maxLength?: number
}

const miniGames: Record<string, MiniGame> = {
  'inspect-reception': {
    titleRu: 'Осмотр стойки регистрации',
    titleEn: 'Reception investigation',
    promptRu: 'Выберите три предмета, которые выглядят подозрительно.',
    promptEn: 'Select the three suspicious objects.',
    answerType: 'multi',
    options: [
      { id: 'ledger', ru: 'Журнал с вырванной страницей', en: 'Guestbook with a torn page' },
      { id: 'key', ru: 'Ключ без номера', en: 'Unnumbered key' },
      { id: 'photo', ru: 'Фотография пустого коридора', en: 'Photo of an empty corridor' },
      { id: 'cup', ru: 'Чашка кофе', en: 'Coffee cup' },
      { id: 'pen', ru: 'Обычная ручка', en: 'Ordinary pen' }
    ]
  },
  'talk-to-clerk': {
    titleRu: 'Разговор с администратором',
    titleEn: 'Talk to the clerk',
    promptRu: 'Администратор утверждает, что уже выдавал вам ключ. Какую деталь нужно уточнить?',
    promptEn: 'The clerk claims he has already given you the key. What should you ask?',
    answerType: 'single',
    options: [
      { id: 'weather', ru: 'Какая сегодня погода?', en: 'What is the weather?' },
      { id: 'reflection', ru: 'Почему на бирке нет номера комнаты?', en: 'Why is there no room number on the tag?' },
      { id: 'dinner', ru: 'Что было на ужин?', en: 'What was served for dinner?' }
    ]
  },
  'find-elevator-page': {
    titleRu: 'Страницы у лифта',
    titleEn: 'Pages by the elevator',
    promptRu: 'Расставьте события по времени: прибытие, выдача ключа, звонок.',
    promptEn: 'Arrange the events by time: arrival, key issued, phone call.',
    answerType: 'order',
    options: [
      { id: 'arrival', ru: '23:04 — Гость прибыл', en: '11:04 PM — Guest arrived' },
      { id: 'key', ru: '23:09 — Выдан ключ', en: '11:09 PM — Key issued' },
      { id: 'call', ru: '23:17 — Звонок из пустого номера', en: '11:17 PM — Call from an empty room' }
    ]
  },
  'examine-corridor': {
    titleRu: 'Номера коридора',
    titleEn: 'Corridor numbers',
    promptRu: 'После номера 1208 идёт 1210. Какой номер исчез?',
    promptEn: 'After room 1208 comes 1210. Which number is missing?',
    answerType: 'single',
    options: [
      { id: '1209', ru: '1209', en: '1209' },
      { id: '1211', ru: '1211', en: '1211' },
      { id: '1309', ru: '1309', en: '1309' }
    ]
  },
  'check-room-1208': {
    titleRu: 'Замок 1208',
    titleEn: 'Room 1208 lock',
    promptRu: 'На двери написан номер комнаты. Введите его на панели.',
    promptEn: 'The room number is written on the door. Enter it on the keypad.',
    answerType: 'text',
    maxLength: 4
  },
  'follow-the-whisper': {
    titleRu: 'Шёпот за стеной',
    titleEn: 'Whisper behind the wall',
    promptRu: 'Повторите последовательность: налево, направо, налево.',
    promptEn: 'Repeat the sequence: left, right, left.',
    answerType: 'order',
    options: [
      { id: 'L', ru: '← Налево', en: '← Left' },
      { id: 'R', ru: '→ Направо', en: '→ Right' }
    ]
  },
  'find-hidden-plan': {
    titleRu: 'Скрытый план',
    titleEn: 'Hidden floor plan',
    promptRu: 'Найдите панель, за которой спрятана схема.',
    promptEn: 'Find the panel hiding the floor plan.',
    answerType: 'single',
    options: [
      { id: 'wood', ru: 'Деревянная панель', en: 'Wooden panel' },
      { id: 'wall', ru: 'Панель с царапиной в форме стрелки', en: 'Panel with an arrow-shaped scratch' },
      { id: 'metal', ru: 'Металлическая панель', en: 'Metal panel' }
    ]
  },
  'inspect-the-floor-plan': {
    titleRu: 'Несовпадение на плане',
    titleEn: 'Map discrepancy',
    promptRu: 'Между комнатами 12 и 14 на схеме есть дверь. Какой номер должен быть на ней?',
    promptEn: 'The map shows a door between rooms 12 and 14. What number should it have?',
    answerType: 'single',
    options: [
      { id: '13', ru: '13', en: '13' },
      { id: '15', ru: '15', en: '15' },
      { id: '12', ru: '12', en: '12' }
    ]
  },
  'enter-room-1313': {
    titleRu: 'Дверь 1313',
    titleEn: 'Room 1313',
    promptRu: 'Голос за дверью просит повторить номер, который нельзя произносить. Введите код.',
    promptEn: 'The voice asks you to repeat the number that must not be spoken. Enter the code.',
    answerType: 'text',
    maxLength: 4
  },
  'read-tomorrows-entry': {
    titleRu: 'Завтрашняя запись',
    titleEn: 'Tomorrow’s entry',
    promptRu: 'Найдите запись, которая не могла быть написана сегодня.',
    promptEn: 'Find the entry that could not have been written today.',
    answerType: 'single',
    options: [
      { id: 'today', ru: '23:10 — Гость попросил одеяло.', en: '11:10 PM — Guest asked for a blanket.' },
      { id: 'tomorrow', ru: 'Завтра, 08:00 — Я проснулся на несуществующем этаже.', en: 'Tomorrow, 8 AM — I woke up on a nonexistent floor.' },
      { id: 'yesterday', ru: 'Вчера — Администратор закрыл смену.', en: 'Yesterday — The clerk ended his shift.' }
    ]
  },
  'find-the-original-guestbook': {
    titleRu: 'Первоначальный журнал',
    titleEn: 'The original guestbook',
    promptRu: 'Найдите предмет, указывающий на тайник старого журнала.',
    promptEn: 'Find the object pointing to the hiding place of the old guestbook.',
    answerType: 'single',
    options: [
      { id: 'brass-key', ru: 'Латунный ключ с цифрой 13', en: 'Brass key marked 13' },
      { id: 'lamp', ru: 'Настольная лампа', en: 'Desk lamp' },
      { id: 'clock', ru: 'Остановившиеся часы', en: 'Stopped clock' }
    ]
  },
  'stair-wet-tracks': {
    titleRu: 'Следы на площадке',
    titleEn: 'Footprints on the Landing',
    promptRu: 'Ступени совершенно сухие, но мокрые следы начинаются у стены. Откуда поступает вода?',
    promptEn: 'The steps are completely dry, but wet footprints begin by the wall. Where is the water coming from?',
    answerType: 'single',
    options: [
      { id: 'drain', ru: 'Из сливного отверстия под перилами', en: 'A drain beneath the handrail' },
      { id: 'ceiling', ru: 'С потолка над площадкой', en: 'The ceiling above the landing' },
      { id: 'boots', ru: 'С подошв ваших ботинок', en: 'Your own boots' }
    ]
  },
  'inspect-fire-plan': {
    titleRu: 'Пожарная схема',
    titleEn: 'The Fire Escape Plan',
    promptRu: 'На схеме отмечены лифт и главная лестница. Но перед вами есть ещё один проход. Какой именно?',
    promptEn: 'The plan marks the elevator and the main stairs. But there is another passage in front of you. Which one is missing?',
    answerType: 'single',
    options: [
      { id: 'laundry', ru: 'Прачечная', en: 'Laundry room' },
      { id: 'service-stairs', ru: 'Служебная лестница за стеновой панелью', en: 'Service stairs behind the wall panel' },
      { id: 'elevator', ru: 'Грузовой лифт', en: 'Freight elevator' }
    ]
  },
  'follow-stair-echo': {
    titleRu: 'Шаги этажом ниже',
    titleEn: 'Footsteps Below',
    promptRu: 'Из темноты доносятся три сигнала: сверху, слева, справа. Повторите их в том же порядке.',
    promptEn: 'Three signals echo from the dark: above, left, right. Repeat them in the same order.',
    answerType: 'order',
    options: [
      { id: 'UP', ru: '↑ Сверху', en: '↑ Above' },
      { id: 'LEFT', ru: '← Слева', en: '← Left' },
      { id: 'RIGHT', ru: '→ Справа', en: '→ Right' }
    ]
  },
  'open-unmarked-door': {
    titleRu: 'Дверь без номера',
    titleEn: 'The Unnumbered Door',
    promptRu: 'Введите код: сначала номер этажа, затем число, которое отель пытается скрыть.',
    promptEn: 'Enter the code: first the floor number, then the number the hotel is trying to hide.',
    answerType: 'text',
    maxLength: 4
  },
  'inspect-guest-ledger': {
    titleRu: 'Журнал регистрации',
    titleEn: 'Guest Registry',
    promptRu: 'В журнале три записи. Найдите ту, которая не должна существовать: гость заселился, но так и не выехал.',
    promptEn: 'The registry contains three entries. Find the one that should not exist: a guest checked in, but never checked out.',
    answerType: 'single',
    options: [
      { id: 'STILL-HERE', ru: 'Гость всё ещё находится в отеле', en: 'The guest is still in the hotel' },
      { id: 'CHECKED-OUT', ru: 'Гость выехал вчера утром', en: 'The guest checked out yesterday morning' },
      { id: 'NO-RECORD', ru: 'Такого гостя никогда не было', en: 'This guest was never registered' }
    ]
  },
  'restore-archive-recording': {
    titleRu: 'Последняя запись',
    titleEn: 'The Last Recording',
    promptRu: 'Диктофон воспроизводит три перемешанных фрагмента одного сообщения. Восстановите правильный порядок.',
    promptEn: 'The recorder plays three scrambled fragments of one message. Restore the correct order.',
    answerType: 'order',
    options: [
      { id: 'FIRST', ru: '«Если он снова доберётся до тринадцатого этажа…»', en: '"If he reaches the thirteenth floor again…"' },
      { id: 'SECOND', ru: '«…не позволяйте ему открыть архив…»', en: '"…do not let him open the archive…"' },
      { id: 'THIRD', ru: '«…иначе он всё вспомнит».', en: '"…or he will remember everything."' }
    ]
  },
  'identify-unknown-guest': {
    titleRu: 'Неизвестный постоялец',
    titleEn: 'The Unknown Guest',
    promptRu: 'Среди старых фотографий найдите того, чьё лицо вы видите в отражении архивного стекла.',
    promptEn: 'Among the old photographs, find the person whose face you see reflected in the archive glass.',
    answerType: 'single',
    options: [
      { id: 'PORTRAIT', ru: 'Мужчина на фотографии у окна', en: 'The man photographed by the window' },
      { id: 'MIRROR', ru: 'Лицо в отражении стекла', en: 'The face in the glass reflection' },
      { id: 'EMPTY', ru: 'Пустая рамка без фотографии', en: 'An empty frame with no photograph' }
    ]
  },
  'open-personal-file': {
    titleRu: 'Личное дело',
    titleEn: 'Personal File',
    promptRu: 'На ящике написано: «Номер двери, которую нельзя вспоминать». Введите код личного дела.',
    promptEn: 'The drawer reads: "The number of the door you must not remember." Enter the personal file code.',
    answerType: 'text',
    maxLength: 4
  },
  'inspect-shifting-numbers': {
    titleRu: 'Номера, которые движутся',
    titleEn: 'Shifting Numbers',
    promptRu: 'Сравните таблички на дверях с их отражениями. Найдите номер, который не меняется.',
    promptEn: 'Compare the door signs with their reflections. Find the number that does not change.',
    answerType: 'text',
    maxLength: 4
  },
  'rebuild-yesterdays-entry': {
    titleRu: 'Вчерашняя запись',
    titleEn: 'Yesterday’s Entry',
    promptRu: 'Восстановите последовательность событий из дневника: вход, блокировка, выход.',
    promptEn: 'Restore the sequence of events in the diary: entered, locked, exited.',
    answerType: 'order',
    options: [
      { id: 'ENTERED', ru: 'Гость вошёл в комнату', en: 'The guest entered the room' },
      { id: 'LOCKED', ru: 'Дверь оказалась заперта', en: 'The door was locked' },
      { id: 'EXITED', ru: 'Гость вышел из комнаты', en: 'The guest exited the room' }
    ]
  },
  'identify-the-double': {
    titleRu: 'Тот, кто повторяет',
    titleEn: 'The One Who Repeats',
    promptRu: 'Найдите отражение, которое перестало повторять ваши движения.',
    promptEn: 'Find the reflection that has stopped copying your movements.',
    answerType: 'single',
    options: [
      { id: 'NORMAL', ru: 'Обычное отражение', en: 'The normal reflection' },
      { id: 'DOUBLE', ru: 'Отражение, которое движется самостоятельно', en: 'The reflection moving on its own' },
      { id: 'SHADOW', ru: 'Тень у стены', en: 'The shadow by the wall' }
    ]
  },
  'unlock-tomorrows-room': {
    titleRu: 'Комната завтрашнего дня',
    titleEn: 'Tomorrow’s Room',
    promptRu: 'Все часы на этаже показывают одно и то же время. Введите его.',
    promptEn: 'Every clock on this floor shows the same time. Enter it.',
    answerType: 'text',
    maxLength: 4
  },
  'inspect-observation-monitors': {
    titleRu: 'Экраны наблюдения',
    titleEn: 'Observation Monitors',
    promptRu: 'На четырёх мониторах показаны разные коридоры. Найдите экран, на котором время остановилось, хотя изображение продолжает двигаться.',
    promptEn: 'Four monitors show different corridors. Find the screen where time has stopped, even though the image keeps moving.',
    answerType: 'single',
    options: [
      { id: 'LOBBY', ru: 'Камера в холле — 23:17', en: 'Lobby camera — 23:17' },
      { id: 'CORRIDOR-13', ru: 'Камера коридора 13 — 00:00', en: 'Corridor 13 camera — 00:00' },
      { id: 'STAIRS', ru: 'Камера лестницы — 23:19', en: 'Stairwell camera — 23:19' }
    ]
  },
  'reconstruct-night-shift': {
    titleRu: 'Последняя смена',
    titleEn: 'The Last Shift',
    promptRu: 'В журнале охраны перепутаны три события. Восстановите порядок: прибытие гостя, отключение камеры, открытие двери наблюдательной.',
    promptEn: 'Three events in the security log are out of order. Restore them: guest arrival, camera shutdown, observation room door opening.',
    answerType: 'order',
    options: [
      { id: 'ARRIVAL', ru: 'Гость появился у входа', en: 'The guest appeared at the entrance' },
      { id: 'CAMERA-OFF', ru: 'Камера коридора отключилась', en: 'The corridor camera went offline' },
      { id: 'DOOR-OPEN', ru: 'Дверь наблюдательной открылась', en: 'The observation room door opened' }
    ]
  },
  'identify-the-observer': {
    titleRu: 'Тот, кто смотрит',
    titleEn: 'The One Watching',
    promptRu: 'На старом снимке из архива есть человек, которого не должно быть в комнате наблюдения. Силуэт и одежда кажутся знакомыми. Кто это?',
    promptEn: 'An old archived photograph shows someone who should not be in the observation room. The silhouette and clothes look familiar. Who is it?',
    answerType: 'single',
    options: [
      { id: 'GUARD', ru: 'Ночной охранник', en: 'The night guard' },
      { id: 'CLERK', ru: 'Администратор отеля', en: 'The hotel clerk' },
      { id: 'PLAYER', ru: 'Вы сами', en: 'You' }
    ]
  },
  'disable-observation-system': {
    titleRu: 'Отключить наблюдение',
    titleEn: 'Disable the Surveillance System',
    promptRu: 'В журнале охраны отмечено: наблюдателя впервые заметили на 7-м этаже. Номер скрытой двери из старой схемы — 13. Соедините числа в указанном порядке: сначала этаж, затем номер двери.',
    promptEn: 'The security log says the observer was first seen on floor 7. The hidden door number from the old map is 13. Combine the numbers in this order: floor first, then door number.',
    answerType: 'text',
    maxLength: 4
  },
  'inspect-staff-roster': {
    titleRu: 'Табель сотрудников',
    titleEn: 'Staff Roster',
    promptRu: 'На стене висит табель ночной смены. Среди сотрудников есть человек, который не должен здесь работать. Найдите запись с вашим именем.',
    promptEn: 'A night-shift roster hangs on the wall. One of the listed employees should not be working here. Find the entry with your name.',
    answerType: 'single',
    options: [
      { id: 'GUARD', ru: 'Иван Петров — охранник', en: 'Ivan Petrov — Security Guard' },
      { id: 'PLAYER', ru: 'Ваша фамилия — ночной сотрудник', en: 'Your surname — Night Employee' },
      { id: 'CLEANER', ru: 'Мария Волкова — уборщица', en: 'Maria Volkova — Cleaner' }
    ]
  },
  'reconstruct-night-round': {
    titleRu: 'Ночной обход',
    titleEn: 'The Night Round',
    promptRu: 'В журнале дежурного перемешаны три события. Восстановите последовательность: отметка о начале смены, отключение электричества, звонок из подвала.',
    promptEn: 'Three events in the duty log have been mixed up. Restore the sequence: shift check-in, power failure, call from the basement.',
    answerType: 'order',
    options: [
      { id: 'CLOCK-IN', ru: '23:00 — Дежурный отметил начало смены', en: '11:00 PM — The guard checked in' },
      { id: 'POWER-FAILURE', ru: '23:17 — На этаже погас свет', en: '11:17 PM — The floor lost power' },
      { id: 'BASEMENT-CALL', ru: '23:19 — Поступил звонок из подвала', en: '11:19 PM — A call came from the basement' }
    ]
  },
  'trace-service-elevator': {
    titleRu: 'Служебный лифт',
    titleEn: 'Service Elevator',
    promptRu: 'На плане служебных помещений отмечены прачечная, кладовая и кухня. Только одно помещение соединено с шахтой старого грузового лифта. Какое?',
    promptEn: 'The staff floor plan shows the laundry, storage room and kitchen. Only one room connects to the old freight elevator shaft. Which one?',
    answerType: 'single',
    options: [
      { id: 'KITCHEN', ru: 'Кухня', en: 'Kitchen' },
      { id: 'STORAGE', ru: 'Кладовая', en: 'Storage room' },
      { id: 'LAUNDRY', ru: 'Прачечная', en: 'Laundry room' }
    ]
  },
  'open-staff-locker': {
    titleRu: 'Шкафчик ночного сотрудника',
    titleEn: 'Night Employee Locker',
    promptRu: 'На дверце шкафчика выцарапано: «Время последнего звонка из подвала». Посмотрите на журнал ночного обхода и введите четыре цифры времени.',
    promptEn: 'The locker door is scratched with the words: "Time of the last call from the basement." Check the night-round log and enter the four digits of the time.',
    answerType: 'text',
    maxLength: 4
  },
  'identify-erased-guest': {
    titleRu: 'Стертый постоялец',
    titleEn: 'The Erased Guest',
    promptRu: 'В списке выселенных гостей одна строка выскоблена. Но на бумаге остался след от букв. Кто был удалён из журнала?',
    promptEn: 'One line in the departed guests list has been scraped away. The pressure of the letters remains. Who was erased from the registry?',
    answerType: 'single',
    options: [
      { id: 'ERASED-GUEST', ru: 'Гость из комнаты 1313', en: 'The guest from room 1313' },
      { id: 'CHECKED-OUT', ru: 'Гость, выехавший утром', en: 'The guest who checked out in the morning' },
      { id: 'NO-RECORD', ru: 'Человек, которого никогда не заселяли', en: 'A person who was never checked in' }
    ]
  },
  'trace-wall-voices': {
    titleRu: 'Голоса за стеной',
    titleEn: 'Voices Behind the Wall',
    promptRu: 'На старом диктофоне три фрагмента голосового сигнала. Восстановите порядок по времени.',
    promptEn: 'An old recorder contains three fragments of a voice signal. Restore their chronological order.',
    answerType: 'order',
    options: [
      { id: 'FIRST', ru: '23:04 — «Не открывай дверь…»', en: '11:04 PM — "Do not open the door…"' },
      { id: 'SECOND', ru: '23:09 — «Он уже внутри…»', en: '11:09 PM — "He is already inside…"' },
      { id: 'THIRD', ru: '23:13 — «Он стоит за тобой».', en: '11:13 PM — "He is standing behind you."' }
    ]
  },
  'decode-hidden-message': {
    titleRu: 'Послание под штукатуркой',
    titleEn: 'Message Beneath the Plaster',
    promptRu: 'Под штукатуркой проступили две подсказки: номер этого этажа и номер двери из старой схемы. Введите сначала этаж, затем дверь.',
    promptEn: 'Two clues show through the plaster: this floor number and the door number from the old plan. Enter the floor first, then the door.',
    answerType: 'text',
    maxLength: 4
  },
  'answer-the-keeper': {
    titleRu: 'Ответ хранителю',
    titleEn: 'Answer the Keeper',
    promptRu: 'Голос за стеной говорит: «Меня назначили охранять этаж, которого не существует». Введите номер этого этажа.',
    promptEn: 'A voice behind the wall says: "I was appointed to guard the floor that does not exist." Enter that floor number.',
    answerType: 'text',
    maxLength: 2
  },
  'inspect-windowless-room': {
    titleRu: 'Комната без окон',
    titleEn: 'The Windowless Room',
    promptRu: 'В комнате нет ни одного окна, но на полу лежит лунный свет. На стене виден запечатанный проём. Что скрывает его?',
    promptEn: 'There are no windows, yet moonlight lies across the floor. A sealed opening is visible on the wall. What is behind it?',
    answerType: 'single',
    options: [
      { id: 'SEALED', ru: 'Запечатанный проход', en: 'A sealed passage' },
      { id: 'MIRROR', ru: 'Старое зеркало', en: 'An old mirror' },
      { id: 'PAINTING', ru: 'Картина с видом на улицу', en: 'A painting of the street' }
    ]
  },
  'reconstruct-light-signal': {
    titleRu: 'Сигнал света',
    titleEn: 'The Light Signal',
    promptRu: 'Лампа мигает три раза. В журнале на корпусе написано: сначала темнота, затем вспышка, после неё появляется тень. Восстановите последовательность.',
    promptEn: 'The lamp flashes three times. The note on its casing says: darkness first, then a flash, then a shadow. Restore the sequence.',
    answerType: 'order',
    options: [
      { id: 'DARK', ru: 'Темнота', en: 'Darkness' },
      { id: 'FLASH', ru: 'Вспышка', en: 'Flash' },
      { id: 'SHADOW', ru: 'Тень', en: 'Shadow' }
    ]
  },
  'discover-hidden-room-number': {
    titleRu: 'Номер комнаты',
    titleEn: 'The Room Number',
    promptRu: 'Под слоем краски проступает номер: сначала номер этого этажа, затем номер двери, которую отель скрывает. Введите четыре цифры.',
    promptEn: 'A number emerges beneath the paint: first this floor, then the hidden door number. Enter four digits.',
    answerType: 'text',
    maxLength: 4
  },
  'speak-with-the-echo': {
    titleRu: 'Разговор с эхом',
    titleEn: 'Speak with the Echo',
    promptRu: 'Эхо повторяет: «Я заперт на этаже, которого не существует». Назовите номер этажа, на котором вы находитесь.',
    promptEn: 'The echo repeats: "I am locked on the floor that does not exist." Enter the number of this floor.',
    answerType: 'text',
    maxLength: 2
  },
  'inspect-patient-chart': {
    titleRu: 'Медицинская карта',
    titleEn: 'The Patient File',
    promptRu: 'В карте пациента №13 есть три записи. Одна из них невозможна. Чего не хватает в карте?',
    promptEn: 'Patient 13’s file contains three entries. One detail is impossible. What is missing from the file?',
    answerType: 'single',
    options: [
      { id: 'NO-NAME', ru: 'Имени пациента', en: 'The patient’s name' },
      { id: 'DATE', ru: 'Даты рождения', en: 'Date of birth' },
      { id: 'DIAGNOSIS', ru: 'Диагноза', en: 'Diagnosis' }
    ]
  },
  'reconstruct-heartbeat': {
    titleRu: 'Последний пульс',
    titleEn: 'The Last Heartbeat',
    promptRu: 'Монитор сохранил четыре сигнала. Восстановите последовательность: длинный, короткий, короткий, длинный.',
    promptEn: 'The monitor saved four signals. Restore the sequence: long, short, short, long.',
    answerType: 'order',
    options: [
      { id: 'LONG', ru: 'Длинный сигнал', en: 'Long signal' },
      { id: 'SHORT', ru: 'Короткий сигнал', en: 'Short signal' }
    ]
  },
  'identify-patient-photo': {
    titleRu: 'Фотография пациента',
    titleEn: 'The Patient Photograph',
    promptRu: 'На фотографии лицо пациента закрыто отражением. Что на самом деле показывает снимок?',
    promptEn: 'A reflection covers the patient’s face. What does the photograph really show?',
    answerType: 'single',
    options: [
      { id: 'MIRROR', ru: 'Ваше лицо в отражении', en: 'Your face in the reflection' },
      { id: 'DOCTOR', ru: 'Лицо врача', en: 'The doctor’s face' },
      { id: 'EMPTY', ru: 'Пустую кровать', en: 'An empty bed' }
    ]
  },
  'open-ward-thirteen': {
    titleRu: 'Дверь палаты №13',
    titleEn: 'The Door to Ward 13',
    promptRu: 'Замок требует назвать того, кто записан пациентом в медицинской карте. Введите PLAYER.',
    promptEn: 'The lock asks for the name of the person registered as the patient. Enter PLAYER.',
    answerType: 'text',
    maxLength: 20
  },
  'inspect-final-shift-log': {
    titleRu: 'Журнал последней смены',
    titleEn: 'The Last Shift Log',
    promptRu: 'В журнале три записи. Одна датирована завтрашним днём. Найдите её — и выясните, что в ней написано.',
    promptEn: 'The log contains three entries. One is dated tomorrow. Find it and discover what it says.',
    answerType: 'single',
    options: [
      { id: 'YESTERDAY', ru: 'Вчера — Дежурный сдал ключи.', en: 'Yesterday — The guard handed in his keys.' },
      { id: 'TOMORROW', ru: 'Завтра — Дежурный так и не покинул пост.', en: 'Tomorrow — The guard never left his post.' },
      { id: 'TODAY', ru: 'Сегодня — Смена началась в 23:00.', en: 'Today — The shift began at 11:00 PM.' }
    ]
  },
  'restore-power-sequence': {
    titleRu: 'Система питания',
    titleEn: 'Power System',
    promptRu: 'Лифт обесточен. На схеме указана последовательность восстановления: генератор, щитовая, лифт. Повторите её.',
    promptEn: 'The elevator has no power. The diagram shows the restoration sequence: generator, switchboard, elevator. Repeat it.',
    answerType: 'order',
    options: [
      { id: 'GENERATOR', ru: 'Генератор', en: 'Generator' },
      { id: 'SWITCHBOARD', ru: 'Электрощитовая', en: 'Switchboard' },
      { id: 'ELEVATOR', ru: 'Лифт', en: 'Elevator' }
    ]
  },
  'identify-night-guard': {
    titleRu: 'Кто дежурил ночью?',
    titleEn: 'Who Was on Night Duty?',
    promptRu: 'На экране камеры виден силуэт за стойкой охраны. Сравните запись с фотографиями сотрудников. Кто находился на посту?',
    promptEn: 'A silhouette appears behind the security desk on the camera footage. Compare it with the staff photographs. Who was on duty?',
    answerType: 'single',
    options: [
      { id: 'GUARD', ru: 'Ночной охранник', en: 'The night guard' },
      { id: 'CLERK', ru: 'Администратор отеля', en: 'The hotel clerk' },
      { id: 'PLAYER', ru: 'Вы сами', en: 'You' }
    ]
  },
  'unlock-thirteenth-elevator': {
    titleRu: 'Лифт на тринадцатый',
    titleEn: 'The Elevator to the Thirteenth',
    promptRu: 'На панели два числа: номер этажа, на котором вы стоите, и номер этажа, которого не существует. Введите их подряд.',
    promptEn: 'The panel shows two numbers: the floor you are standing on, and the floor that does not exist. Enter them one after another.',
    answerType: 'text',
    maxLength: 4
  },
  'find-room-without-door': {
    titleRu: 'Комната без двери',
    titleEn: 'The Room Without a Door',
    promptRu: 'Перед вами стена, за которой слышно чьё-то дыхание. Двери нет. На штукатурке проступает слово. Что скрывает эта стена?',
    promptEn: 'You stand before a wall. Someone is breathing behind it. There is no door. A word appears beneath the plaster. What does the wall conceal?',
    answerType: 'single',
    options: [
      { id: 'DOOR', ru: 'Дверь', en: 'A door' },
      { id: 'WALL', ru: 'Саму стену', en: 'The wall itself' },
      { id: 'ROOM', ru: 'Пустую комнату', en: 'An empty room' }
    ]
  },
  'read-guest-archive': {
    titleRu: 'Архив посетителей',
    titleEn: 'The Guest Archive',
    promptRu: 'В архиве хранятся записи обо всех, кто когда-либо входил в отель. Последняя карточка заполнена вашим почерком. Кто указан в ней?',
    promptEn: 'The archive contains records of everyone who ever entered the hotel. The final card is written in your handwriting. Who is listed on it?',
    answerType: 'single',
    options: [
      { id: 'GUARD', ru: 'Ночной охранник', en: 'The night guard' },
      { id: 'PLAYER', ru: 'Вы сами', en: 'You' },
      { id: 'CLERK', ru: 'Администратор', en: 'The clerk' }
    ]
  },
  'rebuild-elevator-message': {
    titleRu: 'Голос из лифта',
    titleEn: 'The Voice in the Elevator',
    promptRu: 'Динамик произносит три слова. Они звучат как последнее сообщение, оставленное вам. Восстановите правильный порядок.',
    promptEn: 'The speaker repeats three words. They sound like a final message left for you. Restore the correct order.',
    answerType: 'order',
    options: [
      { id: 'YOU', ru: 'ТЫ', en: 'YOU' },
      { id: 'NEVER', ru: 'НИКОГДА', en: 'NEVER' },
      { id: 'LEFT', ru: 'НЕ УХОДИЛ', en: 'LEFT' }
    ]
  },
  'make-final-choice': {
    titleRu: 'Последняя запись',
    titleEn: 'The Final Record',
    promptRu: 'На панели остался один вопрос: «Ты действительно хочешь уйти?» Если готов закончить эту ночь, введи слово LEAVE.',
    promptEn: 'One question remains on the panel: "Do you really want to leave?" If you are ready to end this night, enter LEAVE.',
    answerType: 'text',
    maxLength: 20
  }
}

const words = {
  ru: {
    title: '13 этаж — не существует',
    loading: 'Отель просыпается…',
    intro: 'Вы приходите в себя в старом отеле. Свет мерцает. На стойке лежит ключ без номера.',
    settings: 'Настройки',
    language: 'Язык',
    signIn: 'Войти через Google',
    signOut: 'Выйти',
    submit: 'Проверить ответ',
    success: 'Ответ принят. Улика сохранена.',
    wrong: 'Ответ не подошёл. Попробуйте ещё раз.',
    answer: 'Введите ответ',
    close: 'Вернуться',
    checking: 'Проверяем…',
    empty: 'Пока здесь ничего нет.',
    needLogin: 'Войдите через Google, чтобы сохранить прогресс.',
    selectThree: 'Выберите ровно три предмета.',
    selectOrder: 'Нажимайте в правильном порядке',
    reset: 'Сбросить порядок',
    story: 'Исследовать',
    journal: 'Дневник',
    inventory: 'Вещи',
    floors: 'Этажи',
    locked: 'Закрыто',
    continue: 'Продолжить',
    newGame: 'Начать игру',
    investigate: 'Расследование',
    chapter: 'Текущая глава',
    evidence: 'Обнаружена улика',
    mainMenu: 'В главное меню',
    noMore: 'На этаже больше нечего искать.',
    lookAround: 'Осмотритесь. Важные предметы отмечены слабым свечением.'
  },
  en: {
    title: 'The 13th Floor Does Not Exist',
    loading: 'The hotel is waking…',
    intro: 'You wake up in an old hotel. The lights flicker. An unnumbered key rests on the desk.',
    settings: 'Settings',
    language: 'Language',
    signIn: 'Sign in with Google',
    signOut: 'Sign out',
    submit: 'Check answer',
    success: 'Answer accepted. Clue saved.',
    wrong: 'Incorrect answer. Try again.',
    answer: 'Enter answer',
    close: 'Return',
    checking: 'Checking…',
    empty: 'Nothing here yet.',
    needLogin: 'Sign in with Google to save your progress.',
    selectThree: 'Select exactly three objects.',
    selectOrder: 'Tap in the correct order',
    reset: 'Reset order',
    story: 'Explore',
    journal: 'Journal',
    inventory: 'Items',
    floors: 'Floors',
    locked: 'Locked',
    continue: 'Continue',
    newGame: 'New game',
    investigate: 'Investigation',
    chapter: 'Current chapter',
    evidence: 'Clue discovered',
    mainMenu: 'Main menu',
    noMore: 'Nothing more to find on this floor.',
    lookAround: 'Look around. Important objects carry a faint glow.'
  }
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() =>
    (localStorage.getItem('thirteen-language') as Lang) || 'ru'
  )
  const [tab, setTab] = useState<Tab>('story')
  const [floors, setFloors] = useState<Floor[]>([])
  const [currentFloor, setCurrentFloor] = useState(1)
  const [completed, setCompleted] = useState<string[]>([])
  const [failed, setFailed] = useState<string[]>(() =>
    JSON.parse(localStorage.getItem('thirteen-failed') || '[]')
  )
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [activeQuest, setActiveQuest] = useState<Quest | null>(null)
  const [answer, setAnswer] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [sequence, setSequence] = useState<string[]>([])
  const [result, setResult] = useState<'success' | 'wrong' | null>(null)
  const [resultMessage, setResultMessage] = useState('')
  const [settings, setSettings] = useState(false)
  const [gameStarted, setGameStarted] = useState(false)
  const [notice, setNotice] = useState('')

  const [showEnding, setShowEnding] = useState(false)
  const [endingStage, setEndingStage] = useState(0)

  const t = words[lang]
  const telegram = useMemo(() => window.Telegram?.WebApp, [])

  useEffect(() => {
    initTelegram()
  }, [])

  useEffect(() => {
    localStorage.setItem('thirteen-language', lang)
  }, [lang])

  const loadGame = useCallback(async () => {
    if (!supabase) {
      setLoading(false)
      setMessage('Supabase is not configured')
      return
    }

    setLoading(true)

    const [{ data: rows, error }, { data: sessionData }] = await Promise.all([
      supabase
        .from('floors')
        .select(`
          id, slug, sort_order,
          floor_translations!inner(language,title,summary),
          quests(id,slug,sort_order,is_required,quest_translations!inner(language,title,description))
        `)
        .eq('is_published', true)
        .eq('floor_translations.language', lang)
        .order('sort_order'),
      supabase.auth.getSession()
    ])

    if (error) {
      console.error(error)
      setMessage(error.message)
      setLoading(false)
      return
    }

    const mapped: Floor[] = (rows ?? []).map((floor: any) => {
      const translation = Array.isArray(floor.floor_translations)
        ? floor.floor_translations[0]
        : floor.floor_translations

      const quests = (floor.quests ?? []).map((quest: any) => {
        const tr = Array.isArray(quest.quest_translations)
          ? quest.quest_translations.find((item: any) => item.language === lang)
          : quest.quest_translations

        return {
          slug: quest.slug,
          title: tr?.title ?? quest.slug,
          description: tr?.description ?? '',
          sort_order: quest.sort_order,
          is_required: quest.is_required
        }
      }).sort((a: Quest, b: Quest) => a.sort_order - b.sort_order)

      return {
        id: floor.id,
        slug: floor.slug,
        title: translation?.title ?? `Floor ${floor.id}`,
        summary: translation?.summary ?? '',
        quests
      }
    }).sort((a, b) => a.id - b.id)

    setFloors(mapped)

    const session = sessionData.session
    setUser(session?.user ?? null)

    if (session?.access_token) {
      const { data, error: progressError } = await supabase.functions.invoke(
        'game-progress',
        {
          body: { action: 'load' },
          headers: { Authorization: `Bearer ${session.access_token}` }
        }
      )

      if (progressError || data?.error) {
        setMessage(data?.error || progressError?.message || t.wrong)
      } else {
        setCurrentFloor(Number(data?.progress?.current_floor ?? 1))

        const done = (data?.quests ?? [])
          .filter((item: any) => item.status === 'completed')
          .map((item: any) => {
            const relation = Array.isArray(item.quests)
              ? item.quests[0]
              : item.quests
            return relation?.slug ?? null
          })
          .filter(Boolean)

        setCompleted(done)

        // Если последнее задание уже было пройдено раньше,
        // показываем концовку автоматически при загрузке прогресса.
        if (
          done.includes('make-final-choice') &&
          localStorage.getItem('thirteen-ending-seen') !== 'true'
        ) {
          setEndingStage(0)
          setShowEnding(true)
        }
      }
    } else {
      setCurrentFloor(1)

      const localCompleted: string[] = JSON.parse(
        localStorage.getItem('thirteen-completed') || '[]'
      )

      setCompleted(localCompleted)

      if (
        localCompleted.includes('make-final-choice') &&
        localStorage.getItem('thirteen-ending-seen') !== 'true'
      ) {
        setEndingStage(0)
        setShowEnding(true)
      }
    }

    setLoading(false)
  }, [lang, t.wrong])

  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return
    }

    void loadGame()

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setTimeout(() => void loadGame(), 0)
    })

    return () => listener.subscription.unsubscribe()
  }, [loadGame])

  const activeFloor = floors.find(floor => floor.id === currentFloor) ?? floors[0]
  const floorQuests = activeFloor?.quests ?? []

  const questStatusClass = (slug: string) => {
    if (completed.includes(slug)) return ' status-completed'
    if (failed.includes(slug)) return ' status-failed'
    return ''
  }

  const doneCount = floorQuests.filter(quest =>
    completed.includes(quest.slug)
  ).length

  const login = async () => {
    if (!supabase) {
      setMessage('Supabase is not configured')
      return
    }

    if (user) {
      await supabase.auth.signOut()
      setMessage('')
      return
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin }
    })

    if (error) setMessage(error.message)
  }

  const openQuest = (quest: Quest) => {
    setActiveQuest(quest)
    setAnswer('')
    setSelected([])
    setSequence([])
    setResult(null)
    setResultMessage('')
  }

  const closeQuest = () => {
    setActiveQuest(null)
    setAnswer('')
    setSelected([])
    setSequence([])
    setResult(null)
    setResultMessage('')
  }

  const openBySlug = (slug: string) => {
    const quest = floorQuests.find(quest => quest.slug === slug)

    if (!quest) {
      setNotice(lang === 'ru'
        ? 'Эта часть этажа пока недоступна.'
        : 'This part of the floor is not available yet.')
      return
    }

    if (completed.includes(slug)) {
      setNotice(lang === 'ru'
        ? 'Эта улика уже записана.'
        : 'This clue is already recorded.')
      return
    }

    openQuest(quest)
  }

  const toggleOption = (id: string, game: MiniGame) => {
    setResult(null)
    setResultMessage('')

    if (game.answerType === 'multi') {
      setSelected(old => old.includes(id)
        ? old.filter(item => item !== id)
        : [...old, id])
    } else if (game.answerType === 'order') {
      setSequence(old => {
        if (
          activeQuest?.slug === 'follow-the-whisper' ||
          activeQuest?.slug === 'reconstruct-heartbeat'
        ) {
          return [...old, id]
        }
        return old.includes(id) ? old : [...old, id]
      })
    } else {
      setSelected([id])
    }
  }

  const submitAnswer = async () => {
    if (!activeQuest || !activeFloor || !supabase) return

    const game = miniGames[activeQuest.slug]
    if (!game) return

    if (game.answerType === 'multi' && selected.length !== 3) {
      setResult('wrong')
      setResultMessage(t.selectThree)
      return
    }

    const requiredSequenceLength =
      activeQuest.slug === 'reconstruct-heartbeat' ? 4 : 3

    if (
      game.answerType === 'order' &&
      sequence.length !== requiredSequenceLength
    ) return

    const submitted = activeQuest.slug === 'inspect-reception'
      ? ['key', 'ledger', 'photo'].filter(id => selected.includes(id)).join('|')
      : game.answerType === 'multi'
        ? [...selected].sort().join('|')
        : game.answerType === 'order'
          ? sequence.join(',')
          : game.answerType === 'single'
            ? selected[0] ?? ''
            : answer.trim().toUpperCase()

    if (!submitted) return

    setBusy(true)
    setResult(null)
    setResultMessage('')

    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession()

      if (sessionError) throw new Error(sessionError.message)

      const token = sessionData.session?.access_token
      if (!token) throw new Error(t.needLogin)

      const { data, error } = await supabase.functions.invoke('game-progress', {
        body: {
          action: 'complete_minigame',
          floorId: activeFloor.id,
          questSlug: activeQuest.slug,
          answer: submitted
        },
        headers: { Authorization: `Bearer ${token}` }
      })

      if (error || data?.error) {
        throw new Error(data?.error || error?.message || t.wrong)
      }

      setResult('success')
      setResultMessage(t.success)

      setFailed(old => {
        const next = old.filter(slug => slug !== activeQuest.slug)
        localStorage.setItem('thirteen-failed', JSON.stringify(next))
        return next
      })

      setCompleted(old => {
        const next = old.includes(activeQuest.slug)
          ? old
          : [...old, activeQuest.slug]
        localStorage.setItem('thirteen-completed', JSON.stringify(next))
        return next
      })

      if (data?.progress?.current_floor) {
        setCurrentFloor(Number(data.progress.current_floor))
      }

      await loadGame()

      if (activeQuest.slug === 'make-final-choice') {
        closeQuest()
        setEndingStage(0)
        setShowEnding(true)
      }
    } catch (error) {
      console.error('Minigame submission failed:', error)

      setFailed(old => {
        const next = old.includes(activeQuest.slug)
          ? old
          : [...old, activeQuest.slug]
        localStorage.setItem('thirteen-failed', JSON.stringify(next))
        return next
      })

      setResult('wrong')
      setResultMessage(error instanceof Error ? error.message : t.wrong)
    } finally {
      setBusy(false)
    }
  }

  const renderMiniGame = () => {
    if (!activeQuest) return null

    const game = miniGames[activeQuest.slug]
    if (!game) return <p>{t.wrong}</p>

    const options = game.options ?? []
    const active = game.answerType === 'order' ? sequence : selected
    const requiredSequenceLength =
      activeQuest.slug === 'reconstruct-heartbeat' ? 4 : 3

    return (
      <div className="minigame">
        <h2>{lang === 'ru' ? game.titleRu : game.titleEn}</h2>

        <p className="intro">
          {lang === 'ru' ? game.promptRu : game.promptEn}
        </p>

        {game.answerType === 'text' && (
          <input
            className="answer-input"
            type="text"
            value={answer}
            maxLength={game.maxLength ?? 40}
            onChange={event => {
              const value = (
                activeQuest.slug === 'open-ward-thirteen' ||
                activeQuest.slug === 'make-final-choice'
              )
                ? event.target.value.toUpperCase()
                : event.target.value

              setAnswer(value)
              setResult(null)
              setResultMessage('')
            }}
            placeholder={t.answer}
            inputMode={
              activeQuest.slug === 'open-ward-thirteen' ||
              activeQuest.slug === 'make-final-choice'
                ? 'text'
                : 'numeric'
            }
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
          />
        )}

        {game.answerType === 'order' && (
          <p className="section-label">{t.selectOrder}</p>
        )}

        <div className="mini-options">
          {options.map((option, index) => {
            const isSelected = active.includes(option.id)
            const order = sequence.indexOf(option.id)
            const canRepeat =
              activeQuest.slug === 'follow-the-whisper' ||
              activeQuest.slug === 'reconstruct-heartbeat'

            return (
              <button
                key={option.id}
                className={`mini-option ${isSelected ? 'selected' : ''}`}
                onClick={() => toggleOption(option.id, game)}
                disabled={
                  game.answerType === 'order' &&
                  isSelected &&
                  !canRepeat
                }
              >
                <span className="mini-number">
                  {game.answerType === 'order' && isSelected
                    ? order + 1
                    : String(index + 1).padStart(2, '0')}
                </span>
                <span>{lang === 'ru' ? option.ru : option.en}</span>
                {isSelected && <Check size={16} />}
              </button>
            )
          })}
        </div>

        {game.answerType === 'order' && sequence.length > 0 && (
          <div className="section-label">
            {lang === 'ru' ? 'Ваша последовательность: ' : 'Your sequence: '}
            {sequence.map((id, index) => (
              <span key={`${id}-${index}`}>
                {index > 0 ? ' → ' : ''}
                {options.find(option => option.id === id)?.[lang] ?? id}
              </span>
            ))}
          </div>
        )}

        {game.answerType === 'multi' && (
          <p className="section-label">
            {selected.length}/3 {lang === 'ru' ? 'предмета выбрано' : 'objects selected'}
          </p>
        )}

        {game.answerType === 'order' && sequence.length > 0 && (
          <button
            className="secondary-action"
            onClick={() => {
              setSequence([])
              setResult(null)
              setResultMessage('')
            }}
          >
            {t.reset}
          </button>
        )}

        {result && (
          <div className={`result ${result === 'wrong' ? 'error-result' : 'success-result'}`}>
            {result === 'success' && <Check size={18} />}
            {resultMessage}
          </div>
        )}

        {result !== 'success' ? (
          <button
            className="primary"
            onClick={() => void submitAnswer()}
            disabled={
              busy ||
              (game.answerType === 'text'
                ? !answer.trim()
                : game.answerType === 'multi'
                  ? selected.length !== 3
                  : game.answerType === 'order'
                    ? sequence.length !== requiredSequenceLength
                    : selected.length === 0)
            }
          >
            {busy ? t.checking : t.submit}
            <ChevronRight size={17} />
          </button>
        ) : (
          <button className="primary" onClick={closeQuest}>
            {t.continue}
            <ChevronRight size={17} />
          </button>
        )}

        <button className="secondary-action" onClick={closeQuest}>
          <ArrowLeft size={15} />
          {t.close}
        </button>
      </div>
    )
  }

  if (loading) {
    return (
      <main className="loading-screen">
        <div className="loading-sigil">13</div>
        <p>{t.loading}</p>
      </main>
    )
  }

  if (showEnding) {
    return (
      <main
        className="game-shell"
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '28px 22px',
          background:
            'radial-gradient(ellipse at 50% 35%, rgba(198,166,112,0.13), transparent 55%), #090a0b'
        }}
      >
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          style={{
            width: '100%',
            maxWidth: '520px',
            textAlign: 'center',
            color: '#e8dcc8',
            padding: '30px 8px'
          }}
        >
          <div
            style={{
              color: '#b99b6d',
              fontSize: '10px',
              letterSpacing: '5px',
              marginBottom: '28px'
            }}
          >
            THE END · 13
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.1 }}
            style={{
              width: '92px',
              height: '92px',
              border: '1px solid rgba(198,166,112,0.55)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 30px',
              color: '#c6a670',
              fontFamily: 'serif',
              fontSize: '42px',
              boxShadow: '0 0 45px rgba(198,166,112,0.12)'
            }}
          >
            13
          </motion.div>

          {endingStage === 0 && (
            <>
              <p
                style={{
                  color: '#b99b6d',
                  fontSize: '10px',
                  letterSpacing: '4px',
                  marginBottom: '18px'
                }}
              >
                {lang === 'ru' ? 'ПОСЛЕДНЯЯ ГЛАВА' : 'THE FINAL CHAPTER'}
              </p>

              <h1
                style={{
                  fontFamily: 'Georgia, serif',
                  fontWeight: 400,
                  fontSize: 'clamp(29px, 8vw, 42px)',
                  lineHeight: 1.2,
                  margin: '0 0 26px'
                }}
              >
                {lang === 'ru' ? 'Ты наконец-то выбрался.' : 'You finally made it out.'}
              </h1>

              <div
                style={{
                  color: '#bcb2a3',
                  fontSize: '14px',
                  lineHeight: 1.9,
                  whiteSpace: 'pre-line'
                }}
              >
                {lang === 'ru'
                  ? `Позади остались коридоры, закрытые двери, чужие голоса и этаж, которого никогда не существовало.

Мы не знаем, что ты чувствовал, проходя этот путь. Но знаем одно — без тебя эта история так и осталась бы незаконченной.

Спасибо, что был с нами от первой двери до последней.
Спасибо за терпение, любопытство и смелость.

Ты прошёл путь, который не каждый смог бы закончить.

Береги себя. И помни…

Не каждый отель отпускает своих гостей.
Но этот — отпустил.

Конец.`
                  : `The corridors, locked doors, strange voices, and the floor that never existed are finally behind you.

We do not know what you felt along the way. But we know one thing — without you, this story would have remained unfinished.

Thank you for staying with us from the first door to the last.
Thank you for your patience, curiosity, and courage.

You completed a journey not everyone could finish.

Take care. And remember…

Not every hotel lets its guests leave.
But this one did.

The End.`}
              </div>

              <button
                onClick={() => setEndingStage(1)}
                style={{
                  width: '100%',
                  padding: '16px 20px',
                  border: '1px solid rgba(198,166,112,0.55)',
                  background: 'rgba(198,166,112,0.12)',
                  color: '#e8d5b5',
                  fontSize: '11px',
                  letterSpacing: '2px',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                  marginTop: '32px'
                }}
              >
                {lang === 'ru' ? 'Посмотреть титры' : 'View credits'}
                <ChevronRight size={16} style={{ verticalAlign: 'middle', marginLeft: '8px' }} />
              </button>
            </>
          )}

          {endingStage === 1 && (
            <>
              <p
                style={{
                  color: '#b99b6d',
                  fontSize: '10px',
                  letterSpacing: '4px',
                  marginBottom: '18px'
                }}
              >
                {lang === 'ru' ? 'ТИТРЫ' : 'CREDITS'}
              </p>

              <h1
                style={{
                  fontFamily: 'Georgia, serif',
                  fontWeight: 400,
                  fontSize: 'clamp(27px, 7vw, 38px)',
                  lineHeight: 1.2,
                  margin: '0 0 30px'
                }}
              >
                13 этаж — не существует
              </h1>

              <div
                style={{
                  color: '#bcb2a3',
                  fontSize: '14px',
                  lineHeight: 2.2
                }}
              >
                <p>{lang === 'ru' ? 'История, которую ты помог закончить' : 'A story you helped bring to its end'}</p>
                <p>{lang === 'ru' ? 'Создано для тех, кто не боится открывать двери' : 'Made for those who are not afraid to open doors'}</p>
                <p>{lang === 'ru' ? 'Спасибо каждому, кто дошёл до последнего этажа' : 'Thank you to everyone who reached the final floor'}</p>
              </div>

              <button
                onClick={() => setEndingStage(2)}
                style={{
                  width: '100%',
                  padding: '16px 20px',
                  border: '1px solid rgba(198,166,112,0.55)',
                  background: 'rgba(198,166,112,0.12)',
                  color: '#e8d5b5',
                  fontSize: '11px',
                  letterSpacing: '2px',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                  marginTop: '32px'
                }}
              >
                {lang === 'ru' ? 'Открыть секретное послание' : 'Read the secret message'}
                <ChevronRight size={16} style={{ verticalAlign: 'middle', marginLeft: '8px' }} />
              </button>
            </>
          )}

          {endingStage === 2 && (
            <>
              <p
                style={{
                  color: '#b99b6d',
                  fontSize: '10px',
                  letterSpacing: '4px',
                  marginBottom: '18px'
                }}
              >
                {lang === 'ru' ? 'СЕКРЕТНОЕ ПОСЛАНИЕ' : 'SECRET MESSAGE'}
              </p>

              <h1
                style={{
                  fontFamily: 'Georgia, serif',
                  fontWeight: 400,
                  fontSize: 'clamp(29px, 8vw, 42px)',
                  lineHeight: 1.2,
                  margin: '0 0 30px'
                }}
              >
                {lang === 'ru' ? 'Последняя запись' : 'The Last Entry'}
              </h1>

              <div
                style={{
                  color: '#bcb2a3',
                  fontSize: '15px',
                  lineHeight: 2
                }}
              >
                <p>
                  {lang === 'ru'
                    ? 'Ты думал, что это ты покинул отель?'
                    : 'Did you think you were the one who left the hotel?'}
                </p>

                <p>
                  {lang === 'ru'
                    ? 'Когда ты закрыл последнюю дверь, в журнале регистрации появилась новая запись.'
                    : 'When you closed the last door, a new entry appeared in the guest register.'}
                </p>

                <p
                  style={{
                    color: '#d9bd91',
                    fontFamily: 'Georgia, serif',
                    fontSize: '20px',
                    fontStyle: 'italic',
                    margin: '28px 0'
                  }}
                >
                  {lang === 'ru'
                    ? '«Следующий гость уже у двери».'
                    : '"The next guest is already at the door."'}
                </p>

                <p
                  style={{
                    color: '#b99b6d',
                    fontSize: '10px',
                    letterSpacing: '5px',
                    marginTop: '35px'
                  }}
                >
                  {lang === 'ru' ? 'КОНЕЦ' : 'THE END'}
                </p>
              </div>

              <button
                onClick={() => {
                  localStorage.setItem('thirteen-ending-seen', 'true')
                  setShowEnding(false)
                  setEndingStage(0)
                  setGameStarted(false)
                  setTab('story')
                  setActiveQuest(null)
                  setSettings(false)
                  setNotice('')
                }}
                style={{
                  width: '100%',
                  padding: '17px 20px',
                  border: '1px solid rgba(198,166,112,0.65)',
                  background: 'rgba(198,166,112,0.16)',
                  color: '#e8d5b5',
                  fontSize: '11px',
                  letterSpacing: '2px',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                  marginTop: '30px'
                }}
              >
                {t.mainMenu}
              </button>
            </>
          )}
        </motion.section>
      </main>
    )
  }

  return (
    <main className="game-shell">
      {!gameStarted ? (
        <motion.section
          className="title-screen"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <div className="title-grain" />
          <div className="title-topline">
            <span>AN INTERACTIVE NIGHTMARE</span>
            <span>EST. 1927</span>
          </div>
          <div className="title-emblem">
            <span>13</span>
            <i />
          </div>
          <div className="title-copy">
            <p className="title-kicker">
              {lang === 'ru'
                ? 'НЕ ВСЁ, ЧТО ИСЧЕЗЛО, ЗАБЫТО'
                : 'NOT EVERYTHING LOST IS FORGOTTEN'}
            </p>
            <h1>
              {lang === 'ru'
                ? <>13 этаж<br /><em>не существует</em></>
                : <>THE 13TH FLOOR<br /><em>DOES NOT EXIST</em></>}
            </h1>
            <p className="title-sub">
              {lang === 'ru'
                ? 'Некоторые двери лучше не открывать.'
                : 'Some doors are better left unopened.'}
            </p>
          </div>
          <div className="title-actions">
            <button
              className="game-primary"
              onClick={() => {
                setGameStarted(true)
                setTab('story')
                setSettings(false)
              }}
            >
              <span>{t.continue}</span>
              <ChevronRight size={18} />
            </button>
            <button
              className="game-secondary"
              onClick={() => {
                setGameStarted(true)
                setTab('story')
              }}
            >
              {t.newGame}
            </button>
            <button
              className="title-settings"
              onClick={() => setSettings(true)}
              aria-label={t.settings}
              title={t.settings}
            >
              <SettingsIcon size={19} />
            </button>
          </div>
          <div className="title-bottom">
            <span>NO SUCH FLOOR</span>
            <span>V 1.0.13</span>
          </div>
        </motion.section>
      ) : (
        <>
          <header className="game-topbar">
            <button className="game-mark" onClick={() => setGameStarted(false)}>
              13
            </button>
            <div className="game-location">
              <span>
                {lang === 'ru' ? 'СТАРЫЙ ОТЕЛЬ «АВРОРА»' : 'THE OLD AURORA HOTEL'}
              </span>
              <b>
                {(lang === 'ru' ? 'ЭТАЖ ' : 'FLOOR ') +
                  String(currentFloor).padStart(2, '0')}
              </b>
            </div>
            <button
              className="round-control"
              onClick={() => setSettings(true)}
              aria-label={t.settings}
              title={t.settings}
            >
              <SettingsIcon size={18} />
            </button>
          </header>

          <section className={`world-scene floor-scene floor-${currentFloor}`}>
            <div className="scene-image" />
            <div className="scene-atmosphere" />
            <div className="scene-topline">
              <span><i className="live-dot" />23:17 · {lang === 'ru' ? 'НОЧЬ' : 'NIGHT'}</span>
              <span>RECORD 01</span>
            </div>

            {currentFloor === 1 && (
              <div className="scene-hotspots">
                <button className={`hotspot desk-hotspot${questStatusClass('inspect-reception')}`} onClick={() => openBySlug('inspect-reception')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'СТОЙКА' : 'RECEPTION'}</span>
                </button>
                <button className={`hotspot clerk-hotspot${questStatusClass('talk-to-clerk')}`} onClick={() => openBySlug('talk-to-clerk')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'АДМИНИСТРАТОР' : 'THE CLERK'}</span>
                </button>
                <button className={`hotspot lift-hotspot${questStatusClass('find-elevator-page')}`} onClick={() => openBySlug('find-elevator-page')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ЛИФТ' : 'ELEVATOR'}</span>
                </button>
              </div>
            )}

            {currentFloor === 2 && (
              <div className="scene-hotspots">
                <button className={`hotspot corridor-hotspot${questStatusClass('examine-corridor')}`} onClick={() => openBySlug('examine-corridor')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'НОМЕРА' : 'ROOM NUMBERS'}</span>
                </button>
                <button className={`hotspot room-hotspot${questStatusClass('check-room-1208')}`} onClick={() => openBySlug('check-room-1208')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">1208</span>
                </button>
                <button className={`hotspot whisper-hotspot${questStatusClass('follow-the-whisper')}`} onClick={() => openBySlug('follow-the-whisper')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ШЁПОТ' : 'WHISPER'}</span>
                </button>
                <button className={`hotspot wall-hotspot${questStatusClass('find-hidden-plan')}`} onClick={() => openBySlug('find-hidden-plan')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'СТЕНА' : 'WALL'}</span>
                </button>
              </div>
            )}

            {currentFloor === 3 && (
              <div className="scene-hotspots">
                <button className={`hotspot map-hotspot${questStatusClass('inspect-the-floor-plan')}`} onClick={() => openBySlug('inspect-the-floor-plan')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ПЛАН ЭТАЖА' : 'FLOOR PLAN'}</span>
                </button>
                <button className={`hotspot room1313-hotspot${questStatusClass('enter-room-1313')}`} onClick={() => openBySlug('enter-room-1313')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">1313</span>
                </button>
                <button className={`hotspot diary-hotspot${questStatusClass('read-tomorrows-entry')}`} onClick={() => openBySlug('read-tomorrows-entry')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ДНЕВНИК' : 'DIARY'}</span>
                </button>
                <button className={`hotspot book-hotspot${questStatusClass('find-the-original-guestbook')}`} onClick={() => openBySlug('find-the-original-guestbook')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'СТАРЫЙ ЖУРНАЛ' : 'GUESTBOOK'}</span>
                </button>
              </div>
            )}

            {currentFloor === 4 && (
              <div className="scene-hotspots">
                <button className={`hotspot map-hotspot${questStatusClass('stair-wet-tracks')}`} onClick={() => openBySlug('stair-wet-tracks')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'МОКРЫЕ СЛЕДЫ' : 'WET FOOTPRINTS'}</span>
                </button>
                <button className={`hotspot room1313-hotspot${questStatusClass('inspect-fire-plan')}`} onClick={() => openBySlug('inspect-fire-plan')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ПОЖАРНАЯ СХЕМА' : 'FIRE PLAN'}</span>
                </button>
                <button className={`hotspot diary-hotspot${questStatusClass('follow-stair-echo')}`} onClick={() => openBySlug('follow-stair-echo')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ШУМ ШАГОВ' : 'FOOTSTEPS'}</span>
                </button>
                <button className={`hotspot book-hotspot${questStatusClass('open-unmarked-door')}`} onClick={() => openBySlug('open-unmarked-door')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ДВЕРЬ БЕЗ НОМЕРА' : 'UNMARKED DOOR'}</span>
                </button>
              </div>
            )}

            {currentFloor === 5 && (
              <div className="scene-hotspots">
                <button className={`hotspot map-hotspot${questStatusClass('inspect-guest-ledger')}`} onClick={() => openBySlug('inspect-guest-ledger')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ЖУРНАЛ ГОСТЕЙ' : 'GUEST REGISTRY'}</span>
                </button>
                <button className={`hotspot room1313-hotspot${questStatusClass('restore-archive-recording')}`} onClick={() => openBySlug('restore-archive-recording')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ДИКТОФОН' : 'RECORDER'}</span>
                </button>
                <button className={`hotspot diary-hotspot${questStatusClass('identify-unknown-guest')}`} onClick={() => openBySlug('identify-unknown-guest')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ФОТОГРАФИИ' : 'PHOTOGRAPHS'}</span>
                </button>
                <button className={`hotspot book-hotspot${questStatusClass('open-personal-file')}`} onClick={() => openBySlug('open-personal-file')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ЛИЧНОЕ ДЕЛО' : 'PERSONAL FILE'}</span>
                </button>
              </div>
            )}

            {currentFloor === 6 && (
              <div className="scene-hotspots">
                <button className={`hotspot map-hotspot${questStatusClass('inspect-shifting-numbers')}`} onClick={() => openBySlug('inspect-shifting-numbers')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ТАБЛИЧКИ' : 'DOOR SIGNS'}</span>
                </button>
                <button className={`hotspot room1313-hotspot${questStatusClass('rebuild-yesterdays-entry')}`} onClick={() => openBySlug('rebuild-yesterdays-entry')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ДНЕВНИК' : 'DIARY'}</span>
                </button>
                <button className={`hotspot diary-hotspot${questStatusClass('identify-the-double')}`} onClick={() => openBySlug('identify-the-double')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ЗЕРКАЛО' : 'MIRROR'}</span>
                </button>
                <button className={`hotspot book-hotspot${questStatusClass('unlock-tomorrows-room')}`} onClick={() => openBySlug('unlock-tomorrows-room')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'КОМНАТА' : 'THE ROOM'}</span>
                </button>
              </div>
            )}

            {currentFloor === 7 && (
              <div className="scene-hotspots">
                <button className={`hotspot map-hotspot${questStatusClass('inspect-observation-monitors')}`} onClick={() => openBySlug('inspect-observation-monitors')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'МОНИТОРЫ' : 'MONITORS'}</span>
                </button>
                <button className={`hotspot room1313-hotspot${questStatusClass('reconstruct-night-shift')}`} onClick={() => openBySlug('reconstruct-night-shift')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ЖУРНАЛ ОХРАНЫ' : 'SECURITY LOG'}</span>
                </button>
                <button className={`hotspot diary-hotspot${questStatusClass('identify-the-observer')}`} onClick={() => openBySlug('identify-the-observer')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ФОТОГРАФИЯ' : 'PHOTOGRAPH'}</span>
                </button>
                <button className={`hotspot book-hotspot${questStatusClass('disable-observation-system')}`} onClick={() => openBySlug('disable-observation-system')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ТЕРМИНАЛ' : 'TERMINAL'}</span>
                </button>
              </div>
            )}

            {currentFloor === 8 && (
              <div className="scene-hotspots">
                <button className={`hotspot map-hotspot${questStatusClass('inspect-staff-roster')}`} onClick={() => openBySlug('inspect-staff-roster')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ТАБЕЛЬ' : 'ROSTER'}</span>
                </button>
                <button className={`hotspot room1313-hotspot${questStatusClass('reconstruct-night-round')}`} onClick={() => openBySlug('reconstruct-night-round')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ЖУРНАЛ СМЕНЫ' : 'SHIFT LOG'}</span>
                </button>
                <button className={`hotspot diary-hotspot${questStatusClass('trace-service-elevator')}`} onClick={() => openBySlug('trace-service-elevator')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ПЛАН ПОМЕЩЕНИЙ' : 'FLOOR PLAN'}</span>
                </button>
                <button className={`hotspot book-hotspot${questStatusClass('open-staff-locker')}`} onClick={() => openBySlug('open-staff-locker')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ШКАФЧИК' : 'LOCKER'}</span>
                </button>
              </div>
            )}

            {currentFloor === 9 && (
              <div className="scene-hotspots">
                <button className={`hotspot map-hotspot${questStatusClass('identify-erased-guest')}`} onClick={() => openBySlug('identify-erased-guest')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'СПИСОК ГОСТЕЙ' : 'GUEST LIST'}</span>
                </button>
                <button className={`hotspot room1313-hotspot${questStatusClass('trace-wall-voices')}`} onClick={() => openBySlug('trace-wall-voices')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ДИКТОФОН' : 'RECORDER'}</span>
                </button>
                <button className={`hotspot diary-hotspot${questStatusClass('decode-hidden-message')}`} onClick={() => openBySlug('decode-hidden-message')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'СТЕНА' : 'THE WALL'}</span>
                </button>
                <button className={`hotspot book-hotspot${questStatusClass('answer-the-keeper')}`} onClick={() => openBySlug('answer-the-keeper')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ГОЛОС' : 'THE VOICE'}</span>
                </button>
              </div>
            )}

            {currentFloor === 10 && (
              <div className="scene-hotspots">
                <button className={`hotspot map-hotspot${questStatusClass('inspect-windowless-room')}`} onClick={() => openBySlug('inspect-windowless-room')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ЗАПЕЧАТАННЫЙ ПРОЁМ' : 'SEALED PASSAGE'}</span>
                </button>
                <button className={`hotspot room1313-hotspot${questStatusClass('reconstruct-light-signal')}`} onClick={() => openBySlug('reconstruct-light-signal')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ЛАМПА' : 'THE LAMP'}</span>
                </button>
                <button className={`hotspot diary-hotspot${questStatusClass('discover-hidden-room-number')}`} onClick={() => openBySlug('discover-hidden-room-number')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'НОМЕР ПОД КРАСКОЙ' : 'HIDDEN NUMBER'}</span>
                </button>
                <button className={`hotspot book-hotspot${questStatusClass('speak-with-the-echo')}`} onClick={() => openBySlug('speak-with-the-echo')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ЭХО' : 'THE ECHO'}</span>
                </button>
              </div>
            )}

            {currentFloor === 11 && (
              <div className="scene-hotspots">
                <button className={`hotspot map-hotspot${questStatusClass('inspect-patient-chart')}`} onClick={() => openBySlug('inspect-patient-chart')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'МЕДИЦИНСКАЯ КАРТА' : 'PATIENT FILE'}</span>
                </button>
                <button className={`hotspot room1313-hotspot${questStatusClass('reconstruct-heartbeat')}`} onClick={() => openBySlug('reconstruct-heartbeat')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'МОНИТОР' : 'HEART MONITOR'}</span>
                </button>
                <button className={`hotspot diary-hotspot${questStatusClass('identify-patient-photo')}`} onClick={() => openBySlug('identify-patient-photo')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ФОТОГРАФИЯ' : 'PHOTOGRAPH'}</span>
                </button>
                <button className={`hotspot book-hotspot${questStatusClass('open-ward-thirteen')}`} onClick={() => openBySlug('open-ward-thirteen')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ПАЛАТА №13' : 'WARD 13'}</span>
                </button>
              </div>
            )}

            {currentFloor === 12 && (
              <div className="scene-hotspots">
                <button className={`hotspot map-hotspot${questStatusClass('inspect-final-shift-log')}`} onClick={() => openBySlug('inspect-final-shift-log')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ЖУРНАЛ СМЕНЫ' : 'SHIFT LOG'}</span>
                </button>
                <button className={`hotspot room1313-hotspot${questStatusClass('restore-power-sequence')}`} onClick={() => openBySlug('restore-power-sequence')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'СИСТЕМА ПИТАНИЯ' : 'POWER SYSTEM'}</span>
                </button>
                <button className={`hotspot diary-hotspot${questStatusClass('identify-night-guard')}`} onClick={() => openBySlug('identify-night-guard')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'МОНИТОР ОХРАНЫ' : 'SECURITY MONITOR'}</span>
                </button>
                <button className={`hotspot book-hotspot${questStatusClass('unlock-thirteenth-elevator')}`} onClick={() => openBySlug('unlock-thirteenth-elevator')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ПАНЕЛЬ ЛИФТА' : 'ELEVATOR PANEL'}</span>
                </button>
              </div>
            )}

            {currentFloor === 13 && (
              <div className="scene-hotspots">
                <button className={`hotspot map-hotspot${questStatusClass('find-room-without-door')}`} onClick={() => openBySlug('find-room-without-door')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'СТЕНА БЕЗ ДВЕРИ' : 'DOORLESS WALL'}</span>
                </button>
                <button className={`hotspot room1313-hotspot${questStatusClass('read-guest-archive')}`} onClick={() => openBySlug('read-guest-archive')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'АРХИВ ГОСТЕЙ' : 'GUEST ARCHIVE'}</span>
                </button>
                <button className={`hotspot diary-hotspot${questStatusClass('rebuild-elevator-message')}`} onClick={() => openBySlug('rebuild-elevator-message')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ГОЛОС ИЗ ЛИФТА' : 'ELEVATOR VOICE'}</span>
                </button>
                <button className={`hotspot book-hotspot${questStatusClass('make-final-choice')}`} onClick={() => openBySlug('make-final-choice')}>
                  <span className="hotspot-ring" />
                  <span className="hotspot-label">{lang === 'ru' ? 'ПОСЛЕДНЯЯ ЗАПИСЬ' : 'FINAL RECORD'}</span>
                </button>
              </div>
            )}

            <div className="scene-caption">
              <div className="scene-chapter">{t.chapter}</div>
              <h1>{activeFloor?.title ?? t.title}</h1>
              <p>{activeFloor?.summary || t.intro}</p>
            </div>
            <div className="scene-edge" />
          </section>

          <section className="game-status">
            <div className="status-copy">
              <span>{t.investigate}</span>
              <b>{doneCount}<small> / {floorQuests.length}</small></b>
            </div>
            <div className="game-progress">
              <i style={{
                width: (floorQuests.length ? doneCount / floorQuests.length * 100 : 0) + '%'
              }} />
            </div>
            <p>{doneCount === floorQuests.length ? t.noMore : t.lookAround}</p>
          </section>

          {notice && (
            <button className="scene-notice" onClick={() => setNotice('')}>
              {notice}<X size={14} />
            </button>
          )}

          {message && (
            <button className="scene-notice error-notice" onClick={() => setMessage('')}>
              {message}<X size={14} />
            </button>
          )}

          <nav className="game-nav">
            <button className={tab === 'story' ? 'active' : ''} onClick={() => setTab('story')}>
              <Eye size={18} /><span>{t.story}</span>
            </button>
            <button className={tab === 'journal' ? 'active' : ''} onClick={() => setTab('journal')}>
              <BookOpen size={18} /><span>{t.journal}</span>
            </button>
            <button className={tab === 'inventory' ? 'active' : ''} onClick={() => setTab('inventory')}>
              <Package size={18} /><span>{t.inventory}</span>
            </button>
            <button className={tab === 'floors' ? 'active' : ''} onClick={() => setTab('floors')}>
              <LockKeyhole size={18} /><span>{t.floors}</span>
            </button>
          </nav>

          <AnimatePresence>
            {tab !== 'story' && (
              <motion.div
                className="game-overlay"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setTab('story')}
              >
                <motion.section
                  className="game-panel"
                  initial={{ y: 35, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 25, opacity: 0 }}
                  onClick={event => event.stopPropagation()}
                >
                  <div className="panel-heading">
                    <span>
                      {tab === 'journal' ? 'PERSONAL NOTES' : tab === 'inventory' ? 'COLLECTED ITEMS' : 'THE BUILDING'}
                    </span>
                    <button className="round-control" onClick={() => setTab('story')}>
                      <X size={17} />
                    </button>
                  </div>

                  {tab === 'journal' && (
                    <>
                      <h2>{t.journal}</h2>
                      {completed.length === 0 ? (
                        <p className="panel-empty">{t.empty}</p>
                      ) : completed.map(id => (
                        <div className="evidence-row" key={id}>
                          <BookOpen size={17} />
                          <span>{floors.flatMap(floor => floor.quests).find(quest => quest.slug === id)?.title ?? id}</span>
                          <Check size={16} />
                        </div>
                      ))}
                    </>
                  )}

                  {tab === 'inventory' && (
                    <>
                      <h2>{t.inventory}</h2>
                      {completed.length === 0 ? (
                        <p className="panel-empty">{t.empty}</p>
                      ) : completed.map((id, index) => (
                        <div className="evidence-row" key={id}>
                          <KeyRound size={17} />
                          <span>{(lang === 'ru' ? 'Улика ' : 'Evidence ') + String(index + 1).padStart(2, '0')}</span>
                          <Check size={16} />
                        </div>
                      ))}
                    </>
                  )}

                  {tab === 'floors' && (
                    <>
                      <h2>{lang === 'ru' ? 'Лифтовая панель' : 'Elevator panel'}</h2>
                      <p className="panel-empty">
                        {lang === 'ru' ? 'Некоторые кнопки не должны гореть.' : 'Some buttons should not be lit.'}
                      </p>
                      <div className="elevator-grid">
                        {Array.from({ length: 13 }, (_, index) => {
                          const floorNumber = index + 1
                          const unlocked = floorNumber <= currentFloor
                          return (
                            <button
                              key={floorNumber}
                              disabled={!unlocked}
                              className={floorNumber === currentFloor ? 'current-floor' : ''}
                              onClick={() => {
                                setCurrentFloor(floorNumber)
                                setTab('story')
                              }}
                            >
                              {String(floorNumber).padStart(2, '0')}
                            </button>
                          )
                        })}
                      </div>
                    </>
                  )}
                </motion.section>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}

      <AnimatePresence>
        {settings && (
          <motion.div
            className="game-overlay settings-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSettings(false)}
          >
            <motion.section
              className="game-panel settings-game-panel"
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              onClick={event => event.stopPropagation()}
            >
              <div className="panel-heading">
                <span>{t.settings.toUpperCase()}</span>
                <button className="round-control" onClick={() => setSettings(false)}>
                  <X size={17} />
                </button>
              </div>
              <h2>{t.settings}</h2>
              <p className="setting-label">{t.language.toUpperCase()}</p>
              <div className="language-switch">
                <button className={lang === 'ru' ? 'selected' : ''} onClick={() => setLang('ru')}>
                  РУССКИЙ
                </button>
                <button className={lang === 'en' ? 'selected' : ''} onClick={() => setLang('en')}>
                  ENGLISH
                </button>
              </div>
              <div className="account-line">
                <span>ACCOUNT</span>
                <small>{user?.email ?? 'Guest'}</small>
              </div>
              <button className="game-primary account-button" onClick={() => void login()}>
                {user ? t.signOut : t.signIn}
              </button>
              <button
                className="game-secondary"
                onClick={() => {
                  setSettings(false)
                  setGameStarted(false)
                }}
              >
                {t.mainMenu}
              </button>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {activeQuest && (
          <motion.div
            className="minigame-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.section
              className="minigame-panel"
              initial={{ y: 35, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 25, opacity: 0 }}
            >
              <div className="minigame-top">
                <span className="eyebrow">
                  {t.evidence} · {String(currentFloor).padStart(2, '0')}
                </span>
                <button className="icon-button" onClick={closeQuest}>
                  <X size={18} />
                </button>
              </div>
              <h1>{activeQuest.title}</h1>
              <p className="quest-description">{activeQuest.description}</p>
              {renderMiniGame()}
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="game-footnote">
        <span className="status-dot" />
        {isSupabaseConfigured ? 'CLOUD SAVE' : 'LOCAL PREVIEW'}
        {' · '}
        {telegram ? 'TELEGRAM' : 'WEB'}
      </div>
    </main>
  )
}

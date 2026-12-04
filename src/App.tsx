
import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft, BookOpen, Check, ChevronRight, Languages,
  LockKeyhole, Package, Sparkles, X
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
  choices: any[]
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
  }
}

const words = {
  ru: {
    title: '13 этаж — не существует',
    story: 'История',
    journal: 'Дневник',
    inventory: 'Инвентарь',
    floors: 'Этажи',
    settings: 'Настройки',
    language: 'Язык',
    signIn: 'Войти через Google',
    signOut: 'Выйти',
    loading: 'Загружаем игру…',
    objective: 'Задания этажа',
    locked: 'Закрыто',
    open: 'Открыт',
    submit: 'Проверить ответ',
    success: 'Ответ принят. Улика сохранена.',
    wrong: 'Ответ не подошёл. Попробуйте ещё раз.',
    answer: 'Ваш ответ',
    back: 'Продолжить',
    close: 'Закрыть задание',
    intro: 'Вы приходите в себя в старом отеле. Свет мерцает. На стойке лежит ключ без номера.',
    error: 'Не удалось выполнить действие. Проверьте соединение.',
    empty: 'Пока здесь ничего нет.',
    account: 'Аккаунт',
    needLogin: 'Для сохранения прогресса войдите через Google.',
    selectThree: 'Выберите ровно три предмета.',
    checking: 'Проверяем…'
  },
  en: {
    title: 'The 13th Floor Does Not Exist',
    story: 'Story',
    journal: 'Journal',
    inventory: 'Inventory',
    floors: 'Floors',
    settings: 'Settings',
    language: 'Language',
    signIn: 'Sign in with Google',
    signOut: 'Sign out',
    loading: 'Loading game…',
    objective: 'Floor quests',
    locked: 'Locked',
    open: 'Open',
    submit: 'Check answer',
    success: 'Answer accepted. Clue saved.',
    wrong: 'Incorrect answer. Try again.',
    answer: 'Your answer',
    back: 'Continue',
    close: 'Close quest',
    intro: 'You wake up in an old hotel. The lights flicker. An unnumbered key rests on the desk.',
    error: 'Action failed. Check your connection.',
    empty: 'Nothing here yet.',
    account: 'Account',
    needLogin: 'Sign in with Google to save your progress.',
    selectThree: 'Select exactly three objects.',
    checking: 'Checking…'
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
      setMessage(t.error)
      return
    }

    setLoading(true)

    const [{ data: rows, error }, { data: sessionData }] = await Promise.all([
      supabase
        .from('floors')
        .select(`
          id, slug, sort_order,
          floor_translations!inner(language,title,summary),
          quests(id,slug,sort_order,is_required,quest_translations!inner(language,title,description)),
          story_choices(slug,next_node_slug)
        `)
        .eq('is_published', true)
        .eq('floor_translations.language', lang)
        .order('sort_order'),
      supabase.auth.getSession()
    ])

    if (error) {
      console.error(error)
      setMessage(error.message || t.error)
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
        quests,
        choices: floor.story_choices ?? []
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
        console.error(progressError ?? data?.error)
        setMessage(data?.error || progressError?.message || t.error)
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
      }
    } else {
      setCurrentFloor(1)
      setCompleted(JSON.parse(localStorage.getItem('thirteen-completed') || '[]'))
    }

    setLoading(false)
  }, [lang, t.error])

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

  const doneCount = activeFloor?.quests.filter(quest =>
    completed.includes(quest.slug)
  ).length ?? 0

  const login = async () => {
    if (!supabase) {
      setMessage(t.error)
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

    if (error) setMessage(error.message || t.error)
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

  const toggleOption = (id: string, game: MiniGame) => {
    setResult(null)
    setResultMessage('')

    if (game.answerType === 'multi') {
      setSelected(old => old.includes(id)
        ? old.filter(item => item !== id)
        : [...old, id])
    } else if (game.answerType === 'order') {
      setSequence(old => old.includes(id) ? old : [...old, id])
    } else {
      setSelected([id])
    }
  }

  const submitAnswer = async () => {
    if (!activeQuest || !activeFloor) return

    if (!supabase) {
      setResult('wrong')
      setResultMessage(t.error)
      return
    }

    const game = miniGames[activeQuest.slug]
    if (!game) {
      setResult('wrong')
      setResultMessage(t.error)
      return
    }

    if (game.answerType === 'multi' && selected.length !== 3) {
      setResult('wrong')
      setResultMessage(t.selectThree)
      return
    }

    // Canonical answer order for the reception puzzle.
    // The server expects: key|ledger|photo
    const submitted = activeQuest.slug === 'inspect-reception'
      ? ['key', 'ledger', 'photo'].filter(id => selected.includes(id)).join('|')
      : game.answerType === 'multi'
        ? [...selected].sort().join('|')
        : game.answerType === 'order'
          ? sequence.join(',')
          : game.answerType === 'single'
            ? selected[0] ?? ''
            : answer.trim()

    if (!submitted) return

    setBusy(true)
    setResult(null)
    setResultMessage('')

    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession()

      if (sessionError) throw new Error(sessionError.message)

      const token = sessionData.session?.access_token

      if (!token) {
        throw new Error(t.needLogin)
      }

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
        throw new Error(data?.error || error?.message || t.error)
      }

      setResult('success')
      setResultMessage(t.success)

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
    } catch (error) {
      console.error('Minigame submission failed:', error)
      setResult('wrong')
      setResultMessage(
        error instanceof Error ? error.message : t.error
      )
    } finally {
      setBusy(false)
    }
  }

  const renderMiniGame = () => {
    if (!activeQuest) return null

    const game = miniGames[activeQuest.slug]
    if (!game) return <p>{t.error}</p>

    const options = game.options ?? []
    const active = game.answerType === 'order' ? sequence : selected

    return (
      <div className="minigame">
        <h2>{lang === 'ru' ? game.titleRu : game.titleEn}</h2>

        <p className="intro">
          {lang === 'ru' ? game.promptRu : game.promptEn}
        </p>

        {game.answerType === 'text' && (
          <input
            className="answer-input"
            value={answer}
            maxLength={game.maxLength ?? 40}
            onChange={event => {
              setAnswer(event.target.value)
              setResult(null)
              setResultMessage('')
            }}
            placeholder={t.answer}
            inputMode="numeric"
          />
        )}

        {game.answerType === 'order' && (
          <p className="section-label">
            {lang === 'ru'
              ? 'Нажимайте в правильном порядке'
              : 'Tap in the correct order'}
          </p>
        )}

        <div className="mini-options">
          {options.map((option, index) => {
            const isSelected = active.includes(option.id)
            const order = sequence.indexOf(option.id)

            return (
              <button
                key={option.id}
                className={`mini-option ${isSelected ? 'selected' : ''}`}
                onClick={() => toggleOption(option.id, game)}
                disabled={game.answerType === 'order' && isSelected}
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

        {game.answerType === 'multi' && (
          <p className="section-label">
            {selected.length}/3 {lang === 'ru' ? 'предмета выбрано' : 'objects selected'}
          </p>
        )}

        {game.answerType === 'order' && sequence.length > 0 && (
          <button className="secondary-action" onClick={() => {
            setSequence([])
            setResult(null)
            setResultMessage('')
          }}>
            {lang === 'ru' ? 'Сбросить порядок' : 'Reset order'}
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
                  : active.length === 0)
            }
          >
            {busy ? t.checking : t.submit}
            <ChevronRight size={17} />
          </button>
        ) : (
          <button className="primary" onClick={closeQuest}>
            {t.back}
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
      <main className="shell">
        <div className="loading-screen">
          <span className="brand-mark">13</span>
          <p>{t.loading}</p>
        </div>
      </main>
    )
  }

  return (
    <main className="shell">
      <header className="topbar">
        <button className="brand" onClick={() => {
          setTab('story')
          setSettings(false)
        }}>
          <span className="brand-mark">13</span>
          <span>
            <b>NO SUCH FLOOR</b>
            <small>AN INTERACTIVE MYSTERY</small>
          </span>
        </button>

        <div className="header-actions">
          <button className="lang" onClick={() => setSettings(!settings)}>
            <Languages size={15} />
            {lang.toUpperCase()}
          </button>

          <button className="lang" onClick={() => void login()}>
            {user ? t.signOut : t.signIn}
          </button>
        </div>
      </header>

      {settings && (
        <section className="settings-panel">
          <b>{t.settings}</b>
          <span>{t.language}</span>
          <div>
            <button
              className={lang === 'ru' ? 'selected' : ''}
              onClick={() => setLang('ru')}
            >
              Русский
            </button>
            <button
              className={lang === 'en' ? 'selected' : ''}
              onClick={() => setLang('en')}
            >
              English
            </button>
          </div>
          <small>{t.account}: {user?.email ?? 'Guest'}</small>
        </section>
      )}

      {message && (
        <div className="note">
          <span className="note-icon">!</span>
          <p>{message}</p>
        </div>
      )}

      <section className="hero">
        <div className="hero-image">
          <div className="vignette" />
          <span className="location">
            FLOOR {String(currentFloor).padStart(2, '0')} · 23:17
          </span>
          <div className="hero-title">
            <span>THE HOTEL · {String(currentFloor).padStart(2, '0')}</span>
            <h1>{activeFloor?.title ?? t.title}</h1>
            <p>{activeFloor?.summary || t.intro}</p>
          </div>
        </div>
      </section>

      <section className="section-head" style={{ marginTop: 20 }}>
        <div>
          <small>{lang === 'ru' ? 'ТЕКУЩЕЕ ДЕЛО' : 'CURRENT CASE'}</small>
          <h2>{lang === 'ru' ? 'Расследование' : 'Investigation'}</h2>
        </div>
        <b className="count">
          {doneCount}/{activeFloor?.quests.length ?? 0}
        </b>
      </section>

      <div className="progress">
        <i style={{
          width: `${activeFloor?.quests.length
            ? doneCount / activeFloor.quests.length * 100
            : 0}%`
        }} />
      </div>

      <nav className="tabs">
        {(['story', 'journal', 'inventory', 'floors'] as Tab[]).map((id, i) => (
          <button
            key={id}
            className={tab === id ? 'tab active' : 'tab'}
            onClick={() => setTab(id)}
          >
            {[
              <Sparkles size={15} />,
              <BookOpen size={15} />,
              <Package size={15} />,
              <LockKeyhole size={15} />
            ][i]}
            <span>{[t.story, t.journal, t.inventory, t.floors][i]}</span>
          </button>
        ))}
      </nav>

      <AnimatePresence mode="wait">
        <motion.section
          key={tab}
          className="content"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -5 }}
          transition={{ duration: 0.18 }}
        >
          {tab === 'story' && (
            <>
              <div className="eyebrow">
                CHAPTER {String(currentFloor).padStart(2, '0')}
                <span> • </span>
                {activeFloor?.title?.toUpperCase()}
              </div>

              <p className="intro">
                {currentFloor === 1 ? t.intro : activeFloor?.summary}
              </p>

              <div className="divider" />

              <div className="section-head">
                <div>
                  <small>{t.objective.toUpperCase()}</small>
                  <h2>{activeFloor?.title}</h2>
                </div>
                <b className="count">
                  {doneCount}/{activeFloor?.quests.length ?? 0}
                </b>
              </div>

              <div className="tasks">
                {(activeFloor?.quests ?? []).map((quest, index) => {
                  const isDone = completed.includes(quest.slug)

                  return (
                    <button
                      key={quest.slug}
                      className={`task ${isDone ? 'completed' : ''}`}
                      onClick={() => !isDone && openQuest(quest)}
                      disabled={isDone}
                    >
                      <span className="check">
                        {isDone
                          ? <Check size={15} />
                          : String(index + 1).padStart(2, '0')}
                      </span>
                      <span>
                        <b>{quest.title}</b>
                        <small className="task-description">
                          {quest.description}
                        </small>
                      </span>
                      {isDone
                        ? <Check size={16} />
                        : <ChevronRight size={16} />}
                    </button>
                  )
                })}
              </div>
            </>
          )}

          {tab === 'journal' && (
            <>
              <div className="eyebrow">PERSONAL NOTES</div>
              <h2>{t.journal}</h2>
              {completed.length === 0
                ? <p className="intro">{t.empty}</p>
                : completed.map(id => (
                    <div className="item-card" key={id}>
                      <BookOpen size={18} />
                      <span>{id.replaceAll('-', ' ')}</span>
                      <Check size={15} />
                    </div>
                  ))}
            </>
          )}

          {tab === 'inventory' && (
            <>
              <div className="eyebrow">ITEMS FOUND</div>
              <h2>{t.inventory}</h2>
              <p className="intro">{t.empty}</p>
            </>
          )}

          {tab === 'floors' && (
            <>
              <div className="eyebrow">THE BUILDING</div>
              <h2>{t.floors}</h2>
              <div className="floor-list">
                {Array.from({ length: 13 }, (_, index) => {
                  const id = index + 1
                  const floor = floors.find(item => item.id === id)
                  const unlocked = id <= currentFloor

                  return (
                    <button
                      key={id}
                      className={`floor-row ${id === currentFloor ? 'current' : ''}`}
                      disabled={!unlocked}
                      onClick={() => {
                        if (unlocked) {
                          setCurrentFloor(id)
                          setTab('story')
                        }
                      }}
                    >
                      <b>{String(id).padStart(2, '0')}</b>
                      <span>{floor?.title ?? t.locked}</span>
                      {unlocked
                        ? <span className="open-tag">{t.open}</span>
                        : <LockKeyhole size={15} />}
                    </button>
                  )
                })}
              </div>
            </>
          )}
        </motion.section>
      </AnimatePresence>

      <footer>
        <span className="status-dot" />
        {isSupabaseConfigured ? 'SUPABASE · CLOUD SAVE' : 'LOCAL PREVIEW'}
        <span> · </span>
        {telegram ? 'TELEGRAM WEB APP' : 'WEB GAME'}
      </footer>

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
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 18, opacity: 0 }}
            >
              <div className="minigame-top">
                <span className="eyebrow">
                  CASE FILE · {String(currentFloor).padStart(2, '0')}
                </span>
                <button
                  className="icon-button"
                  onClick={closeQuest}
                  aria-label="Close"
                >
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
    </main>
  )
}


import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BookOpen,
  Check,
  ChevronRight,
  Languages,
  LockKeyhole,
  Package,
  Sparkles
} from 'lucide-react'
import { initTelegram } from './lib/telegram'
import { isSupabaseConfigured, supabase } from './lib/supabase'

type Lang = 'ru' | 'en'
type Choice = 'trust' | 'hide'

type RemoteTask = {
  slug: string
  title: string
  description: string
  sort_order: number
}

type StoryStatus = 'loading' | 'loaded' | 'error' | 'offline'

const copy = {
  ru: {
    title: '13 этаж — не существует',
    subtitle: 'Здание помнит каждого гостя.',
    floor: 'ЭТАЖ 01',
    chapter: 'Регистрация',
    location: 'Вестибюль · 23:17',
    intro: 'Вы приходите в себя у стойки регистрации. За окном — неподвижный дождь. Пожилой администратор протягивает вам ключ без номера.',
    objective: 'Найти три страницы журнала',
    clue1: 'Осмотреть стойку регистрации',
    clue2: 'Поговорить с администратором',
    clue3: 'Найти страницу у лифта',
    choiceTitle: 'Администратор наклоняется ближе',
    dialogue: '«Если услышите звонок из пустого номера — не отвечайте. И, пожалуйста, не спрашивайте про тринадцатый этаж».',
    trust: 'Спросить, что он скрывает',
    hide: 'Спрятать ключ и промолчать',
    trustResult: 'Администратор замечает вашу настойчивость и передаёт записку: «Комната 108. До полуночи».',
    hideResult: 'Администратор отводит взгляд. Вы замечаете, что на бирке ключа проступает число 108.',
    journal: 'Дневник',
    inventory: 'Инвентарь',
    floors: 'Этажи',
    locked: 'Закрыто',
    next: 'Продолжить историю',
    reset: 'Сбросить демо',
    demo: 'Демо-режим',
    connected: 'Supabase настроен',
    footer: 'Прототип первой главы · Прогресс пока локальный',
    loading: 'Загружаем задания из Supabase…',
    loaded: 'Задания загружены из Supabase',
    loadError: 'Не удалось загрузить задания — показана демо-версия',
    signIn: 'Войти через Google',
    signOut: 'Выйти',
    signedIn: 'Вы вошли как',
    authUnavailable: 'Авторизация пока недоступна.',
    authError: 'Не удалось выполнить вход. Попробуйте ещё раз.'
  },
  en: {
    title: 'The 13th Floor Does Not Exist',
    subtitle: 'The building remembers every guest.',
    floor: 'FLOOR 01',
    chapter: 'Check-in',
    location: 'Lobby · 11:17 PM',
    intro: 'You wake up at the reception desk. Outside, the rain hangs motionless. The elderly clerk hands you a key with no room number.',
    objective: 'Find three pages of the guestbook',
    clue1: 'Inspect the reception desk',
    clue2: 'Talk to the clerk',
    clue3: 'Find the page by the elevator',
    choiceTitle: 'The clerk leans closer',
    dialogue: '“If you hear a phone ring in an empty room, do not answer. And please, do not ask about the thirteenth floor.”',
    trust: 'Ask what he is hiding',
    hide: 'Hide the key and stay silent',
    trustResult: 'The clerk notices your persistence and slips you a note: “Room 108. Before midnight.”',
    hideResult: 'The clerk looks away. You notice the number 108 emerging on the key tag.',
    journal: 'Journal',
    inventory: 'Inventory',
    floors: 'Floors',
    locked: 'Locked',
    next: 'Continue story',
    reset: 'Reset demo',
    demo: 'Demo mode',
    connected: 'Supabase configured',
    footer: 'Chapter one prototype · Progress is local for now',
    loading: 'Loading quests from Supabase…',
    loaded: 'Quests loaded from Supabase',
    loadError: 'Could not load quests — showing demo content',
    signIn: 'Sign in with Google',
    signOut: 'Sign out',
    signedIn: 'Signed in as',
    authUnavailable: 'Sign-in is not available yet.',
    authError: 'Could not sign in. Please try again.'
  }
}

const tasks = ['clue1', 'clue2', 'clue3'] as const

export default function App() {
  const [lang, setLang] = useState<Lang>('ru')

  const [choice, setChoice] = useState<Choice | null>(
    () => localStorage.getItem('thirteen-choice') as Choice | null
  )

  const [done, setDone] = useState<string[]>(
    () => JSON.parse(localStorage.getItem('thirteen-tasks') || '[]')
  )

  const [tab, setTab] = useState<'story' | 'journal' | 'inventory' | 'floors'>('story')
  const [remoteTasks, setRemoteTasks] = useState<RemoteTask[]>([])
  const [storyStatus, setStoryStatus] = useState<StoryStatus>(
    isSupabaseConfigured ? 'loading' : 'offline'
  )

  const [authUser, setAuthUser] = useState<any>(null)
  const [authLoading, setAuthLoading] = useState(false)
  const [authMessage, setAuthMessage] = useState('')

  const t = copy[lang]

  const telegram = useMemo(
    () => typeof window !== 'undefined' ? window.Telegram?.WebApp : null,
    []
  )

  useEffect(() => {
    initTelegram()
  }, [])

  // Восстанавливаем сессию и отслеживаем вход/выход
  useEffect(() => {
    if (!supabase) return

    let mounted = true

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return
      if (error) console.error('Session error:', error)
      setAuthUser(data.session?.user ?? null)
    })

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setAuthUser(session?.user ?? null)
        setAuthMessage('')
        setAuthLoading(false)
      }
    )

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [])

  // Вход через Google
  const handleGoogleAuth = async () => {
    if (!supabase) {
      setAuthMessage(t.authUnavailable)
      return
    }

    if (authUser) {
      setAuthLoading(true)
      const { error } = await supabase.auth.signOut()

      if (error) {
        console.error('Sign out error:', error)
        setAuthMessage(error.message)
      }

      setAuthLoading(false)
      return
    }

    setAuthLoading(true)
    setAuthMessage('')

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin
      }
    })

    if (error) {
      console.error('Google sign-in error:', error)
      setAuthMessage(t.authError)
      setAuthLoading(false)
    }
  }

  useEffect(() => {
    localStorage.setItem('thirteen-tasks', JSON.stringify(done))
  }, [done])

  useEffect(() => {
    if (choice) {
      localStorage.setItem('thirteen-choice', choice)
    }
  }, [choice])

  // Загружаем задания первого этажа из Supabase
  useEffect(() => {
    let cancelled = false

    async function loadQuests() {
      if (!supabase) {
        setStoryStatus('offline')
        return
      }

      setStoryStatus('loading')

      const { data, error } = await supabase
        .from('quests')
        .select('slug, sort_order, quest_translations!inner(language, title, description)')
        .eq('floor_id', 1)
        .eq('quest_translations.language', lang)
        .order('sort_order')

      if (cancelled) return

      if (error || !data || data.length === 0) {
        console.error('Could not load floor quests from Supabase:', error)
        setRemoteTasks([])
        setStoryStatus('error')
        return
      }

      const mapped = data.map((quest: any) => {
        const translation = Array.isArray(quest.quest_translations)
          ? quest.quest_translations[0]
          : quest.quest_translations

        return {
          slug: quest.slug,
          sort_order: quest.sort_order,
          title: translation?.title ?? '',
          description: translation?.description ?? ''
        }
      }).filter((quest: RemoteTask) => quest.title)

      setRemoteTasks(mapped)
      setStoryStatus(mapped.length ? 'loaded' : 'error')
    }

    void loadQuests()

    return () => {
      cancelled = true
    }
  }, [lang])

  const toggleTask = (id: string) => {
    setDone(old =>
      old.includes(id)
        ? old.filter(x => x !== id)
        : [...old, id]
    )
  }

  const reset = () => {
    setDone([])
    setChoice(null)
    localStorage.removeItem('thirteen-tasks')
    localStorage.removeItem('thirteen-choice')
  }

  const taskNames = tasks.map(
    (id, i) => remoteTasks[i]?.title || t[id]
  )

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">13</span>
          <div>
            <b>NO SUCH FLOOR</b>
            <small>AN INTERACTIVE MYSTERY</small>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button
            className="lang"
            onClick={handleGoogleAuth}
            disabled={authLoading}
          >
            {authLoading
              ? '...'
              : authUser
                ? t.signOut
                : t.signIn}
          </button>

          <button
            className="lang"
            onClick={() => setLang(lang === 'ru' ? 'en' : 'ru')}
          >
            <Languages size={16} />
            {lang.toUpperCase()}
          </button>
        </div>
      </header>

      {authUser && (
        <p
          className="intro"
          style={{ textAlign: 'center', fontSize: 12, marginTop: 8 }}
        >
          {t.signedIn} {authUser.email}
        </p>
      )}

      {authMessage && (
        <p
          className="intro"
          role="status"
          style={{ textAlign: 'center', fontSize: 12 }}
        >
          {authMessage}
        </p>
      )}

      <section className="hero">
        <div className="hero-image">
          <div className="vignette" />
          <span className="location">{t.location}</span>
          <div className="hero-title">
            <span>{t.floor}</span>
            <h1>{t.title}</h1>
            <p>{t.subtitle}</p>
          </div>
        </div>
      </section>

      <nav className="tabs">
        {(['story', 'journal', 'inventory', 'floors'] as const).map((id, i) => (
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
            <span>{[t.chapter, t.journal, t.inventory, t.floors][i]}</span>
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
                CHAPTER 01 <span>•</span> {t.chapter.toUpperCase()}
              </div>

              <p className="intro">{t.intro}</p>

              <div className="divider" />

              <div className="section-head">
                <div>
                  <small>YOUR OBJECTIVE</small>
                  <h2>{t.objective}</h2>
                </div>
                <b className="count">{done.length}/3</b>
              </div>

              <div className="progress">
                <i style={{ width: `${done.length / 3 * 100}%` }} />
              </div>

              {storyStatus === 'loading' && (
                <p className="intro">{t.loading}</p>
              )}

              <div className="tasks">
                {tasks.map((id, i) => (
                  <button
                    className={`task ${done.includes(id) ? 'completed' : ''}`}
                    key={id}
                    onClick={() => toggleTask(id)}
                  >
                    <span className="check">
                      {done.includes(id)
                        ? <Check size={15} />
                        : String(i + 1).padStart(2, '0')}
                    </span>
                    <span>{taskNames[i]}</span>
                    <ChevronRight size={16} />
                  </button>
                ))}
              </div>

              {remoteTasks.length > 0 && (
                <div className="note">
                  <span className="note-icon">i</span>
                  <p>{remoteTasks[0]?.description}</p>
                </div>
              )}

              {storyStatus === 'error' && (
                <div className="note">
                  <span className="note-icon">!</span>
                  <p>{t.loadError}</p>
                </div>
              )}

              <div className="note">
                <span className="note-icon">!</span>
                <p>
                  {lang === 'ru'
                    ? 'Некоторые решения изменят то, что произойдёт на следующих этажах.'
                    : 'Some choices will change what happens on later floors.'}
                </p>
              </div>

              <div className="divider" />

              <small className="section-label">
                {t.choiceTitle.toUpperCase()}
              </small>

              <p className="dialogue">{t.dialogue}</p>

              {!choice ? (
                <div className="choices">
                  <button onClick={() => setChoice('trust')}>
                    {t.trust}
                    <ChevronRight size={16} />
                  </button>
                  <button onClick={() => setChoice('hide')}>
                    {t.hide}
                    <ChevronRight size={16} />
                  </button>
                </div>
              ) : (
                <div className="result">
                  <Sparkles size={17} />
                  <p>
                    {choice === 'trust' ? t.trustResult : t.hideResult}
                  </p>
                </div>
              )}

              {done.length === 3 && (
                <button className="primary" onClick={() => setTab('floors')}>
                  {t.next}
                  <ChevronRight size={17} />
                </button>
              )}
            </>
          )}

          {tab === 'journal' && (
            <>
              <div className="eyebrow">PERSONAL NOTES</div>
              <h2>{t.journal}</h2>
              <p className="intro">
                {choice
                  ? (choice === 'trust' ? t.trustResult : t.hideResult)
                  : (lang === 'ru'
                    ? 'Пока здесь пусто. Ваши решения и найденные улики будут записываться сюда.'
                    : 'Nothing here yet. Your choices and discovered clues will be recorded here.')}
              </p>
            </>
          )}

          {tab === 'inventory' && (
            <>
              <div className="eyebrow">ITEMS FOUND</div>
              <h2>{t.inventory}</h2>
              <div className="item-card">
                <span className="key-icon">⚿</span>
                <div>
                  <b>{lang === 'ru' ? 'Старый ключ' : 'Old key'}</b>
                  <small>
                    {lang === 'ru' ? 'Без номера комнаты' : 'No room number'}
                  </small>
                </div>
              </div>
            </>
          )}

          {tab === 'floors' && (
            <>
              <div className="eyebrow">THE BUILDING</div>
              <h2>{t.floors}</h2>

              <div className="floor-list">
                {Array.from({ length: 13 }, (_, i) => (
                  <div
                    className={`floor-row ${i === 0 ? 'current' : ''}`}
                    key={i}
                  >
                    <b>{String(i + 1).padStart(2, '0')}</b>
                    <span>
                      {i === 0
                        ? (lang === 'ru' ? 'Регистрация' : 'Check-in')
                        : `${t.locked} ${String(i + 1).padStart(2, '0')}`}
                    </span>
                    {i === 0
                      ? <span className="open-tag">OPEN</span>
                      : <LockKeyhole size={15} />}
                  </div>
                ))}
              </div>
            </>
          )}
        </motion.section>
      </AnimatePresence>

      <footer>
        <span className="status-dot" />
        {storyStatus === 'loaded'
          ? t.loaded
          : storyStatus === 'error'
            ? t.loadError
            : isSupabaseConfigured
              ? t.connected
              : t.demo}
        <span> · </span>
        {telegram ? 'TELEGRAM WEB APP' : 'WEB PREVIEW'}
      </footer>

      <div className="bottom">
        <button onClick={reset}>{t.reset}</button>
        <span>{t.footer}</span>
      </div>
    </main>
  )
}

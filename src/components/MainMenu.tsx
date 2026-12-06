import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { audio } from '../lib/audio'
import './MainMenu.css'

type Props = {
  lang: 'ru' | 'en'
  /** Есть ли пройденные задания: тогда показываем «Продолжить», иначе «Начать игру». */
  hasProgress: boolean
  /** Этаж, на котором игрок продолжит. */
  floor: number
  cloud: boolean
  signedIn: boolean
  onPlay: () => void
  onFloors: () => void
  onSettings: () => void
}

const text = {
  ru: {
    kicker: 'НЕ ВСЁ, ЧТО ИСЧЕЗЛО, ЗАБЫТО',
    l1: '13 этаж',
    l2: 'не существует',
    sub: 'Некоторые двери лучше не открывать.',
    start: 'Начать игру',
    cont: 'Продолжить',
    floor: 'Этаж',
    floors: 'Выбор этажа',
    settings: 'Настройки',
    info: 'Об игре',
    close: 'Закрыть',
    infoTitle: 'Об игре',
    story:
      'Вы приходите в себя в старом отеле. Свет мерцает. На стойке лежит ключ без номера.',
    howTitle: 'Как играть',
    how:
      'Осматривайте комнаты и касайтесь отмеченных предметов. Пройдите все задания этажа, чтобы открыть следующий. На пройденные этажи можно вернуться на лифте.',
    saveTitle: 'Сохранение',
    saveCloud: 'Войдите через Google в настройках, чтобы прогресс сохранялся в облаке.',
    saveSigned: 'Прогресс сохраняется в облаке и вернётся, даже если вы закроете игру.',
    saveLocal: 'Облачное сохранение недоступно: игра работает локально.',
    version: 'Версия 1.0.13'
  },
  en: {
    kicker: 'NOT EVERYTHING LOST IS FORGOTTEN',
    l1: 'THE 13TH FLOOR',
    l2: 'DOES NOT EXIST',
    sub: 'Some doors are better left unopened.',
    start: 'Start game',
    cont: 'Continue',
    floor: 'Floor',
    floors: 'Choose a floor',
    settings: 'Settings',
    info: 'About',
    close: 'Close',
    infoTitle: 'About the game',
    story:
      'You wake up in an old hotel. The lights flicker. An unnumbered key rests on the desk.',
    howTitle: 'How to play',
    how:
      'Search the rooms and tap the marked objects. Finish every task on a floor to open the next one. You can return to cleared floors by elevator.',
    saveTitle: 'Saving',
    saveCloud: 'Sign in with Google in Settings to keep your progress in the cloud.',
    saveSigned: 'Your progress is saved in the cloud and will return even if you close the game.',
    saveLocal: 'Cloud saving is unavailable: the game is running locally.',
    version: 'Version 1.0.13'
  }
}

/* ---------- коридор: перспектива считается один раз ---------- */

const FAR_X = 168
const FAR_TOP = 330
const FAR_BOTTOM = 392
const yTop = (x: number) => x * (FAR_TOP / FAR_X)
const yBottom = (x: number) => 800 - x * ((800 - FAR_BOTTOM) / FAR_X)
const wallY = (x: number, f: number) => yTop(x) + f * (yBottom(x) - yTop(x))
const side = (x: number, mirror: boolean) => (mirror ? 400 - x : x)

const DOORS: Array<[number, number]> = [
  [10, 38], [52, 72], [84, 100], [110, 122], [130, 139], [146, 153]
]
const LAMPS = [45, 78, 105, 126, 142]

function quad(x1: number, x2: number, f1: number, f2: number, mirror: boolean) {
  const pts = [
    [x1, f1], [x2, f1], [x2, f2], [x1, f2]
  ].map(([x, f]) => `${side(x, mirror).toFixed(1)} ${wallY(x, f).toFixed(1)}`)
  return `M${pts.join('L')}Z`
}

function Corridor() {
  const walls: ReactNode[] = []
  for (const mirror of [false, true]) {
    const key = mirror ? 'r' : 'l'
    DOORS.forEach(([x1, x2], i) => {
      const ajar = mirror && i === 2
      walls.push(
        <path key={`${key}d${i}`} d={quad(x1, x2, 0.3, 0.94, mirror)} fill="#120d09" stroke="#3a2c1c" strokeWidth=".8" />
      )
      walls.push(
        <path key={`${key}p${i}`} d={quad(x1 + (x2 - x1) * 0.14, x2 - (x2 - x1) * 0.14, 0.38, 0.62, mirror)} fill="none" stroke="#2a1f14" strokeWidth=".6" />
      )
      if (ajar) {
        walls.push(
          <path key="ajar" className="mm-ajar" d={quad(x1 + (x2 - x1) * 0.55, x2, 0.3, 0.94, mirror)} fill="url(#mm-spill)" />
        )
      }
      const hx = side(x2 - (x2 - x1) * 0.16, mirror)
      walls.push(
        <circle key={`${key}h${i}`} cx={hx} cy={wallY(x2 - (x2 - x1) * 0.16, 0.62)} r={Math.max(0.9, 3 - x1 * 0.02)} fill="#8a7650" />
      )
    })
    LAMPS.forEach((x, i) => {
      const cx = side(x, mirror)
      const cy = wallY(x, 0.18)
      const r = 30 - x * 0.16
      const dead = (mirror && i === 1) || (!mirror && i === 3)
      walls.push(
        <g key={`${key}s${i}`} className={dead ? 'mm-lamp-dead' : i % 2 ? 'mm-lamp-a' : 'mm-lamp-b'}>
          <circle cx={cx} cy={cy} r={r} fill="url(#mm-glow)" />
          <circle cx={cx} cy={cy} r={Math.max(1.2, r * 0.12)} fill="#e8cf9a" />
        </g>
      )
    })
    walls.push(
      <path
        key={`${key}rail`}
        d={`M${side(0, mirror)} ${wallY(0, 0.7)}L${side(FAR_X, mirror)} ${wallY(FAR_X, 0.7)}`}
        stroke="#4a3822" strokeWidth=".8" opacity=".7" fill="none"
      />
    )
  }

  const ceilingLights: Array<[number, number, number, string]> = [
    [70, 70, 12, 'mm-lamp-a'], [170, 44, 7, 'mm-lamp-dead'], [240, 28, 4.5, 'mm-lamp-b'], [290, 18, 3, 'mm-lamp-a']
  ]

  return (
    <svg className="mm-corridor" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="mm-glow">
          <stop offset="0" stopColor="#e8cf9a" stopOpacity=".55" />
          <stop offset="1" stopColor="#e8cf9a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="mm-spill" cx="0" cy=".5" r="1">
          <stop offset="0" stopColor="#e0c68f" stopOpacity=".75" />
          <stop offset="1" stopColor="#e0c68f" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="mm-wall" x1="0" x2="1">
          <stop offset="0" stopColor="#0d0b09" />
          <stop offset="1" stopColor="#1d1711" />
        </linearGradient>
        <linearGradient id="mm-floor" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#0b0807" />
          <stop offset="1" stopColor="#22140f" />
        </linearGradient>
        <linearGradient id="mm-ceil" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#050403" />
          <stop offset="1" stopColor="#171310" />
        </linearGradient>
      </defs>

      <rect width="400" height="800" fill="#080706" />
      <path d={`M0 0H400L${400 - FAR_X} ${FAR_TOP}H${FAR_X}Z`} fill="url(#mm-ceil)" />
      <path d={`M0 800H400L${400 - FAR_X} ${FAR_BOTTOM}H${FAR_X}Z`} fill="url(#mm-floor)" />
      <path d={`M0 0L${FAR_X} ${FAR_TOP}V${FAR_BOTTOM}L0 800Z`} fill="url(#mm-wall)" />
      <path d={`M400 0L${400 - FAR_X} ${FAR_TOP}V${FAR_BOTTOM}L400 800Z`} fill="url(#mm-wall)" />
      <rect x={FAR_X} y={FAR_TOP} width={400 - 2 * FAR_X} height={FAR_BOTTOM - FAR_TOP} fill="#0a0908" />

      {/* ковровая дорожка */}
      <path d="M100 800L197 392H203L300 800Z" fill="#241013" />
      <path d="M118 800L198 392M282 800L202 392" stroke="#6a5530" strokeWidth=".8" opacity=".55" fill="none" />

      {walls}

      {ceilingLights.map(([y, w, h, cls], i) => (
        <g key={i} className={cls}>
          <ellipse cx="200" cy={y} rx={w * 1.5} ry={h * 4.5} fill="url(#mm-glow)" />
          <rect x={200 - w / 2} y={y - h / 2} width={w} height={h} fill="#d9c08a" opacity=".85" />
        </g>
      ))}

      {/* дверь в конце коридора */}
      <rect x="188" y="340" width="24" height="52" fill="#0e0b08" stroke="#3a2c1c" strokeWidth=".8" />
      <text x="200" y="335" textAnchor="middle" fontSize="6" fill="#8a7650" opacity=".7" fontFamily="Georgia, serif">13</text>
      <path d="M194 337L206 331" stroke="#a44c43" strokeWidth=".7" />
      <ellipse className="mm-under" cx="200" cy="391" rx="26" ry="5" fill="url(#mm-glow)" />
      <rect className="mm-under" x="188" y="390.4" width="24" height="1.6" fill="#f0dcae" />
    </svg>
  )
}

/* ---------- пылинки: фиксированные значения, без случайности при каждом рендере ---------- */

function seeded(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rand = seeded(13)
const DUST = Array.from({ length: 22 }, () => ({
  left: rand() * 100,
  size: 1 + rand() * 2.2,
  dur: 16 + rand() * 18,
  delay: -rand() * 30,
  drift: (rand() - 0.5) * 50
}))

/* ---------- иконки ---------- */

const Icon = {
  play: (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4 2.5l9 5.5-9 5.5z" fill="currentColor" /></svg>
  ),
  lift: (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <rect x="2.5" y="1.5" width="11" height="13" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M8 1.5v13M5.5 6l-1.5 2h3zM10.5 10l-1.5-2h3z" fill="currentColor" stroke="currentColor" strokeWidth=".5" />
    </svg>
  ),
  gear: (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <circle cx="8" cy="8" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M12.6 3.4l-1.4 1.4M4.8 11.2l-1.4 1.4" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  ),
  info: (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M8 7.2v4M8 4.6v.1" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}

const vars = (values: Record<string, string | number>) => values as CSSProperties

const pad = (n: number) => String(n).padStart(2, '0')

export default function MainMenu({
  lang,
  hasProgress,
  floor,
  cloud,
  signedIn,
  onPlay,
  onFloors,
  onSettings
}: Props) {
  const t = text[lang]
  const root = useRef<HTMLDivElement>(null)
  const [leaving, setLeaving] = useState(false)
  const [infoOpen, setInfoOpen] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    const id = window.setInterval(() => setSeconds(s => s + 1), 1000)
    return () => {
      window.clearInterval(id)
      if (timer.current) window.clearTimeout(timer.current)
    }
  }, [])

  const clock = `23:${pad(17 + Math.floor(seconds / 60) % 40)}:${pad(seconds % 60)}`

  // Небольшой параллакс: слои двигаются в разные стороны за пальцем или мышью.
  const onMove = (event: { clientX: number; clientY: number }) => {
    const el = root.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const px = ((event.clientX - rect.left) / rect.width - 0.5) * 2
    const py = ((event.clientY - rect.top) / rect.height - 0.5) * 2
    el.style.setProperty('--px', px.toFixed(3))
    el.style.setProperty('--py', py.toFixed(3))
  }

  const leave = (action: () => void) => {
    if (leaving) return
    audio.play('doorOpen')
    setLeaving(true)
    timer.current = window.setTimeout(action, 620)
  }

  const tap = (action: () => void) => () => {
    audio.play('tap')
    action()
  }

  return (
    <div
      ref={root}
      className={`mm ${leaving ? 'mm-leaving' : ''}`}
      onPointerMove={onMove}
      onPointerDown={onMove}
    >
      <div className="mm-scene">
        <div className="mm-parallax mm-p-near">
          <div className="mm-camera">
            <Corridor />
          </div>
        </div>
        <div className="mm-parallax mm-p-fog">
          <div className="mm-fog mm-fog-a" />
          <div className="mm-fog mm-fog-b" />
        </div>
        <div className="mm-parallax mm-p-dust">
          {DUST.map((d, i) => (
            <i
              key={i}
              className="mm-dust"
              style={vars({
                left: `${d.left}%`,
                width: d.size,
                height: d.size,
                animationDuration: `${d.dur}s`,
                animationDelay: `${d.delay}s`,
                '--drift': `${d.drift}px`
              })}
            />
          ))}
        </div>
      </div>

      <div className="mm-shade" />
      <div className="mm-scan" />
      <div className="mm-flash" />

      <div className="mm-hud" aria-hidden="true">
        <span className="mm-rec"><i />REC</span>
        <span>CAM 13</span>
        <span className="mm-clock">{clock}</span>
      </div>

      <div className="mm-content">
        <header className="mm-head">
          <div className="mm-crest" aria-hidden="true"><span>13</span></div>
          <p className="mm-kicker">{t.kicker}</p>
          <h1 className="mm-title">
            <span className="mm-l1">{t.l1}</span>
            <span className="mm-l2">{t.l2}</span>
          </h1>
          <p className="mm-sub">{t.sub}</p>
        </header>

        <nav className="mm-menu" aria-label={t.cont}>
          <button
            className="mm-btn main"
            style={vars({ '--d': '2.4s' })}
            onClick={() => leave(onPlay)}
          >
            <span className="mm-ico">{Icon.play}</span>
            <span className="mm-label">
              {hasProgress ? t.cont : t.start}
              {hasProgress && <small>{t.floor} {pad(floor)}</small>}
            </span>
          </button>

          <button
            className="mm-btn"
            style={vars({ '--d': '2.55s' })}
            onClick={() => leave(onFloors)}
          >
            <span className="mm-ico">{Icon.lift}</span>
            <span className="mm-label">{t.floors}</span>
          </button>

          <div className="mm-pair">
            <button
              className="mm-btn"
              style={vars({ '--d': '2.7s' })}
              onClick={tap(onSettings)}
            >
              <span className="mm-ico">{Icon.gear}</span>
              <span className="mm-label">{t.settings}</span>
            </button>
            <button
              className="mm-btn"
              style={vars({ '--d': '2.85s' })}
              onClick={tap(() => setInfoOpen(true))}
            >
              <span className="mm-ico">{Icon.info}</span>
              <span className="mm-label">{t.info}</span>
            </button>
          </div>
        </nav>

        <footer className="mm-foot" aria-hidden="true">
          <span>NO SUCH FLOOR</span>
          <span>V 1.0.13</span>
        </footer>
      </div>

      {infoOpen && (
        <div
          className="mm-modal"
          role="dialog"
          aria-modal="true"
          aria-label={t.infoTitle}
          onClick={() => setInfoOpen(false)}
        >
          <section className="mm-sheet" onClick={event => event.stopPropagation()}>
            <div className="mm-sheet-top">
              <h2>{t.infoTitle}</h2>
              <button
                className="mm-x"
                aria-label={t.close}
                onClick={tap(() => setInfoOpen(false))}
              >
                <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                  <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.6" fill="none" />
                </svg>
              </button>
            </div>
            <p className="mm-story">{t.story}</p>
            <h3>{t.howTitle}</h3>
            <p>{t.how}</p>
            <h3>{t.saveTitle}</h3>
            <p>{!cloud ? t.saveLocal : signedIn ? t.saveSigned : t.saveCloud}</p>
            <p className="mm-version">{t.version}</p>
          </section>
        </div>
      )}
    </div>
  )
}

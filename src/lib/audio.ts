import { useSyncExternalStore } from 'react'

/**
 * AudioManager — весь звук игры синтезируется Web Audio API.
 * Внешних аудиофайлов нет: нет проблем с лицензиями, нет загрузки, нет битых ссылок.
 *
 * Правила:
 *  - AudioContext создаётся только после первого касания (требование iOS и Telegram).
 *  - Настройки (вкл/выкл, громкость) хранятся в localStorage и переживают перезапуск.
 *  - При сворачивании приложения звук приостанавливается.
 */

export type SoundName =
  | 'tap'
  | 'deny'
  | 'ding'
  | 'doorClose'
  | 'doorOpen'
  | 'success'
  | 'error'
  | 'creak'

export type AudioPrefs = { on: boolean; volume: number }

const STORAGE_KEY = 'thirteen-sound'
const DEFAULT_PREFS: AudioPrefs = { on: true, volume: 0.6 }

function loadPrefs(): AudioPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_PREFS
    const parsed = JSON.parse(raw) as Partial<AudioPrefs>
    return {
      on: typeof parsed.on === 'boolean' ? parsed.on : DEFAULT_PREFS.on,
      volume:
        typeof parsed.volume === 'number'
          ? Math.min(1, Math.max(0, parsed.volume))
          : DEFAULT_PREFS.volume
    }
  } catch {
    return DEFAULT_PREFS
  }
}

type Stoppable = { stop: () => void }

class AudioManager {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private noiseBuf: AudioBuffer | null = null
  private whiteBuf: AudioBuffer | null = null
  private ambient: Stoppable | null = null
  private hum: Stoppable | null = null
  private radio: { level: (value: number) => void; stop: () => void } | null = null
  private wantAmbient = false
  private prefs: AudioPrefs = loadPrefs()
  private listeners = new Set<() => void>()

  constructor() {
    if (typeof window === 'undefined') return

    const unlock = () => {
      this.unlock()
      if (this.ctx && this.ctx.state === 'running') {
        for (const type of ['pointerdown', 'touchend', 'click', 'keydown']) {
          window.removeEventListener(type, unlock)
        }
      }
    }
    for (const type of ['pointerdown', 'touchend', 'click', 'keydown']) {
      window.addEventListener(type, unlock, { passive: true })
    }

    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return
      if (document.hidden) {
        void this.ctx.suspend()
      } else if (this.prefs.on) {
        void this.ctx.resume()
      }
    })
  }

  /* ---------- настройки ---------- */

  getPrefs = (): AudioPrefs => this.prefs

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  private commit(next: AudioPrefs) {
    this.prefs = next
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      /* приватный режим — не критично */
    }
    this.applyMaster()
    this.syncAmbient()
    this.listeners.forEach(fn => fn())
  }

  setEnabled(on: boolean) {
    this.commit({ ...this.prefs, on })
  }

  setVolume(volume: number) {
    this.commit({ ...this.prefs, volume: Math.min(1, Math.max(0, volume)) })
  }

  private applyMaster() {
    if (!this.ctx || !this.master) return
    const level = this.prefs.on ? Math.pow(this.prefs.volume, 2) * 0.9 : 0
    this.master.gain.setTargetAtTime(level, this.ctx.currentTime, 0.05)
  }

  /* ---------- запуск ---------- */

  /** Безопасно вызывать сколько угодно раз. Реально стартует только из жеста пользователя. */
  unlock() {
    if (typeof window === 'undefined') return
    if (!this.ctx) {
      const Ctor: typeof AudioContext | undefined =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return
      try {
        this.ctx = new Ctor()
      } catch {
        return
      }
      this.master = this.ctx.createGain()
      this.master.gain.value = 0
      this.master.connect(this.ctx.destination)
      this.applyMaster()
    }
    if (this.ctx.state === 'suspended' && this.prefs.on) {
      void this.ctx.resume().then(() => this.syncAmbient())
    } else {
      this.syncAmbient()
    }
  }

  private get ready(): boolean {
    return !!this.ctx && !!this.master && this.ctx.state === 'running' && this.prefs.on
  }

  /* ---------- примитивы ---------- */

  private noiseBuffer(): AudioBuffer {
    if (this.noiseBuf) return this.noiseBuf
    const ctx = this.ctx!
    const length = ctx.sampleRate * 2
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let last = 0
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1
      last = (last + 0.02 * white) / 1.02
      data[i] = last * 3.5
    }
    this.noiseBuf = buffer
    return buffer
  }

  private whiteBuffer(): AudioBuffer {
    if (this.whiteBuf) return this.whiteBuf
    const ctx = this.ctx!
    const length = ctx.sampleRate
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
    this.whiteBuf = buffer
    return buffer
  }

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType,
    peak: number,
    delay = 0,
    endFreq?: number
  ) {
    const ctx = this.ctx!
    const t = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, t)
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(peak, t + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    osc.connect(gain)
    gain.connect(this.master!)
    osc.start(t)
    osc.stop(t + dur + 0.05)
  }

  private noise(
    dur: number,
    filter: BiquadFilterType,
    f0: number,
    f1: number,
    peak: number,
    delay = 0
  ) {
    const ctx = this.ctx!
    const t = ctx.currentTime + delay
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer()
    const biquad = ctx.createBiquadFilter()
    biquad.type = filter
    biquad.frequency.setValueAtTime(f0, t)
    biquad.frequency.exponentialRampToValueAtTime(f1, t + dur)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(peak, t + Math.min(0.06, dur / 3))
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    src.connect(biquad)
    biquad.connect(gain)
    gain.connect(this.master!)
    src.start(t)
    src.stop(t + dur + 0.05)
  }

  /* ---------- эффекты ---------- */

  play(name: SoundName) {
    if (!this.ready) return
    switch (name) {
      case 'tap':
        this.tone(560, 0.07, 'sine', 0.22, 0, 380)
        this.noise(0.03, 'highpass', 2500, 3000, 0.08)
        break
      case 'deny':
        this.tone(96, 0.16, 'square', 0.12)
        this.tone(88, 0.2, 'square', 0.12, 0.2)
        break
      case 'ding':
        this.tone(880, 1.4, 'sine', 0.22)
        this.tone(1318.5, 1.0, 'sine', 0.1, 0.01)
        this.tone(440, 1.6, 'sine', 0.08)
        break
      case 'doorClose':
      case 'doorOpen':
        this.noise(0.75, 'bandpass', name === 'doorClose' ? 900 : 300, name === 'doorClose' ? 280 : 900, 0.2)
        this.tone(70, 0.22, 'sine', 0.22, 0.6, 40)
        break
      case 'success':
        this.tone(392, 0.35, 'triangle', 0.18)
        this.tone(587, 0.6, 'triangle', 0.16, 0.12)
        break
      case 'error':
        this.tone(190, 0.4, 'sawtooth', 0.1, 0, 90)
        break
      case 'creak':
        this.tone(95, 0.7, 'sawtooth', 0.05, 0, 150)
        this.noise(0.7, 'bandpass', 500, 1400, 0.05)
        break
    }
  }

  /** Шёпот из-за стены. side: слева или справа (стерео, если устройство умеет). */
  whisper(side: 'L' | 'R') {
    if (!this.ready) return
    const ctx = this.ctx!
    const t = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.whiteBuffer()
    src.loop = true
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.Q.value = 2.2
    band.frequency.setValueAtTime(1500, t)
    band.frequency.linearRampToValueAtTime(2900, t + 0.75)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.7, t + 0.12)
    gain.gain.exponentialRampToValueAtTime(0.12, t + 0.3)
    gain.gain.exponentialRampToValueAtTime(0.6, t + 0.45)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.85)
    src.connect(band)
    band.connect(gain)
    if (typeof ctx.createStereoPanner === 'function') {
      const pan = ctx.createStereoPanner()
      pan.pan.value = side === 'L' ? -0.9 : 0.9
      gain.connect(pan)
      pan.connect(this.master!)
    } else {
      gain.connect(this.master!)
    }
    src.start(t)
    src.stop(t + 0.9)
  }

  /** Стук по поверхности: дерево, металл или пустота за стеной. */
  knock(kind: 'wood' | 'metal' | 'hollow') {
    if (!this.ready) return
    if (kind === 'wood') {
      this.tone(150, 0.14, 'sine', 0.35, 0, 90)
      this.noise(0.05, 'lowpass', 900, 500, 0.12)
    } else if (kind === 'metal') {
      this.tone(820, 0.6, 'triangle', 0.18)
      this.tone(1230, 0.4, 'sine', 0.08)
      this.noise(0.03, 'highpass', 3000, 4000, 0.08)
    } else {
      this.tone(92, 0.4, 'sine', 0.4, 0, 60)
      this.noise(0.25, 'bandpass', 220, 140, 0.16)
      this.tone(88, 0.5, 'sine', 0.16, 0.2, 55)
    }
  }

  private panner(value: number): AudioNode {
    const ctx = this.ctx!
    if (typeof ctx.createStereoPanner === 'function') {
      const node = ctx.createStereoPanner()
      node.pan.value = value
      node.connect(this.master!)
      return node
    }
    const gain = ctx.createGain()
    gain.connect(this.master!)
    return gain
  }

  /** Шаги на лестнице: слева, справа или сверху (глуше, с эхом). */
  step(dir: 'UP' | 'LEFT' | 'RIGHT') {
    if (!this.ready) return
    const ctx = this.ctx!
    const t = ctx.currentTime
    const up = dir === 'UP'
    const out = this.panner(dir === 'LEFT' ? -0.9 : dir === 'RIGHT' ? 0.9 : 0)

    let sink: AudioNode = out
    if (up) {
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 520
      const delay = ctx.createDelay(1)
      delay.delayTime.value = 0.3
      const feedback = ctx.createGain()
      feedback.gain.value = 0.42
      lp.connect(out)
      lp.connect(delay)
      delay.connect(feedback)
      feedback.connect(delay)
      delay.connect(out)
      sink = lp
    }

    for (let k = 0; k < 2; k++) {
      const when = t + k * 0.27
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(up ? 120 : 90, when)
      osc.frequency.exponentialRampToValueAtTime(55, when + 0.16)
      gain.gain.setValueAtTime(0.0001, when)
      gain.gain.exponentialRampToValueAtTime(up ? 0.5 : 0.55, when + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.2)
      osc.connect(gain)
      gain.connect(sink)
      osc.start(when)
      osc.stop(when + 0.25)

      const scuff = ctx.createBufferSource()
      scuff.buffer = this.whiteBuffer()
      const band = ctx.createBiquadFilter()
      band.type = 'lowpass'
      band.frequency.value = 900
      const sg = ctx.createGain()
      sg.gain.setValueAtTime(0.0001, when)
      sg.gain.exponentialRampToValueAtTime(0.18, when + 0.012)
      sg.gain.exponentialRampToValueAtTime(0.0001, when + 0.09)
      scuff.connect(band)
      band.connect(sg)
      sg.connect(sink)
      scuff.start(when)
      scuff.stop(when + 0.12)
    }
  }

  /** Щелчок клавиши печатной машинки. */
  clack() {
    if (!this.ready) return
    this.tone(1900, 0.03, 'square', 0.07)
    this.tone(240, 0.07, 'sine', 0.22, 0, 120)
    this.noise(0.04, 'highpass', 3500, 5000, 0.1)
  }

  /** Радиопомехи. Громкость задаётся отдельно через setStatic. */
  startStatic() {
    if (!this.ready || this.radio) return
    const ctx = this.ctx!
    const src = ctx.createBufferSource()
    src.buffer = this.whiteBuffer()
    src.loop = true
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 2600
    band.Q.value = 0.6
    const gain = ctx.createGain()
    gain.gain.value = 0
    src.connect(band)
    band.connect(gain)
    gain.connect(this.master!)
    src.start()
    this.radio = {
      level: value => gain.gain.setTargetAtTime(Math.max(0, Math.min(1, value)) * 0.3, ctx.currentTime, 0.05),
      stop: () => {
        gain.gain.setTargetAtTime(0, ctx.currentTime, 0.04)
        src.stop(ctx.currentTime + 0.3)
      }
    }
  }

  setStatic(level: number) {
    this.radio?.level(level)
  }

  stopStatic() {
    this.radio?.stop()
    this.radio = null
  }

  /** Гул шахты, пока лифт едет. */
  startHum() {
    if (!this.ready || this.hum) return
    const ctx = this.ctx!
    const out = ctx.createGain()
    out.gain.setValueAtTime(0.0001, ctx.currentTime)
    out.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + 0.5)
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 150
    const a = ctx.createOscillator()
    a.type = 'sawtooth'
    a.frequency.value = 55
    const b = ctx.createOscillator()
    b.type = 'triangle'
    b.frequency.value = 82.6
    a.connect(lp)
    b.connect(lp)
    lp.connect(out)
    out.connect(this.master!)
    a.start()
    b.start()
    this.hum = {
      stop: () => {
        const t = ctx.currentTime
        out.gain.cancelScheduledValues(t)
        out.gain.setValueAtTime(Math.max(out.gain.value, 0.0001), t)
        out.gain.exponentialRampToValueAtTime(0.0001, t + 0.4)
        a.stop(t + 0.5)
        b.stop(t + 0.5)
      }
    }
  }

  stopHum() {
    this.hum?.stop()
    this.hum = null
  }

  /* ---------- эмбиент ---------- */

  /** Фоновая атмосфера отеля. Запускается только если пользователь уже коснулся экрана. */
  setAmbient(want: boolean) {
    this.wantAmbient = want
    this.syncAmbient()
  }

  private syncAmbient() {
    const shouldPlay = this.wantAmbient && this.ready
    if (shouldPlay && !this.ambient) this.startAmbient()
    if (!shouldPlay && this.ambient) {
      this.ambient.stop()
      this.ambient = null
    }
  }

  private startAmbient() {
    const ctx = this.ctx!
    const out = ctx.createGain()
    out.gain.setValueAtTime(0.0001, ctx.currentTime)
    out.gain.exponentialRampToValueAtTime(0.5, ctx.currentTime + 3)
    out.connect(this.master!)

    // гул вентиляции
    const noise = ctx.createBufferSource()
    noise.buffer = this.noiseBuffer()
    noise.loop = true
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 240
    const noiseGain = ctx.createGain()
    noiseGain.gain.value = 0.35
    noise.connect(lp)
    lp.connect(noiseGain)
    noiseGain.connect(out)

    // низкий дрон
    const droneGain = ctx.createGain()
    droneGain.gain.value = 0.05
    const d1 = ctx.createOscillator()
    d1.frequency.value = 48
    const d2 = ctx.createOscillator()
    d2.frequency.value = 48.7
    d1.connect(droneGain)
    d2.connect(droneGain)
    droneGain.connect(out)

    // медленное «дыхание» фильтра
    const lfo = ctx.createOscillator()
    lfo.frequency.value = 0.07
    const lfoGain = ctx.createGain()
    lfoGain.gain.value = 60
    lfo.connect(lfoGain)
    lfoGain.connect(lp.frequency)

    noise.start()
    d1.start()
    d2.start()
    lfo.start()

    // редкое гудение неисправной лампы
    let timer = 0
    const flicker = () => {
      timer = window.setTimeout(() => {
        if (this.ready) {
          this.tone(100, 0.18, 'sawtooth', 0.025)
          this.noise(0.18, 'highpass', 3000, 5000, 0.02)
        }
        flicker()
      }, 9000 + Math.random() * 14000)
    }
    flicker()

    this.ambient = {
      stop: () => {
        window.clearTimeout(timer)
        const t = ctx.currentTime
        out.gain.cancelScheduledValues(t)
        out.gain.setValueAtTime(Math.max(out.gain.value, 0.0001), t)
        out.gain.exponentialRampToValueAtTime(0.0001, t + 0.8)
        for (const node of [noise, d1, d2, lfo]) node.stop(t + 1)
      }
    }
  }
}

export const audio = new AudioManager()

/** React-хук: текущие настройки звука, обновляется при изменении. */
export function useAudioPrefs(): AudioPrefs {
  return useSyncExternalStore(audio.subscribe, audio.getPrefs, audio.getPrefs)
}

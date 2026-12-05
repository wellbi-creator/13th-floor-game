import { audio, useAudioPrefs } from '../lib/audio'
import './SoundSettings.css'

type Props = { lang: 'ru' | 'en' }

/** Блок «Звук» для окна настроек: выключатель и громкость. */
export default function SoundSettings({ lang }: Props) {
  const prefs = useAudioPrefs()
  const ru = lang === 'ru'

  return (
    <div className="sound-settings">
      <p className="setting-label">{ru ? 'ЗВУК' : 'SOUND'}</p>
      <div className="language-switch">
        <button
          className={prefs.on ? 'selected' : ''}
          onClick={() => {
            audio.unlock()
            audio.setEnabled(true)
            audio.play('tap')
          }}
        >
          {ru ? 'ВКЛ' : 'ON'}
        </button>
        <button
          className={!prefs.on ? 'selected' : ''}
          onClick={() => audio.setEnabled(false)}
        >
          {ru ? 'ВЫКЛ' : 'OFF'}
        </button>
      </div>
      <input
        className="sound-volume"
        type="range"
        min={0}
        max={100}
        step={5}
        value={Math.round(prefs.volume * 100)}
        disabled={!prefs.on}
        aria-label={ru ? 'Громкость' : 'Volume'}
        onChange={(event: { target: { value: string } }) => audio.setVolume(Number(event.target.value) / 100)}
        onPointerUp={() => audio.play('tap')}
      />
    </div>
  )
}

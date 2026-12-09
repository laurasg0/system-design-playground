import { useEffect, useReducer } from 'react'
import type { RunResult } from '../../engine'
import { useI18n } from '../i18n/i18n'
import { initPlayback, playbackReducer, SPEED_OPTIONS } from '../state/playback'

export function PlaybackControls({ result }: { readonly result: RunResult }) {
  const { t } = useI18n()
  const [state, dispatch] = useReducer(playbackReducer, result.simulatedMs, initPlayback)

  useEffect(() => {
    if (!state.playing) {
      return
    }
    let frame = 0
    let last = performance.now()
    const loop = (now: number) => {
      dispatch({ type: 'tick', elapsedRealMs: now - last })
      last = now
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [state.playing])

  return (
    <section className="playback" aria-label={t('playbackTitle')}>
      <h2 className="section-title">{t('playbackTitle')}</h2>
      <div className="playback-controls">
        <button
          type="button"
          className="playback-toggle"
          onClick={() => dispatch({ type: 'toggle' })}
          aria-label={state.playing ? t('playbackPause') : t('playbackPlay')}
        >
          <span aria-hidden="true">{state.playing ? '❚❚' : '▶'}</span>
        </button>
        <input
          type="range"
          min={0}
          max={result.simulatedMs}
          step={1}
          value={Math.round(state.timeMs)}
          onChange={(event) => dispatch({ type: 'seek', timeMs: Number(event.target.value) })}
          aria-label={t('playbackSeek')}
        />
        <span className="playback-time">
          {(state.timeMs / 1000).toFixed(1)} s / {(result.simulatedMs / 1000).toFixed(1)} s
        </span>
        <label className="playback-speed">
          <span>{t('playbackSpeed')}</span>
          <select
            value={state.speed}
            onChange={(event) => dispatch({ type: 'set-speed', speed: Number(event.target.value) })}
          >
            {SPEED_OPTIONS.map((speed) => (
              <option key={speed} value={speed}>
                {speed}×
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="hint">{t('playbackHint')}</p>
    </section>
  )
}

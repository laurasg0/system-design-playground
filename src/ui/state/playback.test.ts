import { describe, expect, it } from 'vitest'
import { runScenario } from '../../engine'
import { DEFAULT_SCENARIO } from './playground-state'
import { eventsUpTo, initPlayback, playbackReducer } from './playback'

describe('playback', () => {
  it('advances according to speed and stops at the end', () => {
    let state = initPlayback(1000)
    state = playbackReducer(state, { type: 'toggle' })
    state = playbackReducer(state, { type: 'set-speed', speed: 2 })
    state = playbackReducer(state, { type: 'tick', elapsedRealMs: 100 })
    expect(state.timeMs).toBe(200)
    state = playbackReducer(state, { type: 'tick', elapsedRealMs: 1000 })
    expect(state.timeMs).toBe(1000)
    expect(state.playing).toBe(false)
  })

  it('restarts from the beginning when toggled at the end', () => {
    const state = playbackReducer({ ...initPlayback(500), timeMs: 500 }, { type: 'toggle' })
    expect(state).toMatchObject({ playing: true, timeMs: 0 })
  })

  it('clamps seeks and ignores ticks while paused', () => {
    let state = initPlayback(500)
    state = playbackReducer(state, { type: 'seek', timeMs: -20 })
    expect(state.timeMs).toBe(0)
    state = playbackReducer(state, { type: 'seek', timeMs: 900 })
    expect(state.timeMs).toBe(500)
    expect(playbackReducer(state, { type: 'tick', elapsedRealMs: 50 }).timeMs).toBe(500)
  })

  it('does not alter the run it replays', () => {
    const run = runScenario(DEFAULT_SCENARIO)
    const eventsBefore = JSON.stringify(run.events)
    const metricsBefore = JSON.stringify(run.metrics)

    let playback = initPlayback(run.simulatedMs)
    playback = playbackReducer(playback, { type: 'toggle' })
    playback = playbackReducer(playback, { type: 'tick', elapsedRealMs: 250 })
    const visible = eventsUpTo(run.events, playback.timeMs)

    expect(visible.length).toBeLessThanOrEqual(run.events.length)
    expect(JSON.stringify(run.events)).toBe(eventsBefore)
    expect(JSON.stringify(run.metrics)).toBe(metricsBefore)
  })
})

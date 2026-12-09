import type { LoggedEvent } from '../../engine'

export interface PlaybackState {
  readonly playing: boolean
  readonly speed: number
  readonly timeMs: number
  readonly durationMs: number
}

export type PlaybackAction =
  | { readonly type: 'toggle' }
  | { readonly type: 'set-speed'; readonly speed: number }
  | { readonly type: 'seek'; readonly timeMs: number }
  | { readonly type: 'tick'; readonly elapsedRealMs: number }

export const SPEED_OPTIONS: readonly number[] = [0.5, 1, 2, 4, 8]

export function initPlayback(durationMs: number): PlaybackState {
  return { playing: false, speed: 1, timeMs: 0, durationMs }
}

export function playbackReducer(state: PlaybackState, action: PlaybackAction): PlaybackState {
  switch (action.type) {
    case 'toggle':
      if (state.playing || state.timeMs >= state.durationMs) {
        return state.playing ? { ...state, playing: false } : { ...state, playing: true, timeMs: 0 }
      }
      return { ...state, playing: true }
    case 'set-speed':
      return { ...state, speed: action.speed }
    case 'seek':
      return { ...state, timeMs: clamp(action.timeMs, 0, state.durationMs) }
    case 'tick': {
      if (!state.playing) {
        return state
      }
      const next = state.timeMs + action.elapsedRealMs * state.speed
      if (next >= state.durationMs) {
        return { ...state, timeMs: state.durationMs, playing: false }
      }
      return { ...state, timeMs: next }
    }
  }
}

export function eventsUpTo<T>(
  events: readonly LoggedEvent<T>[],
  timeMs: number,
): readonly LoggedEvent<T>[] {
  return events.filter((entry) => entry.time <= timeMs)
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

import { describe, expect, it } from 'vitest'
import { DEFAULT_SCENARIO } from './playground-state'
import { loadConfig, saveConfig, type KeyValueStore } from './storage'

function memoryStore(): KeyValueStore & { readonly data: Map<string, string> } {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value)
    },
  }
}

describe('config storage', () => {
  it('round-trips a valid configuration', () => {
    const store = memoryStore()
    saveConfig(store, DEFAULT_SCENARIO)
    expect(loadConfig(store)).toEqual(DEFAULT_SCENARIO)
  })

  it('returns undefined when nothing is stored', () => {
    expect(loadConfig(memoryStore())).toBeUndefined()
  })

  it('ignores invalid JSON or invalid shapes', () => {
    const store = memoryStore()
    store.setItem('sdp.config', '{not json')
    expect(loadConfig(store)).toBeUndefined()
    store.setItem('sdp.config', JSON.stringify({ ...DEFAULT_SCENARIO, arrivalRatePerSecond: 0 }))
    expect(loadConfig(store)).toBeUndefined()
    store.setItem(
      'sdp.config',
      JSON.stringify({ ...DEFAULT_SCENARIO, api: { servers: 3, serviceMeanMs: 20, capacity: 2 } }),
    )
    expect(loadConfig(store)).toBeUndefined()
  })
})

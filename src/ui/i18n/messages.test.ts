import { describe, expect, it } from 'vitest'
import { messages, translate } from './messages'

describe('messages', () => {
  it('has the same keys in every locale', () => {
    expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.es).sort())
  })

  it('has no empty translations', () => {
    for (const dictionary of Object.values(messages)) {
      for (const value of Object.values(dictionary)) {
        expect(value.length).toBeGreaterThan(0)
      }
    }
  })

  it('translates a key in both locales', () => {
    expect(translate('es', 'runButton')).not.toBe(translate('en', 'runButton'))
  })
})

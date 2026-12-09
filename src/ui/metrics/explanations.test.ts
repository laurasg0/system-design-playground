import { describe, expect, it } from 'vitest'
import { messages } from '../i18n/messages'
import { METRIC_EXPLANATIONS } from './explanations'

describe('metric explanations', () => {
  it('covers the same metrics in every locale', () => {
    expect(Object.keys(METRIC_EXPLANATIONS.en).sort()).toEqual(
      Object.keys(METRIC_EXPLANATIONS.es).sort(),
    )
  })

  it('has no empty text', () => {
    for (const explanations of Object.values(METRIC_EXPLANATIONS)) {
      for (const explanation of Object.values(explanations)) {
        expect(explanation.definition.length).toBeGreaterThan(0)
        expect(explanation.interpretation.length).toBeGreaterThan(0)
        expect(explanation.formula.length).toBeGreaterThan(0)
      }
    }
  })

  it('keeps the UI dictionaries in sync', () => {
    expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.es).sort())
  })
})

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { translate, type Locale, type MessageKey } from './messages'

interface I18n {
  readonly locale: Locale
  readonly setLocale: (locale: Locale) => void
  readonly t: (key: MessageKey) => string
}

const I18nContext = createContext<I18n | undefined>(undefined)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>('es')
  const value = useMemo<I18n>(
    () => ({ locale, setLocale, t: (key) => translate(locale, key) }),
    [locale],
  )
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18n {
  const value = useContext(I18nContext)
  if (value === undefined) {
    throw new Error('useI18n must be used within I18nProvider')
  }
  return value
}

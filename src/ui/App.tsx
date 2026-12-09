import { useReducer } from 'react'
import { runScenario, type RunResult } from '../engine'
import { I18nProvider, useI18n } from './i18n/i18n'
import type { Locale, MessageKey } from './i18n/messages'
import {
  GUIDED_STEPS,
  initialPlaygroundState,
  playgroundReducer,
  type GuidedStep,
} from './state/playground-state'

const STEP_LABEL_KEYS: Record<GuidedStep, MessageKey> = {
  objective: 'stepObjective',
  hypothesis: 'stepHypothesis',
  configure: 'stepConfigure',
  run: 'stepRun',
  observe: 'stepObserve',
  compare: 'stepCompare',
  reflect: 'stepReflect',
}

function App() {
  return (
    <I18nProvider>
      <Playground />
    </I18nProvider>
  )
}

function Playground() {
  const { t, locale, setLocale } = useI18n()
  const [state, dispatch] = useReducer(playgroundReducer, initialPlaygroundState)

  const run = () => {
    dispatch({ type: 'run-completed', result: runScenario(state.config) })
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <h1>{t('appTitle')}</h1>
          <span className="scenario-title">{t('scenarioTitle')}</span>
        </div>
        <div className="header-actions">
          {state.result !== undefined && (
            <span className="run-status">{t(statusKey(state.result.status.state))}</span>
          )}
          <label className="locale-switch">
            <span>{t('localeLabel')}</span>
            <select value={locale} onChange={(event) => setLocale(event.target.value as Locale)}>
              <option value="es">ES</option>
              <option value="en">EN</option>
            </select>
          </label>
        </div>
      </header>

      <nav className="step-nav" aria-label={t('scenarioTitle')}>
        {GUIDED_STEPS.map((step, index) => (
          <span
            key={step}
            className={step === state.step ? 'step-chip step-chip-active' : 'step-chip'}
            aria-current={step === state.step ? 'step' : undefined}
          >
            {index + 1}. {t(STEP_LABEL_KEYS[step])}
          </span>
        ))}
      </nav>

      <main className="step-panel">
        {state.step === 'objective' && <p className="prose">{t('objectiveBody')}</p>}

        {state.step === 'hypothesis' && (
          <div className="stack">
            <p className="prose">{t('hypothesisPrompt')}</p>
            <textarea
              className="hypothesis-input"
              value={state.hypothesis}
              placeholder={t('hypothesisPlaceholder')}
              rows={4}
              onChange={(event) =>
                dispatch({ type: 'set-hypothesis', hypothesis: event.target.value })
              }
            />
            <p className="hint">{t('hypothesisIncentive')}</p>
          </div>
        )}

        {state.step === 'configure' && (
          <div className="stack">
            <p className="prose">{t('configureIntro')}</p>
            <dl className="config-grid">
              <div>
                <dt>{t('arrivalRate')}</dt>
                <dd>{state.config.arrivalRatePerSecond} req/s</dd>
              </div>
              <div>
                <dt>{t('horizon')}</dt>
                <dd>{state.config.horizonMs / 1000} s</dd>
              </div>
              <div>
                <dt>{t('seed')}</dt>
                <dd>{state.config.seed}</dd>
              </div>
              <div>
                <dt>API · {t('servers')}</dt>
                <dd>{state.config.api.servers}</dd>
              </div>
              <div>
                <dt>API · {t('serviceMean')}</dt>
                <dd>{state.config.api.serviceMeanMs} ms</dd>
              </div>
              <div>
                <dt>API · {t('capacity')}</dt>
                <dd>{state.config.api.capacity}</dd>
              </div>
              <div>
                <dt>BD · {t('servers')}</dt>
                <dd>{state.config.db.servers}</dd>
              </div>
              <div>
                <dt>BD · {t('serviceMean')}</dt>
                <dd>{state.config.db.serviceMeanMs} ms</dd>
              </div>
              <div>
                <dt>BD · {t('capacity')}</dt>
                <dd>{state.config.db.capacity}</dd>
              </div>
            </dl>
          </div>
        )}

        {state.step === 'run' && (
          <div className="stack">
            <button type="button" className="primary-action" onClick={run}>
              {t('runButton')}
            </button>
            <p className="hint">{t('runHint')}</p>
          </div>
        )}

        {state.step === 'observe' && <ObserveStep result={state.result} />}

        {state.step === 'compare' && <p className="prose">{t('compareEmpty')}</p>}

        {state.step === 'reflect' && (
          <ol className="prose reflect-list">
            <li>{t('reflectQ1')}</li>
            <li>{t('reflectQ2')}</li>
            <li>{t('reflectQ3')}</li>
          </ol>
        )}
      </main>

      <footer className="step-actions">
        <button
          type="button"
          onClick={() => dispatch({ type: 'previous' })}
          disabled={state.step === 'objective'}
        >
          {t('back')}
        </button>
        <button
          type="button"
          onClick={() => dispatch({ type: 'next' })}
          disabled={state.step === 'reflect'}
        >
          {t('next')}
        </button>
      </footer>
    </div>
  )
}

function ObserveStep({ result }: { readonly result: RunResult | undefined }) {
  const { t } = useI18n()
  if (result === undefined) {
    return <p className="prose">{t('observeEmpty')}</p>
  }
  const { metrics } = result
  return (
    <dl className="metric-cards">
      <div className="metric-card">
        <dt>{t('metricCompleted')}</dt>
        <dd>{metrics.completed}</dd>
      </div>
      <div className="metric-card">
        <dt>{t('metricRejected')}</dt>
        <dd>{metrics.rejected}</dd>
      </div>
      <div className="metric-card">
        <dt>{t('metricPending')}</dt>
        <dd>{metrics.pending}</dd>
      </div>
      <div className="metric-card">
        <dt>{t('metricMeanLatency')}</dt>
        <dd>
          {metrics.latency.meanMs === undefined
            ? t('unavailable')
            : `${metrics.latency.meanMs.toFixed(1)} ms`}
        </dd>
      </div>
    </dl>
  )
}

function statusKey(state: 'completed' | 'interrupted' | 'cancelled'): MessageKey {
  if (state === 'completed') {
    return 'statusCompleted'
  }
  if (state === 'interrupted') {
    return 'statusInterrupted'
  }
  return 'statusCancelled'
}

export default App

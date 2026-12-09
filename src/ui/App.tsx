import { useEffect, useReducer, useState } from 'react'
import type { RunResult, ScenarioConfig } from '../engine'
import { exportRun } from './export/export-run'
import { EventExplorer } from './components/EventExplorer'
import { MetricsPanel } from './components/MetricsPanel'
import { PlaybackControls } from './components/PlaybackControls'
import { Topology } from './components/Topology'
import { I18nProvider, useI18n } from './i18n/i18n'
import type { Locale, MessageKey } from './i18n/messages'
import { compareRuns, type ComparisonMetricId, type ComparisonWarning } from './state/comparison'
import {
  DEFAULT_SCENARIO,
  GUIDED_STEPS,
  initialPlaygroundState,
  playgroundReducer,
  withParam,
  type GuidedStep,
  type ParamField,
  type PlaygroundState,
} from './state/playground-state'
import { loadConfig, saveConfig, type KeyValueStore } from './state/storage'
import { useSimulation } from './worker/use-simulation'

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
  const [state, dispatch] = useReducer(playgroundReducer, window.localStorage, initStateFromStorage)

  useEffect(() => {
    saveConfig(window.localStorage, state.config)
  }, [state.config])

  const simulation = useSimulation()

  const run = () => {
    simulation.run(state.config, (result) => dispatch({ type: 'run-completed', result }))
  }
  const updateConfig = (config: ScenarioConfig) => dispatch({ type: 'set-config', config })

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
          <div className="stack-wide">
            <p className="hint">{t('configResetNotice')}</p>
            <fieldset className="field-group">
              <legend>{t('globalSection')}</legend>
              <div className="field-grid">
                <ParamInput
                  label={t('arrivalRate')}
                  unit="req/s"
                  field="arrivalRatePerSecond"
                  config={state.config}
                  onChange={updateConfig}
                />
                <ParamInput
                  label={t('horizon')}
                  unit="ms"
                  field="horizonMs"
                  config={state.config}
                  onChange={updateConfig}
                />
                <ParamInput
                  label={t('seed')}
                  field="seed"
                  config={state.config}
                  onChange={updateConfig}
                />
              </div>
            </fieldset>
            <fieldset className="field-group">
              <legend>{t('apiSection')}</legend>
              <div className="field-grid">
                <ParamInput
                  label={t('servers')}
                  field="api.servers"
                  config={state.config}
                  onChange={updateConfig}
                />
                <ParamInput
                  label={t('serviceMean')}
                  unit="ms"
                  field="api.serviceMeanMs"
                  config={state.config}
                  onChange={updateConfig}
                />
                <ParamInput
                  label={t('capacity')}
                  field="api.capacity"
                  config={state.config}
                  onChange={updateConfig}
                />
              </div>
            </fieldset>
            <fieldset className="field-group">
              <legend>{t('dbSection')}</legend>
              <div className="field-grid">
                <ParamInput
                  label={t('servers')}
                  field="db.servers"
                  config={state.config}
                  onChange={updateConfig}
                />
                <ParamInput
                  label={t('serviceMean')}
                  unit="ms"
                  field="db.serviceMeanMs"
                  config={state.config}
                  onChange={updateConfig}
                />
                <ParamInput
                  label={t('capacity')}
                  field="db.capacity"
                  config={state.config}
                  onChange={updateConfig}
                />
              </div>
            </fieldset>
          </div>
        )}

        {state.step === 'run' && (
          <div className="stack">
            <div className="run-actions">
              <button
                type="button"
                className="primary-action"
                onClick={run}
                disabled={simulation.running}
              >
                {simulation.running ? t('runRunning') : t('runButton')}
              </button>
              {simulation.running && (
                <button type="button" className="secondary-action" onClick={simulation.cancel}>
                  {t('runCancel')}
                </button>
              )}
            </div>
            {simulation.error !== undefined && (
              <p className="field-error" role="alert">
                {t('runError')}: {simulation.error}
              </p>
            )}
            <p className="hint">{t('runHint')}</p>
          </div>
        )}

        {state.step === 'observe' && (
          <ObserveStep result={state.result} hypothesis={state.hypothesis} />
        )}

        {state.step === 'compare' && (
          <CompareStep
            runs={state.runs}
            onUsePreviousSeed={(seed) => updateConfig({ ...state.config, seed })}
          />
        )}

        {state.step === 'reflect' && (
          <div className="stack-wide">
            <ol className="prose reflect-list">
              <li>{t('reflectQ1')}</li>
              <li>{t('reflectQ2')}</li>
              <li>{t('reflectQ3')}</li>
            </ol>
            <details className="model-details">
              <summary>{t('modelDetailsTitle')}</summary>
              <ul className="prose">
                <li>{t('modelDetail1')}</li>
                <li>{t('modelDetail2')}</li>
                <li>{t('modelDetail3')}</li>
                <li>{t('modelDetail4')}</li>
                <li>{t('modelDetail5')}</li>
                <li>{t('modelDetail6')}</li>
              </ul>
            </details>
          </div>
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

interface ParamInputProps {
  readonly label: string
  readonly unit?: string
  readonly field: ParamField
  readonly config: ScenarioConfig
  readonly onChange: (config: ScenarioConfig) => void
}

function ParamInput({ label, unit, field, config, onChange }: ParamInputProps) {
  const { t } = useI18n()
  const [draft, setDraft] = useState(() => String(currentValue(config, field)))
  const [invalid, setInvalid] = useState(false)
  const integer = field === 'seed' || field.endsWith('servers') || field.endsWith('capacity')

  return (
    <label className="field">
      <span className="field-label">
        {label}
        {unit !== undefined && <span className="field-unit"> ({unit})</span>}
      </span>
      <input
        type="number"
        step={integer ? 1 : 'any'}
        className={invalid ? 'field-input field-input-invalid' : 'field-input'}
        value={draft}
        onChange={(event) => {
          const text = event.target.value
          setDraft(text)
          const next = text.trim() === '' ? undefined : withParam(config, field, Number(text))
          setInvalid(next === undefined)
          if (next !== undefined) {
            onChange(next)
          }
        }}
      />
      {invalid && (
        <span className="field-error" role="alert">
          {t('invalidParam')}
        </span>
      )}
    </label>
  )
}

function currentValue(config: ScenarioConfig, field: ParamField): number {
  switch (field) {
    case 'arrivalRatePerSecond':
      return config.arrivalRatePerSecond
    case 'horizonMs':
      return config.horizonMs
    case 'seed':
      return config.seed
    case 'api.servers':
      return config.api.servers
    case 'api.serviceMeanMs':
      return config.api.serviceMeanMs
    case 'api.capacity':
      return config.api.capacity
    case 'db.servers':
      return config.db.servers
    case 'db.serviceMeanMs':
      return config.db.serviceMeanMs
    case 'db.capacity':
      return config.db.capacity
  }
}

function initStateFromStorage(store: KeyValueStore): PlaygroundState {
  return { ...initialPlaygroundState, config: loadConfig(store) ?? DEFAULT_SCENARIO }
}

function ObserveStep({
  result,
  hypothesis,
}: {
  readonly result: RunResult | undefined
  readonly hypothesis: string
}) {
  const { t } = useI18n()
  if (result === undefined) {
    return <p className="prose">{t('observeEmpty')}</p>
  }
  return (
    <div className="stack-wide">
      <Topology result={result} />
      <PlaybackControls result={result} />
      <MetricsPanel result={result} />
      <EventExplorer result={result} />
      <ExportControls result={result} hypothesis={hypothesis} />
    </div>
  )
}

function ExportControls({
  result,
  hypothesis,
}: {
  readonly result: RunResult
  readonly hypothesis: string
}) {
  const { t } = useI18n()
  const [includeEvents, setIncludeEvents] = useState(false)

  const download = () => {
    const payload = exportRun(result, {
      hypothesis: hypothesis === '' ? undefined : hypothesis,
      includeEvents,
    })
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `sdp-run-${Date.now()}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section className="export-controls" aria-label={t('exportTitle')}>
      <h2 className="section-title">{t('exportTitle')}</h2>
      <label className="checkbox-field">
        <input
          type="checkbox"
          checked={includeEvents}
          onChange={(event) => setIncludeEvents(event.target.checked)}
        />
        <span>{t('exportIncludeEvents')}</span>
      </label>
      {includeEvents && <p className="hint">{t('exportWarning')}</p>}
      <button type="button" className="secondary-action" onClick={download}>
        {t('exportButton')}
      </button>
    </section>
  )
}

const WARNING_KEYS: Record<ComparisonWarning, MessageKey> = {
  'multiple-parameters': 'warningMultipleParameters',
  'different-seed': 'warningDifferentSeed',
  'partial-vs-complete': 'warningPartial',
}

function CompareStep({
  runs,
  onUsePreviousSeed,
}: {
  readonly runs: readonly RunResult[]
  readonly onUsePreviousSeed: (seed: number) => void
}) {
  const { t } = useI18n()
  if (runs.length < 2) {
    return <p className="prose">{t('compareNeedTwo')}</p>
  }
  const baseline = runs[runs.length - 2]
  const candidate = runs[runs.length - 1]
  const comparison = compareRuns(baseline, candidate)
  return (
    <div className="stack-wide">
      {comparison.warnings.length > 0 && (
        <ul className="warning-list">
          {comparison.warnings.map((warning) => (
            <li key={warning}>{t(WARNING_KEYS[warning])}</li>
          ))}
        </ul>
      )}
      <div className="event-table-wrapper">
        <table className="event-table">
          <thead>
            <tr>
              <th scope="col">{t('columnType')}</th>
              <th scope="col">{t('compareBaseline')}</th>
              <th scope="col">{t('compareCandidate')}</th>
              <th scope="col">{t('compareDelta')}</th>
            </tr>
          </thead>
          <tbody>
            {comparison.rows.map((row) => (
              <tr key={row.id}>
                <td>{metricLabel(t, row.id)}</td>
                <td>{formatMetric(row.baseline, t('unavailable'))}</td>
                <td>{formatMetric(row.candidate, t('unavailable'))}</td>
                <td>{formatMetric(row.delta, '–')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        type="button"
        className="secondary-action"
        onClick={() => onUsePreviousSeed(baseline.config.seed)}
      >
        {t('repeatWithPreviousSeed')}
      </button>
    </div>
  )
}

function metricLabel(t: (key: MessageKey) => string, id: ComparisonMetricId): string {
  switch (id) {
    case 'completed':
      return t('metricCompleted')
    case 'rejected':
      return t('metricRejected')
    case 'pending':
      return t('metricPending')
    case 'meanLatency':
      return t('metricMeanLatency')
    case 'p95Latency':
      return 'p95'
    case 'throughput':
      return t('metricThroughput')
    case 'rejectionRate':
      return t('metricRejectionRate')
    case 'endToEndWait':
      return t('metricEndToEndWait')
  }
}

function formatMetric(value: number | undefined, fallback: string): string {
  return value === undefined ? fallback : value.toFixed(2)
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

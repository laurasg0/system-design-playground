import { useState } from 'react'
import type { RunResult, SimulationEvent } from '../../engine'
import { useI18n } from '../i18n/i18n'
import type { MessageKey } from '../i18n/messages'
import { eventNode, filterEvents, type EventFilters } from '../metrics/event-filters'

const KIND_LABELS: Record<SimulationEvent['kind'], MessageKey> = {
  'request-generated': 'eventRequestGenerated',
  'api-service-start': 'eventApiServiceStart',
  'api-service-end': 'eventApiServiceEnd',
  'api-rejected': 'eventApiRejected',
  'db-arrival': 'eventDbArrival',
  'db-service-start': 'eventDbServiceStart',
  'db-service-end': 'eventDbServiceEnd',
  'db-rejected': 'eventDbRejected',
  'request-completed': 'eventRequestCompleted',
}

const KINDS = Object.keys(KIND_LABELS) as SimulationEvent['kind'][]
const MAX_ROWS = 300

function numberFrom(value: string): number | undefined {
  return value === '' ? undefined : Number(value)
}

export function EventExplorer({ result }: { readonly result: RunResult }) {
  const { t } = useI18n()
  const [filters, setFilters] = useState<EventFilters>({})
  const update = (patch: EventFilters) => setFilters({ ...filters, ...patch })
  const matches = filterEvents(result.events, filters)
  const visible = matches.slice(0, MAX_ROWS)

  return (
    <section className="event-explorer" aria-label={t('explorerTitle')}>
      <h2 className="section-title">{t('explorerTitle')}</h2>
      <div className="event-filters">
        <label>
          <span>{t('filterKind')}</span>
          <select
            value={filters.kind ?? ''}
            onChange={(event) =>
              update({
                kind:
                  event.target.value === ''
                    ? undefined
                    : (event.target.value as SimulationEvent['kind']),
              })
            }
          >
            <option value="">{t('allKinds')}</option>
            {KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {t(KIND_LABELS[kind])}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>{t('filterNode')}</span>
          <select
            value={filters.node ?? ''}
            onChange={(event) =>
              update({
                node: event.target.value === '' ? undefined : (event.target.value as 'api' | 'db'),
              })
            }
          >
            <option value="">{t('allNodes')}</option>
            <option value="api">API</option>
            <option value="db">{t('nodeDb')}</option>
          </select>
        </label>
        <label>
          <span>{t('filterRequest')}</span>
          <input
            type="number"
            min={0}
            value={filters.requestId ?? ''}
            onChange={(event) => update({ requestId: numberFrom(event.target.value) })}
          />
        </label>
        <label>
          <span>{t('filterFrom')}</span>
          <input
            type="number"
            min={0}
            value={filters.fromMs ?? ''}
            onChange={(event) => update({ fromMs: numberFrom(event.target.value) })}
          />
        </label>
        <label>
          <span>{t('filterTo')}</span>
          <input
            type="number"
            min={0}
            value={filters.toMs ?? ''}
            onChange={(event) => update({ toMs: numberFrom(event.target.value) })}
          />
        </label>
      </div>
      <p className="hint">
        {t('showing')} {visible.length} / {matches.length}
      </p>
      {matches.length === 0 ? (
        <p className="hint">{t('noEvents')}</p>
      ) : (
        <div className="event-table-wrapper">
          <table className="event-table">
            <thead>
              <tr>
                <th scope="col">{t('columnSequence')}</th>
                <th scope="col">{t('columnTime')}</th>
                <th scope="col">{t('columnType')}</th>
                <th scope="col">{t('columnNode')}</th>
                <th scope="col">{t('columnRequest')}</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((entry) => (
                <tr key={entry.sequence}>
                  <td>{entry.sequence}</td>
                  <td>{entry.time.toFixed(1)}</td>
                  <td>{t(KIND_LABELS[entry.event.kind])}</td>
                  <td>{eventNode(entry.event) ?? '–'}</td>
                  <td>{entry.event.requestId}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

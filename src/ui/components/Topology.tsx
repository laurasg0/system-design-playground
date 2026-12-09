import { Fragment } from 'react'
import type { RunResult } from '../../engine'
import { useI18n } from '../i18n/i18n'
import type { MessageKey } from '../i18n/messages'
import { nodeState, type NodeState } from '../state/node-state'

const STATE_LABEL_KEYS: Record<NodeState, MessageKey> = {
  normal: 'stateNormal',
  saturated: 'stateSaturated',
  full: 'stateFull',
}

const STATE_ICONS: Record<NodeState, string> = {
  normal: '●',
  saturated: '▲',
  full: '■',
}

interface NodeView {
  readonly id: string
  readonly title: string
  readonly state: NodeState
  readonly stats: readonly (readonly [string, string])[]
}

export function Topology({ result }: { readonly result: RunResult }) {
  const { t } = useI18n()
  const { config, metrics } = result

  const nodes: readonly NodeView[] = [
    {
      id: 'client',
      title: t('nodeClient'),
      state: 'normal',
      stats: [[t('fieldGenerated'), String(metrics.generated)]],
    },
    {
      id: 'api',
      title: t('nodeApi'),
      state: nodeState({ ...metrics.api, capacity: config.api.capacity }),
      stats: [
        [t('fieldQueue'), String(metrics.api.queueLength)],
        [t('fieldInService'), `${metrics.api.inService}/${config.api.servers}`],
        [t('fieldUtilization'), formatPercent(metrics.api.utilization, t('unavailable'))],
        [t('fieldRejected'), String(metrics.api.rejected)],
      ],
    },
    {
      id: 'db',
      title: t('nodeDb'),
      state: nodeState({ ...metrics.db, capacity: config.db.capacity }),
      stats: [
        [t('fieldQueue'), String(metrics.db.queueLength)],
        [t('fieldInService'), `${metrics.db.inService}/${config.db.servers}`],
        [t('fieldUtilization'), formatPercent(metrics.db.utilization, t('unavailable'))],
        [t('fieldRejected'), String(metrics.db.rejected)],
      ],
    },
  ]

  return (
    <section className="topology-section" aria-label={t('topologyTitle')}>
      <h2 className="section-title">{t('topologyTitle')}</h2>
      <div className="topology">
        {nodes.map((node, index) => (
          <Fragment key={node.id}>
            {index > 0 && (
              <span className="topology-arrow" aria-hidden="true">
                →
              </span>
            )}
            <article className={`topology-node topology-node-${node.state}`}>
              <h3>{node.title}</h3>
              <p className="topology-state">
                <span aria-hidden="true">{STATE_ICONS[node.state]}</span>{' '}
                {t(STATE_LABEL_KEYS[node.state])}
              </p>
              <dl>
                {node.stats.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </article>
          </Fragment>
        ))}
      </div>
      <ul className="topology-legend">
        <li>
          <span aria-hidden="true">●</span> {t('stateNormal')}
        </li>
        <li>
          <span aria-hidden="true">▲</span> {t('stateSaturated')}
        </li>
        <li>
          <span aria-hidden="true">■</span> {t('stateFull')}
        </li>
      </ul>
    </section>
  )
}

function formatPercent(value: number | undefined, unavailable: string): string {
  return value === undefined ? unavailable : `${Math.round(value * 100)} %`
}

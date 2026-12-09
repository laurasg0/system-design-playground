import type { Locale } from '../i18n/messages'

export type MetricId =
  | 'completed'
  | 'rejected'
  | 'pending'
  | 'meanLatency'
  | 'p95Latency'
  | 'throughput'
  | 'rejectionRate'

export interface MetricExplanation {
  readonly definition: string
  readonly interpretation: string
  readonly formula: string
}

export const METRIC_EXPLANATIONS: Record<Locale, Record<MetricId, MetricExplanation>> = {
  es: {
    completed: {
      definition: 'Peticiones que terminaron su servicio en la base de datos.',
      interpretation: 'Es el trabajo que salió del sistema; compáralo con rechazadas y pendientes.',
      formula: 'N.º de eventos request-completed',
    },
    rejected: {
      definition: 'Peticiones no admitidas en un nodo por falta de capacidad.',
      interpretation: 'Un rechazo en la BD pudo haber consumido antes recursos de la API.',
      formula: 'Rechazadas en API + rechazadas en BD',
    },
    pending: {
      definition: 'Peticiones generadas que al cerrar la ventana siguen en cola o en servicio.',
      interpretation:
        'Si es alto, la ventana terminó con trabajo en vuelo; no cuentan como completadas.',
      formula: 'Generadas − completadas − rechazadas',
    },
    meanLatency: {
      definition: 'Media del tiempo entre generación y finalización de las completadas.',
      interpretation:
        'Incluye esperas y servicios de toda la ruta; un promedio alto puede ocultar colas peores.',
      formula: 'Σ(completada − generada) / N completadas',
    },
    p95Latency: {
      definition: 'Percentil 95 de la latencia de las completadas (método nearest-rank).',
      interpretation: 'El 95 % tardó esto o menos; muestra la cola que la media esconde.',
      formula: 'Valor en la posición ⌈0.95 · N⌉ de las latencias ordenadas',
    },
    throughput: {
      definition: 'Peticiones completadas por segundo en la ventana efectiva.',
      interpretation: 'No puede sostenerse por encima de la capacidad del cuello de botella.',
      formula: 'Completadas / T_eff',
    },
    rejectionRate: {
      definition: 'Proporción de peticiones generadas que fueron rechazadas.',
      interpretation: 'Mide pérdida por capacidad, no errores de código.',
      formula: 'Rechazadas / generadas',
    },
  },
  en: {
    completed: {
      definition: 'Requests that finished their service at the database.',
      interpretation: 'It is work that left the system; compare it with rejected and pending.',
      formula: 'Count of request-completed events',
    },
    rejected: {
      definition: 'Requests not admitted at a node because of capacity.',
      interpretation: 'A rejection at the DB may have consumed API resources first.',
      formula: 'API rejections + DB rejections',
    },
    pending: {
      definition: 'Generated requests still queued or in service when the window closes.',
      interpretation:
        'A high value means the window ended with work in flight; they are not completed.',
      formula: 'Generated − completed − rejected',
    },
    meanLatency: {
      definition: 'Mean time between generation and completion for completed requests.',
      interpretation:
        'Includes waits and services along the whole path; an average may hide worse queues.',
      formula: 'Σ(completed − generated) / N completed',
    },
    p95Latency: {
      definition: '95th percentile of completed latency (nearest-rank).',
      interpretation: '95 % took this or less; it shows the tail the mean hides.',
      formula: 'Value at position ⌈0.95 · N⌉ of sorted latencies',
    },
    throughput: {
      definition: 'Completed requests per second over the effective window.',
      interpretation: 'It cannot be sustained above the bottleneck capacity.',
      formula: 'Completed / T_eff',
    },
    rejectionRate: {
      definition: 'Share of generated requests that were rejected.',
      interpretation: 'It measures capacity loss, not code errors.',
      formula: 'Rejected / generated',
    },
  },
}

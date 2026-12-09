import { useEffect, useRef, useState } from 'react'
import type { RunResult, ScenarioConfig } from '../../engine'
import type { WorkerRequest, WorkerResponse } from './engine-worker'

export interface SimulationRunner {
  readonly running: boolean
  readonly error: string | undefined
  run(config: ScenarioConfig, onResult: (result: RunResult) => void): void
  cancel(): void
}

export function useSimulation(): SimulationRunner {
  const workerRef = useRef<Worker | undefined>(undefined)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<string | undefined>(undefined)

  useEffect(() => () => workerRef.current?.terminate(), [])

  const run = (config: ScenarioConfig, onResult: (result: RunResult) => void) => {
    workerRef.current?.terminate()
    const worker = new Worker(new URL('./engine-worker.ts', import.meta.url), { type: 'module' })
    workerRef.current = worker
    setError(undefined)
    setRunning(true)
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      worker.terminate()
      workerRef.current = undefined
      setRunning(false)
      if (event.data.type === 'result') {
        onResult(event.data.result)
      } else {
        setError(event.data.message)
      }
    }
    const request: WorkerRequest = { type: 'run', config }
    worker.postMessage(request)
  }

  const cancel = () => {
    workerRef.current?.terminate()
    workerRef.current = undefined
    setRunning(false)
  }

  return { running, error, run, cancel }
}

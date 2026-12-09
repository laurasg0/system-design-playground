import { runScenario, type RunResult, type ScenarioConfig } from '../../engine'

export type WorkerRequest = { readonly type: 'run'; readonly config: ScenarioConfig }

export type WorkerResponse =
  | { readonly type: 'result'; readonly result: RunResult }
  | { readonly type: 'error'; readonly message: string }

const scope = self as unknown as {
  addEventListener: (
    type: 'message',
    listener: (event: MessageEvent<WorkerRequest>) => void,
  ) => void
  postMessage: (value: WorkerResponse) => void
}

scope.addEventListener('message', (event) => {
  if (event.data.type !== 'run') {
    return
  }
  try {
    const result = runScenario(event.data.config)
    scope.postMessage({ type: 'result', result })
  } catch (error) {
    scope.postMessage({
      type: 'error',
      message: error instanceof Error ? error.message : String(error),
    })
  }
})

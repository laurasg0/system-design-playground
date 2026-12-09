export interface MmckParams {
  readonly servers: number
  readonly capacity: number
  readonly arrivalRatePerSecond: number
  readonly serviceMeanMs: number
}

export interface MmckReference {
  readonly rejectionProbability: number
  readonly meanQueue: number
  readonly utilization: number
}

export function mmckReference(params: MmckParams): MmckReference {
  const offeredLoad = (params.arrivalRatePerSecond * params.serviceMeanMs) / 1000
  const probabilities = mmckStateProbabilities(params.servers, params.capacity, offeredLoad)
  const rejectionProbability = probabilities[params.capacity]
  let meanInSystem = 0
  let meanQueue = 0
  probabilities.forEach((probability, inSystem) => {
    meanInSystem += inSystem * probability
    meanQueue += Math.max(inSystem - params.servers, 0) * probability
  })
  const meanInService = meanInSystem - meanQueue
  return {
    rejectionProbability,
    meanQueue,
    utilization: meanInService / params.servers,
  }
}

export function erlangB(servers: number, offeredLoad: number): number {
  let value = 1
  for (let index = 1; index <= servers; index += 1) {
    value = (offeredLoad * value) / (index + offeredLoad * value)
  }
  return value
}

function mmckStateProbabilities(servers: number, capacity: number, offeredLoad: number): number[] {
  const terms = Array.from({ length: capacity + 1 }, (_, inSystem) =>
    inSystem < servers
      ? offeredLoad ** inSystem / factorial(inSystem)
      : offeredLoad ** inSystem / (factorial(servers) * servers ** (inSystem - servers)),
  )
  const total = terms.reduce((sum, term) => sum + term, 0)
  return terms.map((term) => term / total)
}

function factorial(value: number): number {
  let result = 1
  for (let factor = 2; factor <= value; factor += 1) {
    result *= factor
  }
  return result
}

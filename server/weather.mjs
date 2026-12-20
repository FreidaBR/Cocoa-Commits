// One coarse Bengaluru observation, never a reporter's exact position.
export function weatherService(fetcher = fetch) {
  let current = null,
    next = 0
  async function refresh() {
    if (Date.now() < next) return
    next = Date.now() + 120000
    try {
      const response = await fetcher(
        'https://api.open-meteo.com/v1/forecast?latitude=12.97&longitude=77.59&current=apparent_temperature,precipitation&timeformat=unixtime',
        { signal: AbortSignal.timeout(6000) },
      )
      if (!response.ok) return
      const { current: c } = await response.json()
      if (![c?.time, c?.apparent_temperature, c?.precipitation].every(Number.isFinite)) return
      current = { at: c.time * 1000, feels: c.apparent_temperature, rain: c.precipitation }
      next = Date.now() + 900000
    } catch {
      /* Absent data is shown explicitly. */
    }
  }
  return {
    refresh,
    read: () => (current && Math.abs(Date.now() - current.at) < 5400000 ? current : null),
  }
}

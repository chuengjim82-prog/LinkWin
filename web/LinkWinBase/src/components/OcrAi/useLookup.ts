import { useEffect, useState } from 'react'
export function useLookup<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [state, setState] = useState<{ source?: typeof load; data?: T; error?: boolean }>({})
  const [revision, retry] = useState(0)
  useEffect(() => {
    const c = new AbortController()
    void load(c.signal)
      .then((data) => {
        if (!c.signal.aborted) setState({ source: load, data })
      })
      .catch(() => {
        if (!c.signal.aborted) setState({ source: load, error: true })
      })
    return () => c.abort()
  }, [load, revision])
  return {
    data: state.source === load ? state.data : undefined,
    error: state.source === load && state.error,
    retry: () => {
      setState({})
      retry((n) => n + 1)
    }
  }
}

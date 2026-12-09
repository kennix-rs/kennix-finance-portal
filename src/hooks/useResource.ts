import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError } from '../services/api'

/** Loads `load()` on mount and when `deps` change; `reload()` fetches again without clearing the data. */
export function useResource<T>(load: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<ApiError | null>(null)
  const [loading, setLoading] = useState(true)
  const loader = useRef(load)
  loader.current = load
  const reload = useCallback(async () => {
    setLoading(true)
    try {
      setData(await loader.current())
      setError(null)
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : new ApiError(String(caught), 'unknown', 0))
    } finally {
      setLoading(false)
    }
  }, [])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void reload() }, deps)
  return { data, error, loading, reload, setData }
}

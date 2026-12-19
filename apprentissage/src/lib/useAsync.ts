import { useEffect, useState } from 'react'

/** Petit hook : exécute une promesse et renvoie { data, error } */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<{ data?: T; error?: Error }>({})
  useEffect(() => {
    let alive = true
    setState({})
    fn().then(
      (data) => alive && setState({ data }),
      (error) => alive && setState({ error }),
    )
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return state
}

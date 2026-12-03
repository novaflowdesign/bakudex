import { useSyncExternalStore } from 'react'

/** Desktop layout breakpoint; keep in sync with `@media (min-width: 900px)` in index.css. */
const QUERY = '(min-width: 900px)'

function subscribe(onChange: () => void) {
  const mql = window.matchMedia(QUERY)
  mql.addEventListener('change', onChange)
  return () => mql.removeEventListener('change', onChange)
}

export function useDesktop(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches)
}

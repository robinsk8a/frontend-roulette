import { useSyncExternalStore } from 'react'

/**
 * The URL is the app's state. This subscribes React to `location.search`
 * (back/forward via popstate, our own pushes via a custom event).
 */
const NAVIGATE_EVENT = 'app:navigate'

function subscribe(callback: () => void): () => void {
  window.addEventListener('popstate', callback)
  window.addEventListener(NAVIGATE_EVENT, callback)
  return () => {
    window.removeEventListener('popstate', callback)
    window.removeEventListener(NAVIGATE_EVENT, callback)
  }
}

export function useSearch(): string {
  return useSyncExternalStore(subscribe, () => window.location.search, () => '')
}

/** Push a new query string; Back returns to the previous brief. */
export function navigate(search: string): void {
  window.history.pushState(null, '', `${window.location.pathname}${search}`)
  window.dispatchEvent(new Event(NAVIGATE_EVENT))
}

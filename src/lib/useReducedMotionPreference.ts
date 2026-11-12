import { useSyncExternalStore } from 'react'

const query = '(prefers-reduced-motion: reduce)'

function subscribe(onChange: () => void) {
  const media = window.matchMedia(query)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

function getSnapshot() {
  return window.matchMedia(query).matches
}

/** Also responds when the device preference changes while the page is open. */
export function useReducedMotionPreference() {
  return useSyncExternalStore(subscribe, getSnapshot, () => true)
}

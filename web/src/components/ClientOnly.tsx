'use client'

import { useSyncExternalStore, type ReactNode } from 'react'

const never = () => () => {}

/** For screens built from this tab's storage, which the server cannot see. */
export function ClientOnly({ children, fallback = null }: { children: ReactNode; fallback?: ReactNode }) {
  const inBrowser = useSyncExternalStore(never, () => true, () => false)
  return inBrowser ? children : fallback
}

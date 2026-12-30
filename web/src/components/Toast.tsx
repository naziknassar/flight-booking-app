'use client'

import { useEffect } from 'react'
import { CheckIcon } from './Icons'

/** A short success note. The live region stays mounted so screen readers hear each new message. */
export function Toast({ message, onDone }: { message: string; onDone: () => void }) {
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(onDone, 4000)
    return () => clearTimeout(timer)
  }, [message, onDone])
  return (
    <div role="status" className="no-print pointer-events-none fixed inset-x-4 bottom-4 z-20 flex justify-center">
      {message && <p className="appear flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-canvas shadow-card"><CheckIcon className="size-4" />{message}</p>}
    </div>
  )
}

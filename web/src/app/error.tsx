'use client'

import { messages as m } from '@/lib/i18n'

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div role="alert" className="py-16 text-center">
      <p>{m.errors.server}</p>
      <button type="button" onClick={reset} className="btn-primary mt-6">{m.results.retry}</button>
    </div>
  )
}

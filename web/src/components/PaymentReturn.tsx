'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { confirmPayment, errorCode } from '@/lib/api'
import { messages as m } from '@/lib/i18n'
import { bookingStore, tripStore } from '@/lib/storage'
import { Processing } from './Processing'

/** Where Stripe sends the visitor back. The API asks Stripe itself whether the money arrived. */
export function PaymentReturn() {
  const router = useRouter()
  const [request] = useState(() => ({
    sessionId: new URLSearchParams(window.location.search).get('session_id') ?? '',
    holdId: tripStore.load()?.holdId ?? '',
  }))
  const [error, setError] = useState(request.sessionId && request.holdId ? '' : m.errors.notFound)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!request.sessionId || !request.holdId) return
    let cancelled = false
    confirmPayment(request)
      .then((access) => {
        if (cancelled) return
        bookingStore.save(access)
        tripStore.clear()
        router.replace('/manage')
      })
      .catch((e: unknown) => { if (!cancelled) setError(m.errors[errorCode(e)]) })
    return () => { cancelled = true }
  }, [request, attempt, router])

  if (!error) return <Processing title={m.processing.confirmTitle} text={m.processing.confirmText} />
  return (
    <div role="alert" className="wrap card mt-10 grid max-w-md gap-4">
      <p>{error}</p>
      <button type="button" className="btn-primary" onClick={() => { setError(''); setAttempt((a) => a + 1) }}>{m.results.retry}</button>
      <Link href="/book" className="btn-quiet">{m.book.backToBooking}</Link>
    </div>
  )
}

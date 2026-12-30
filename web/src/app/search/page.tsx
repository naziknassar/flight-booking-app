import { Suspense } from 'react'
import type { Metadata } from 'next'
import { Results } from '@/components/Results'
import { messages as m } from '@/lib/i18n'

export const metadata: Metadata = { title: m.search.submit }

export default function SearchPage() {
  return <Suspense fallback={<p role="status" className="wrap py-8">{m.results.searching}</p>}><Results /></Suspense>
}

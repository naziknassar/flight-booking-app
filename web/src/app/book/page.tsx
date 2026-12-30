import type { Metadata } from 'next'
import { Checkout } from '@/components/Checkout'
import { ClientOnly } from '@/components/ClientOnly'
import { messages as m } from '@/lib/i18n'

export const metadata: Metadata = { title: m.book.title }

export default function BookPage() {
  return <ClientOnly><Checkout /></ClientOnly>
}

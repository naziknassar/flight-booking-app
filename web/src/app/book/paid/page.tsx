import type { Metadata } from 'next'
import { ClientOnly } from '@/components/ClientOnly'
import { PaymentReturn } from '@/components/PaymentReturn'
import { messages as m } from '@/lib/i18n'

export const metadata: Metadata = { title: m.book.payment }

export default function PaidPage() {
  return <ClientOnly><PaymentReturn /></ClientOnly>
}

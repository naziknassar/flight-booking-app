import type { Metadata } from 'next'
import { ClientOnly } from '@/components/ClientOnly'
import { PaymentReturn } from '@/components/PaymentReturn'
import { Processing } from '@/components/Processing'
import { messages as m } from '@/lib/i18n'

export const metadata: Metadata = { title: m.book.payment }

export default function PaidPage() {
  return <ClientOnly fallback={<Processing title={m.processing.confirmTitle} text={m.processing.confirmText} />}><PaymentReturn /></ClientOnly>
}

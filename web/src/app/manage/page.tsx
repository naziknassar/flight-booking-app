import type { Metadata } from 'next'
import { ClientOnly } from '@/components/ClientOnly'
import { ManageBooking } from '@/components/ManageBooking'
import { messages as m } from '@/lib/i18n'

export const metadata: Metadata = { title: m.nav.manage }

export default function ManagePage() {
  return <ClientOnly><ManageBooking /></ClientOnly>
}

import type { Metadata } from 'next'
import { SlotPage } from '@/components/slots/slot-loader'

export const metadata: Metadata = { title: 'Page not found — William Lee' }

export default function NotFound() {
  return <SlotPage />
}

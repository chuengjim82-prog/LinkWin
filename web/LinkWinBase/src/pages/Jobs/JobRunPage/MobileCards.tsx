import type { ComponentProps } from 'react'
import Mobile from '@/components/Jobs/Mobile'

export default function MobileCards(props: ComponentProps<typeof Mobile>) {
  return <Mobile {...props} />
}

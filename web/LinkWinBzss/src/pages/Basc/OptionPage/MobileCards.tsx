import type { ComponentProps } from 'react'
import OptionCard from '@shared/optionManagement/MobileCards'

export default function MobileCards(props: ComponentProps<typeof OptionCard>) {
  return <OptionCard {...props} />
}

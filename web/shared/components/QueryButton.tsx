import { SearchOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import type { Ref } from 'react'
import useLanguage from '../i18n/useLanguage'
import useMediaQuery from './useMediaQuery'

export function useQueryButtonProps() {
  const { ui } = useLanguage()
  const mobile = useMediaQuery('(max-width: 767px)')
  const label = ui('Button.Search')
  return {
    type: 'primary' as const,
    'data-action': 'query',
    'aria-label': label,
    title: label,
    icon: <SearchOutlined aria-hidden />,
    children: mobile ? null : label
  }
}

type Props = {
  queryRef?: Ref<HTMLButtonElement> | undefined
  disabled?: boolean | undefined
  label?: string
}

export default function QueryButton({ queryRef, disabled = false, label }: Props) {
  const props = useQueryButtonProps()
  return (
    <Button
      {...props}
      ref={queryRef}
      htmlType="submit"
      disabled={disabled}
      aria-label={label ?? props['aria-label']}
      title={label ?? props.title}
    />
  )
}

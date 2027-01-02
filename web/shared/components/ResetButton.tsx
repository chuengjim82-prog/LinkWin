import { ReloadOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import useLanguage from '../i18n/useLanguage'
import useMediaQuery from './useMediaQuery'

type Props = {
  onClick: () => void
  disabled?: boolean
}

export default function ResetButton({ onClick, disabled = false }: Props) {
  const { ui } = useLanguage()
  const mobile = useMediaQuery('(max-width: 767px)')
  const label = ui('Button.Reset')
  return (
    <Button
      htmlType="button"
      data-action="reset"
      aria-label={label}
      title={label}
      icon={<ReloadOutlined aria-hidden />}
      disabled={disabled}
      onClick={onClick}
    >
      {mobile ? null : label}
    </Button>
  )
}

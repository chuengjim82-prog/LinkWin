import useLanguage from '../i18n/useLanguage'
import type { ReactNode } from 'react'
import { Checkbox } from 'antd'
import styles from './ContinueAdding.module.css'

type Props = {
  checked: boolean
  onChange: (checked: boolean) => void
  disabled: boolean
  children?: ReactNode
}

export default function ContinueAdding({ checked, onChange, disabled, children }: Props) {
  const { ui } = useLanguage()
  const check = (
    <Checkbox
      styles={{ icon: { borderRadius: 0 } }}
      checked={checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
    >
      {ui('Form.ContinueAdding')}
    </Checkbox>
  )
  return children ? (
    <div className={styles.footer}>
      {check}
      <div>{children}</div>
    </div>
  ) : (
    check
  )
}

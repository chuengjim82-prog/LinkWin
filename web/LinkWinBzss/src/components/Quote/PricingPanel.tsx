import type { ReactNode } from 'react'
import { Button, Modal } from 'antd'
import EditorDrawer from '@shared/components/EditorDrawer'
import useLanguage from '@shared/i18n/useLanguage'

type Props = {
  drawer: boolean
  title: string
  saving: boolean
  disabled?: boolean
  close: () => void
  save: () => void
  children: ReactNode
}

export default function PricingPanel({
  drawer,
  title,
  saving,
  disabled,
  close,
  save,
  children
}: Props) {
  const { ui } = useLanguage()
  if (drawer)
    return (
      <EditorDrawer
        mobileDrawer
        width={760}
        title={title}
        saving={saving}
        onCancel={close}
        submit={
          <Button type="primary" loading={saving} disabled={disabled} onClick={save}>
            {ui('Button.Save')}
          </Button>
        }
      >
        {children}
      </EditorDrawer>
    )
  return (
    <Modal
      open
      title={title}
      width={420}
      onCancel={() => {
        if (!saving) close()
      }}
      closable={!saving}
      cancelButtonProps={{ disabled: saving }}
      okText={ui('Button.Save')}
      confirmLoading={saving}
      onOk={save}
      okButtonProps={{ disabled: !!disabled }}
    >
      {children}
    </Modal>
  )
}

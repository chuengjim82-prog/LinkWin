import { Alert, Button, Drawer } from 'antd'
import { ArrowLeftOutlined } from '@ant-design/icons'
import styles from './EditorDrawer.module.css'
import useEditorDrawer from './useEditorDrawer'

export type EditorDrawerProps = {
  title: string
  onCancel: () => void
  children: React.ReactNode
  width?: number | string
  /** 无提交操作时，桌面端也使用右侧抽屉。 */
  drawerWithoutSubmit?: boolean
  mobileDrawer?: boolean
  saving?: boolean
  error?: string | undefined
  /** 传入表单 id 显示标准保存按钮，自定义操作可改用 submit。两者都省略时显示只读页面。 */
  formId?: string
  submit?: React.ReactNode
  footerStart?: React.ReactNode
}

export default function EditorDrawer({
  title,
  onCancel,
  width = 520,
  drawerWithoutSubmit = false,
  mobileDrawer = false,
  saving = false,
  children,
  formId,
  submit,
  footerStart,
  error
}: EditorDrawerProps) {
  const desktop = useEditorDrawer()
  const back = () => {
    if (!saving) onCancel()
  }
  const primary =
    submit ??
    (formId && (
      <Button type="primary" htmlType="submit" form={formId} loading={saving}>
        保存
      </Button>
    ))
  const actions = primary && (
    <footer className={styles.actionsBar}>
      {error && <Alert type="error" title={error} />}
      {footerStart && <div className={styles.footerStart}>{footerStart}</div>}
      <Button disabled={saving} onClick={back}>
        取消
      </Button>
      {primary}
    </footer>
  )

  if ((desktop || mobileDrawer) && (primary || drawerWithoutSubmit))
    return (
      <Drawer
        open
        placement="right"
        size={desktop ? width : '100%'}
        title={<h1 className={styles.drawerTitle}>{title}</h1>}
        closable={{ placement: 'end', disabled: saving }}
        keyboard={!saving}
        mask={{ closable: false }}
        styles={{
          mask: { backgroundColor: 'rgba(15, 23, 42, 0.18)' },
          footer: { padding: 0, border: 0 }
        }}
        classNames={{ body: styles.drawerBody ?? '' }}
        onClose={back}
        footer={actions}
      >
        {children}
      </Drawer>
    )
  return (
    <section aria-label={title} className={styles.sheet}>
      <header>
        <Button
          type="text"
          disabled={saving}
          onClick={back}
          icon={<ArrowLeftOutlined aria-hidden />}
        >
          返回
        </Button>
        <h1>{title}</h1>
      </header>
      <div className={styles.sheetBody}>{children}</div>
      {actions}
    </section>
  )
}

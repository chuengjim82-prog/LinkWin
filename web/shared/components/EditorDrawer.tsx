import { Alert, Button } from 'antd'
import PageDrawer from './PageDrawer'
import BackButton from './BackButton'
import styles from './EditorDrawer.module.css'
import useLanguage from '../i18n/useLanguage'
import useEditorDrawer from './useEditorDrawer'

export type EditorDrawerProps = {
  title: string
  onCancel: () => void
  children: React.ReactNode
  width?: number | string
  /** 无提交操作时，桌面端也使用右侧抽屉。 */
  drawerWithoutSubmit?: boolean
  mobileDrawer?: boolean
  showBack?: boolean
  saving?: boolean
  error?: string | undefined
  /** 传入表单 id 显示标准保存按钮，自定义操作可改用 submit。两者都省略时显示只读页面。 */
  formId?: string
  submit?: React.ReactNode
  beforeCancel?: React.ReactNode
  footerStart?: React.ReactNode
}

export default function EditorDrawer({
  title,
  onCancel,
  width = 520,
  drawerWithoutSubmit = false,
  mobileDrawer = false,
  showBack = true,
  saving = false,
  children,
  formId,
  submit,
  beforeCancel,
  footerStart,
  error
}: EditorDrawerProps) {
  const { rtl, label } = useLanguage()
  const desktop = useEditorDrawer()
  const back = () => {
    if (!saving) onCancel()
  }
  const primary =
    submit ??
    (formId && (
      <Button
        aria-keyshortcuts="Control+S Meta+S"
        type="primary"
        htmlType="submit"
        form={formId}
        loading={saving}
      >
        {label('Save')}
      </Button>
    ))
  const actions = primary && (
    <footer className={styles.actionsBar}>
      {error && <Alert type="error" title={error} />}
      {footerStart && <div className={styles.footerStart}>{footerStart}</div>}
      {beforeCancel}
      <Button disabled={saving} onClick={back}>
        {label('Cancel')}
      </Button>
      {primary}
    </footer>
  )

  if ((desktop || mobileDrawer) && (primary || drawerWithoutSubmit))
    return (
      <PageDrawer
        open
        placement={rtl ? 'left' : 'right'}
        size={desktop ? width : '100%'}
        title={title}
        showBack={showBack}
        saving={saving}
        mask={{ closable: false }}
        styles={{
          footer: { padding: 0, border: 0 }
        }}
        classNames={{ body: styles.drawerBody ?? '' }}
        onClose={onCancel}
        footer={actions}
      >
        {children}
      </PageDrawer>
    )
  return (
    <section
      data-editor-sheet=""
      onKeyDown={(event) => {
        if (
          event.key === 'Escape' &&
          !event.nativeEvent.isComposing &&
          !event.defaultPrevented &&
          event.currentTarget.contains(event.target as Node) &&
          !event.currentTarget.querySelector('[role="combobox"][aria-expanded="true"]')
        ) {
          event.stopPropagation()
          back()
        }
      }}
      aria-label={title}
      className={styles.sheet}
    >
      <header>
        <BackButton disabled={saving} onClick={back}>
          {label('Back')}
        </BackButton>
        <h1>{title}</h1>
      </header>
      <div className={styles.sheetBody}>{children}</div>
      {actions}
    </section>
  )
}

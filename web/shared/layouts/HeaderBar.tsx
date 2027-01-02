import MessageCenter from '../components/MessageCenter'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import {
  Alert,
  Breadcrumb,
  Button,
  Dropdown,
  Form,
  Input,
  Modal,
  Tooltip,
  Typography,
  message
} from 'antd'
import {
  CopyOutlined,
  DownOutlined,
  KeyOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuOutlined,
  MenuUnfoldOutlined
} from '@ant-design/icons'
import { sso } from '@/sso'
import type { PasswordChange } from '../sso'
import TimeZoneSwitcher from '../components/TimeZoneSwitcher'
import LanguageSwitcher from '../components/LanguageSwitcher'
import ThemeSwitch from '../components/ThemeSwitch'
import SystemSwitch from '../components/SystemSwitch'
import useLanguage from '../i18n/useLanguage'
import AccountAvatar from './AccountAvatar'
import type useSidebar from './useSidebar'
import styles from './HeaderBar.module.css'

export interface AccountProps {
  name: string
  onChangePassword: (values: PasswordChange) => Promise<boolean>
  onLogout: () => void
}

type PasswordForm = PasswordChange & { confirmPassword: string }

function ChangePasswordDialog({
  open,
  onChangePassword,
  onClose,
  afterClose
}: Pick<AccountProps, 'onChangePassword'> & {
  open: boolean
  onClose: () => void
  afterClose: () => void
}) {
  const { ui, label, reference } = useLanguage()
  const [form] = Form.useForm<PasswordForm>()
  const formId = useId()
  const submitting = useRef(false)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const required = (name: string) => ({
    required: true,
    whitespace: true,
    message: ui('Form.Fill', { name })
  })

  async function handleSave({ oldPassword, newPassword }: PasswordForm) {
    if (submitting.current) return
    submitting.current = true
    setSaving(true)
    setFailed(false)
    try {
      if (await onChangePassword({ oldPassword, newPassword })) {
        message.success(ui('Message.PasswordChanged'))
        onClose()
      }
    } catch (error) {
      if (
        error instanceof Error &&
        ('messageKey' in error && error.messageKey
          ? error.messageKey === 'WrongPassword'
          : error.message === '原密码错误')
      ) {
        form.setFields([{ name: 'oldPassword', errors: [ui('Form.WrongPassword')] }])
        form.focusField('oldPassword')
      } else {
        setFailed(true)
      }
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }

  return (
    <Modal
      title={reference.text('Log.ChangePassword')}
      open={open}
      width={420}
      destroyOnHidden
      mask={{ closable: false }}
      keyboard={!saving}
      closable={!saving}
      onCancel={onClose}
      afterClose={() => {
        setFailed(false)
        afterClose()
      }}
      afterOpenChange={(visible) => visible && form.focusField('oldPassword')}
      okText={label('Save')}
      okButtonProps={{ htmlType: 'submit', form: formId }}
      confirmLoading={saving}
      cancelText={label('Cancel')}
      cancelButtonProps={{ disabled: saving }}
    >
      <Typography.Paragraph type="secondary">{ui('Message.PasswordNotice')}</Typography.Paragraph>
      <Form
        form={form}
        name={formId}
        layout="vertical"
        requiredMark={false}
        clearOnDestroy
        scrollToFirstError={{ focus: true }}
        onFinish={handleSave}
      >
        <Form.Item
          name="oldPassword"
          label={ui('Form.OldPassword')}
          rules={[required(ui('Form.OldPassword'))]}
        >
          <Input.Password autoComplete="current-password" maxLength={128} readOnly={saving} />
        </Form.Item>
        <Form.Item
          name="newPassword"
          label={ui('Form.NewPassword')}
          dependencies={['oldPassword']}
          validateFirst
          rules={[
            required(ui('Form.NewPassword')),
            { min: 6, max: 128, message: ui('Form.PasswordLength') },
            ({ getFieldValue }) => ({
              validator: (_, value: string) =>
                value === getFieldValue('oldPassword')
                  ? Promise.reject(new Error(ui('Form.PasswordUnchanged')))
                  : Promise.resolve()
            })
          ]}
        >
          <Input.Password autoComplete="new-password" maxLength={128} readOnly={saving} />
        </Form.Item>
        <Form.Item
          name="confirmPassword"
          label={ui('Form.ConfirmPassword')}
          dependencies={['newPassword']}
          validateFirst
          rules={[
            required(ui('Form.ConfirmPassword')),
            ({ getFieldValue }) => ({
              validator: (_, value: string) =>
                value === getFieldValue('newPassword')
                  ? Promise.resolve()
                  : Promise.reject(new Error(ui('Form.PasswordMismatch')))
            })
          ]}
        >
          <Input.Password autoComplete="new-password" maxLength={128} readOnly={saving} />
        </Form.Item>
        {failed && <Alert type="error" showIcon title={ui('Message.SaveRetry')} />}
      </Form>
    </Modal>
  )
}

function AccountMenu({ name, onLogout, onChangePassword }: AccountProps) {
  const { label, rtl, reference } = useLanguage()
  const [open, setOpen] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const frame = useRef<number | null>(null)
  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
    },
    []
  )

  return (
    <>
      <AccountAvatar name={name} />
      <Dropdown
        autoFocus
        trigger={['click']}
        open={open}
        onOpenChange={setOpen}
        placement={rtl ? 'bottomLeft' : 'bottomRight'}
        menu={{
          items: [
            {
              key: 'change-password',
              icon: <KeyOutlined />,
              label: reference.text('Log.ChangePassword'),
              onClick: () => {
                setOpen(false)
                setChangingPassword(true)
              }
            },
            {
              key: 'logout',
              icon: <LogoutOutlined className={styles.logoutIcon} />,
              label: label('Logout'),
              onClick: () => {
                setOpen(false)
                onLogout()
              }
            }
          ],
          onKeyDown: (event) => {
            if (event.key !== 'Escape') return
            setOpen(false)
            if (frame.current !== null) cancelAnimationFrame(frame.current)
            frame.current = requestAnimationFrame(() => {
              frame.current = null
              trigger.current?.focus({ preventScroll: true })
            })
          }
        }}
      >
        <button
          ref={trigger}
          type="button"
          className={styles.userMenu}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={label('Account')}
          title={name}
        >
          <bdi className={styles.userName}>{name}</bdi>
          <DownOutlined aria-hidden />
        </button>
      </Dropdown>
      <ChangePasswordDialog
        open={changingPassword}
        onChangePassword={onChangePassword}
        onClose={() => setChangingPassword(false)}
        afterClose={() => trigger.current?.focus({ preventScroll: true })}
      />
    </>
  )
}

type HeaderProps = AccountProps &
  ReturnType<typeof useSidebar>['headerProps'] & {
    brand: ReactNode
    trail: string[]
    menuTools?: ReactNode
    cellCopy: { enabled: boolean; toggle: () => void }
  }

export default function HeaderBar({
  mobile,
  navigationOpen,
  onOpenNavigation,
  collapsed,
  onToggleCollapsed,
  brand,
  trail,
  menuTools,
  cellCopy,
  name,
  onChangePassword,
  onLogout
}: HeaderProps) {
  const { label, rtl, ui } = useLanguage()
  const copyTitle = ui(cellCopy.enabled ? 'Button.DisableCellCopy' : 'Button.EnableCellCopy')
  const title = label(mobile ? 'Navigation' : collapsed ? 'Expand' : 'Collapse')
  const navButton = (
    <Button
      type="text"
      className={styles.navButton ?? ''}
      icon={
        mobile ? (
          <MenuOutlined />
        ) : collapsed !== rtl ? (
          <MenuUnfoldOutlined />
        ) : (
          <MenuFoldOutlined />
        )
      }
      onClick={mobile ? onOpenNavigation : onToggleCollapsed}
      aria-label={title}
      title={mobile ? title : undefined}
      aria-haspopup={mobile ? 'dialog' : undefined}
      aria-expanded={mobile ? navigationOpen : !collapsed}
    />
  )
  const showDivider = Boolean(!mobile && menuTools && trail.length > 0)
  return (
    <header className={styles.header}>
      <div className={styles.identity}>
        <div className={styles.navGroup}>
          {mobile ? (
            navButton
          ) : (
            <Tooltip title={title} placement="bottom">
              <span className={styles.toolItem}>{navButton}</span>
            </Tooltip>
          )}
          {!mobile && menuTools}
        </div>
        {showDivider && <span aria-hidden className={styles.divider} />}
        <div className={styles.location}>
          {mobile && brand}
          {trail.length > 0 && (
            <Breadcrumb
              className={styles.trail ?? ''}
              items={trail.map((title, i) => ({
                key: i,
                title: <span title={title}>{title}</span>
              }))}
            />
          )}
        </div>
      </div>
      <div className={styles.actions}>
        <MessageCenter />
        <TimeZoneSwitcher />
        {!mobile && (
          <Tooltip title={copyTitle} placement="bottom">
            <Button
              type="text"
              icon={<CopyOutlined aria-hidden />}
              className={styles.cellCopy ?? ''}
              aria-label={copyTitle}
              aria-pressed={cellCopy.enabled}
              onClick={cellCopy.toggle}
            />
          </Tooltip>
        )}
        <SystemSwitch sso={sso} iconOnly />
        <LanguageSwitcher iconOnly />
        <ThemeSwitch iconOnly />
        <AccountMenu name={name} onChangePassword={onChangePassword} onLogout={onLogout} />
      </div>
    </header>
  )
}

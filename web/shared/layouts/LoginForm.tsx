import { useId, useRef } from 'react'
import { Alert, Button, Checkbox, Form, Input, type InputRef, type FormInstance } from 'antd'
import { ArrowRightOutlined, LockOutlined, UserOutlined } from '@ant-design/icons'
import useMediaQuery from '../components/useMediaQuery'
import useLanguage from '../i18n/useLanguage'
import styles from './LoginForm.module.css'

export interface Credentials {
  userName: string
  password: string
}

export interface LoginFormProps {
  initial: Credentials | null
  loading: boolean
  remember: boolean
  clearing: boolean
  storageError?: boolean
  warning: 'Login.Invalid' | 'Login.Read' | 'Login.Clear' | null
  onRemember: (checked: boolean) => void
  onSubmit: (values: Credentials) => void
  autoFocus?: boolean
}

export default function LoginForm({
  form,
  initial,
  loading,
  remember,
  clearing,
  storageError,
  warning,
  onRemember,
  onSubmit,
  autoFocus = false
}: LoginFormProps & { form: FormInstance<Credentials> }) {
  const {
    reference: { text }
  } = useLanguage()
  const input = useRef<InputRef>(null)
  const hint = useId()

  const canAutoFocus = useMediaQuery('(min-width: 768px) and (pointer: fine)')

  return (
    <>
      {storageError && (
        <Alert
          className={styles.storageAlert ?? ''}
          type="error"
          showIcon
          title={text('Login.Storage')}
        />
      )}
      <Form<Credentials>
        form={form}
        name="login"
        className={styles.form ?? ''}
        layout="vertical"
        requiredMark={false}
        initialValues={initial ?? { userName: '', password: '' }}
        onFinish={onSubmit}
        scrollToFirstError={{ focus: true }}
      >
        <Form.Item
          label={<span className={styles.label}>{text('Login.User')}</span>}
          name="userName"
          rules={[{ required: true, message: text('Login.EnterUser') }]}
        >
          <Input
            size="large"
            className={styles.input ?? ''}
            prefix={<UserOutlined aria-hidden />}
            placeholder={text('Login.EnterUser')}
            autoComplete="username"
            enterKeyHint="next"
            autoFocus={autoFocus && canAutoFocus}
            autoCapitalize="none"
            spellCheck={false}
            onPressEnter={(event) => {
              if (event.nativeEvent.isComposing) return
              event.preventDefault()
              input.current?.focus()
            }}
          />
        </Form.Item>
        <Form.Item
          label={<span className={styles.label}>{text('Login.Password')}</span>}
          name="password"
          rules={[{ required: true, message: text('Login.EnterPassword') }]}
        >
          <Input.Password
            size="large"
            ref={input}
            className={styles.input ?? ''}
            prefix={<LockOutlined aria-hidden />}
            placeholder={text('Login.EnterPassword')}
            autoComplete="current-password"
            enterKeyHint="go"
          />
        </Form.Item>
        <div className={styles.rememberRow}>
          <Checkbox
            checked={remember}
            disabled={clearing}
            aria-describedby={hint}
            onChange={(event) => onRemember(event.target.checked)}
          >
            {text('Login.Remember')}
          </Checkbox>
          <span id={hint} className={styles.rememberHint}>
            {text('Login.Warning')}
          </span>
        </div>
        {warning && (
          <Alert
            className={styles.rememberAlert ?? ''}
            type="warning"
            showIcon
            title={text(warning)}
          />
        )}
        <Form.Item className={styles.submitItem ?? ''}>
          <Button
            size="large"
            className={styles.submitButton ?? ''}
            type="primary"
            htmlType="submit"
            loading={loading}
            disabled={loading}
            aria-busy={loading}
            block
          >
            <span>{loading ? text('Login.Busy') : text('Login.SignIn')}</span>
            {!loading && <ArrowRightOutlined className={styles.submitArrow ?? ''} aria-hidden />}
          </Button>
        </Form.Item>
      </Form>
    </>
  )
}

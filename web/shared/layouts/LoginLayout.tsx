import { useId, useRef } from 'react'
import { Alert, Button, Checkbox, ConfigProvider, Form, Input, type InputRef } from 'antd'
import { ArrowRightOutlined, LockOutlined, UserOutlined } from '@ant-design/icons'
import GuestLanguageSwitch from '../components/GuestLanguageSwitch'
import ThemeSwitch from '../components/ThemeSwitch'
import useLanguage from '../i18n/useLanguage'
import { useTheme } from '../store/theme'
import { loginAppearances, loginInputConfig } from './loginTheme'
import styles from './LoginLayout.module.css'

interface Credentials {
  userName: string
  password: string
}

interface LoginProps {
  appTitle: string
  caption?: string
  centeredImage?: boolean
  image: string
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

// 仅处理展示和表单交互。会话恢复、跨标签同步和密码记忆仍由各系统管理。
export default function LoginLayout({
  appTitle,
  caption,
  centeredImage,
  image,
  initial,
  loading,
  remember,
  clearing,
  storageError,
  warning,
  onRemember,
  onSubmit,
  autoFocus = false
}: LoginProps) {
  const {
    reference: { text }
  } = useLanguage()
  const input = useRef<InputRef>(null)
  const hint = useId()
  const title = useId()
  const { resolvedTheme } = useTheme()
  const appearance = loginAppearances[resolvedTheme]
  return (
    <ConfigProvider theme={appearance.theme} input={loginInputConfig}>
      <main className={styles.container} style={appearance.style}>
        <aside className={styles.visual} aria-label={appTitle}>
          <img
            className={styles.visualImage}
            src={image}
            data-centered={centeredImage}
            alt=""
            fetchPriority="high"
          />
          <div className={styles.visualShade} />
          <div className={styles.visualCopy}>
            <span className={styles.visualLine} aria-hidden="true" />
            <p className={styles.visualTitle}>
              {text('Login.Slogan1')}
              <br />
              {text('Login.Slogan2')}
            </p>
            <div className={styles.visualCaption}>
              <span>{caption ?? appTitle}</span>
              <span className={styles.visualSpark} aria-hidden="true">
                ✳
              </span>
            </div>
          </div>
        </aside>
        <div className={styles.panel}>
          <header className={styles.header}>
            <GuestLanguageSwitch />
            <ThemeSwitch />
          </header>
          <section className={styles.formWrap} aria-labelledby={title}>
            <div className={styles.formHeading}>
              <h1 id={title} className={styles.formTitle}>
                {text('Login.SignIn')}
              </h1>
              <p className={styles.formDescription}>{appTitle}</p>
            </div>
            {storageError && (
              <Alert
                className={styles.storageAlert ?? ''}
                type="error"
                showIcon
                title={text('Login.Storage')}
              />
            )}
            <Form<Credentials>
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
                  autoFocus={autoFocus}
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
                  {!loading && (
                    <ArrowRightOutlined className={styles.submitArrow ?? ''} aria-hidden />
                  )}
                </Button>
              </Form.Item>
            </Form>
          </section>
        </div>
      </main>
    </ConfigProvider>
  )
}

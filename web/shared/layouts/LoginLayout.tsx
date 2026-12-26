import { useId, useRef } from 'react'
import {
  Alert,
  Button,
  Checkbox,
  ConfigProvider,
  Form,
  Input,
  type InputRef,
  type ThemeConfig
} from 'antd'
import { ArrowRightOutlined, LockOutlined, UserOutlined } from '@ant-design/icons'
import GuestLanguageSwitch from '../components/GuestLanguageSwitch'
import ThemeSwitch from '../components/ThemeSwitch'
import useLanguage from '../i18n/useLanguage'
import styles from './LoginLayout.module.css'

interface Credentials {
  userName: string
  password: string
}

interface LoginProps {
  appTitle: string
  emblem: string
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

const loginTheme: ThemeConfig = {
  token: { controlHeightLG: 46, borderRadiusLG: 8 },
  components: {
    Input: { inputFontSizeLG: 15, paddingInlineLG: 14 },
    Button: { controlHeightLG: 46, contentFontSizeLG: 15, fontWeight: 550 },
    Form: { itemMarginBottom: 22, labelFontSize: 14, verticalLabelPadding: '0 0 8px' }
  }
}

// 仅处理展示和表单交互。会话恢复、跨标签同步和密码记忆仍由各系统管理。
export default function LoginLayout({
  appTitle,
  emblem,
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
  return (
    <ConfigProvider theme={loginTheme}>
      <main className={styles.page}>
        <div className={styles.panel}>
          <header className={styles.header}>
            <div className={styles.brand} dir="ltr">
              <img src={emblem} alt="" />
              <span>LinkWin</span>
            </div>
            <div className={styles.preferences}>
              <GuestLanguageSwitch />
              <ThemeSwitch compactOnNarrow />
            </div>
          </header>
          <section className={styles.login} aria-labelledby={title}>
            <p className={styles.context}>{appTitle}</p>
            <h1 id={title}>{text('Login.SignIn')}</h1>
            {storageError && <Alert type="error" showIcon title={text('Login.Storage')} />}
            <Form<Credentials>
              name="login"
              layout="vertical"
              requiredMark={false}
              initialValues={initial ?? { userName: '', password: '' }}
              onFinish={onSubmit}
              scrollToFirstError={{ focus: true }}
            >
              <Form.Item
                label={text('Login.User')}
                name="userName"
                rules={[{ required: true, message: text('Login.EnterUser') }]}
              >
                <Input
                  size="large"
                  prefix={<UserOutlined aria-hidden />}
                  placeholder={text('Login.EnterUser')}
                  autoComplete="username"
                  autoCapitalize="none"
                  autoFocus={autoFocus}
                  spellCheck={false}
                  onPressEnter={(event) => {
                    if (event.nativeEvent.isComposing) return
                    event.preventDefault()
                    input.current?.focus()
                  }}
                />
              </Form.Item>
              <Form.Item
                label={text('Login.Password')}
                name="password"
                rules={[{ required: true, message: text('Login.EnterPassword') }]}
              >
                <Input.Password
                  size="large"
                  ref={input}
                  prefix={<LockOutlined aria-hidden />}
                  placeholder={text('Login.EnterPassword')}
                  autoComplete="current-password"
                />
              </Form.Item>
              <div className={styles.remember}>
                <Checkbox
                  checked={remember}
                  disabled={clearing}
                  aria-describedby={hint}
                  onChange={(event) => onRemember(event.target.checked)}
                >
                  {text('Login.Remember')}
                </Checkbox>
                <span id={hint}>{text('Login.Warning')}</span>
              </div>
              {warning && <Alert type="warning" showIcon title={text(warning)} />}
              <Button
                size="large"
                className={styles.submit ?? ''}
                type="primary"
                htmlType="submit"
                loading={loading}
                disabled={loading}
                aria-busy={loading}
                block
              >
                {loading ? text('Login.Busy') : text('Login.SignIn')}
                {!loading && <ArrowRightOutlined aria-hidden />}
              </Button>
            </Form>
          </section>
        </div>
        <aside className={styles.visual} aria-hidden="true">
          <img src={image} alt="" fetchPriority="high" />
          <div className={styles.caption}>
            <span>{text('Login.Slogan1')}</span> <span>{text('Login.Slogan2')}</span>
          </div>
        </aside>
      </main>
    </ConfigProvider>
  )
}

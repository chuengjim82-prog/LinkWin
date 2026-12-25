import GuestLanguageSwitch from '@shared/components/GuestLanguageSwitch'
import useLanguage from '@shared/i18n/useLanguage'
import { useEffect, useRef, useState } from 'react'
import { Alert, Button, Checkbox, ConfigProvider, Form, Input, message } from 'antd'
import { ArrowRightOutlined, LockOutlined, UserOutlined } from '@ant-design/icons'
import type { InputRef } from 'antd'
import { login } from '@/api/auth'
import type { LoginRequest } from '@/types/auth'
import { useApp } from '@/store/AppContext'
import { sessionLanguage } from '@shared/sso'
import { sso } from '@/sso'
import ThemeSwitch from '@/components/ThemeSwitch'
import { usePageTitle } from '@/branding'
// Unsplash: https://unsplash.com/photos/BQSsGu0he24
import port from '@/assets/login-port.jpg'
import styles from './Login.module.css'
import type { LoginDestination } from '@/auth/recovery'
import { prepareLoginDestination } from './redirect'
import LoginRedirect from './LoginRedirect'
import { isCurrentRequestSession, SessionStorageError, type RequestSession } from '@/auth/session'
import { useTheme } from '@/store/theme'
import { loginAppearances, loginInputConfig } from './theme'
import {
  clearRememberedCredentials,
  readRememberedCredentials,
  saveRememberedCredentials,
  subscribeRememberedCredentials
} from './rememberedCredentials'

export default function Login() {
  const {
    reference: { text }
  } = useLanguage()
  const { user, login: saveLogin, session, isCurrentSession } = useApp()
  const { resolvedTheme } = useTheme()
  const appearance = loginAppearances[resolvedTheme]
  const [loading, setLoading] = useState(false)
  const [remembered] = useState(readRememberedCredentials)
  const [rememberPassword, setRememberPassword] = useState(!!remembered.credentials)
  const [rememberError, setRememberError] = useState<typeof remembered.error | 'Login.Clear'>(
    remembered.error
  )
  const rememberSelectionRef = useRef({ checked: rememberPassword, raw: remembered.raw })
  const [clearingRemembered, setClearingRemembered] = useState(false)
  const [destination, setDestination] = useState<{
    session: RequestSession
    value: LoginDestination
  } | null>(null)
  const passwordInputRef = useRef<InputRef>(null)
  const submittingRef = useRef(false)

  useEffect(
    () =>
      subscribeRememberedCredentials((value) => {
        if (value.raw === rememberSelectionRef.current.raw && !value.error) return
        const checked = !!value.credentials
        rememberSelectionRef.current = { checked, raw: value.raw }
        setRememberPassword(checked)
        setRememberError(value.error)
      }),
    []
  )

  usePageTitle(text('Login.Title'))

  useEffect(() => {
    if (user || loading) return
    return sso.watchLogin(
      () => !submittingRef.current && isCurrentSession(),
      async ({ userName, nickName, token, ...rest }) => {
        submittingRef.current = true
        try {
          await saveLogin({ userName, nickName, ...sessionLanguage(rest) }, token)
        } finally {
          submittingRef.current = false
        }
      }
    )
  }, [user, loading, isCurrentSession, saveLogin])

  if (user) {
    return (
      <LoginRedirect
        key={session.revision}
        userName={user.userName}
        destination={destination?.session === session ? destination.value : null}
      />
    )
  }

  const onFinish = async (values: LoginRequest) => {
    if (submittingRef.current || !isCurrentSession()) return
    submittingRef.current = true
    setLoading(true)
    try {
      const result = await login(values.userName, values.password)
      if (!isCurrentSession()) return
      // 先固定目标，再更新会话；已登录分支负责唯一一次消费和跳转。
      const next = await prepareLoginDestination(result.userName, isCurrentSession)
      if (!isCurrentSession()) return
      const savedSession = await saveLogin(
        { userName: result.userName, nickName: result.nickName, ...sessionLanguage(result) },
        result.token
      )
      if (!isCurrentRequestSession(savedSession)) return
      setDestination({ session: savedSession, value: next })
      message.success(text('Login.Success'))
      const selection = rememberSelectionRef.current
      if (selection.checked) {
        try {
          await saveRememberedCredentials(
            values,
            selection.raw,
            () =>
              rememberSelectionRef.current === selection && isCurrentRequestSession(savedSession)
          )
        } catch {
          // 登录已经完成，密码记忆失败只提示，不撤销会话或阻断跳转。
          if (isCurrentRequestSession(savedSession)) message.warning(text('Login.Save'))
        }
      }
    } catch (error: unknown) {
      if (error instanceof SessionStorageError) message.error(text('Login.Storage'))
      // 登录及目标解析分别负责错误提示；失败时保留恢复记录。
    } finally {
      submittingRef.current = false
      setLoading(false)
    }
  }

  const onRememberChange = async (checked: boolean) => {
    if (clearingRemembered) return
    const current = checked ? readRememberedCredentials() : null
    rememberSelectionRef.current = {
      checked,
      raw: current ? current.raw : rememberSelectionRef.current.raw
    }
    setRememberPassword(checked)
    setRememberError(current?.error ?? null)
    if (checked) return

    setClearingRemembered(true)
    try {
      // 取消时立即发起清除，不等下次登录；清除期间阻止重复操作，保留表单输入。
      await clearRememberedCredentials()
      const latest = readRememberedCredentials()
      rememberSelectionRef.current = { checked: !!latest.credentials, raw: latest.raw }
      setRememberPassword(!!latest.credentials)
      setRememberError(latest.error)
    } catch {
      setRememberError('Login.Clear')
    } finally {
      setClearingRemembered(false)
    }
  }

  return (
    <ConfigProvider theme={appearance.theme} input={loginInputConfig}>
      <main className={styles.container} style={appearance.style}>
        <aside className={styles.visual} aria-label={text('Home.App')}>
          <img className={styles.visualImage} src={port} alt="" fetchPriority="high" />
          <div className={styles.visualShade} />
          <div className={styles.visualCopy}>
            <span className={styles.visualLine} aria-hidden="true" />
            <p className={styles.visualTitle}>
              {text('Login.Slogan1')}
              <br />
              {text('Login.Slogan2')}
            </p>
            <div className={styles.visualCaption}>
              <span>{text('Login.Caption')}</span>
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
          <section className={styles.formWrap} aria-labelledby="login-form-title">
            <div className={styles.formHeading}>
              <h1 id="login-form-title" className={styles.formTitle}>
                {text('Login.SignIn')}
              </h1>
              <p className={styles.formDescription}>{text('Home.App')}</p>
            </div>
            {session.storageError && (
              <Alert
                className={styles.storageAlert ?? ''}
                type="error"
                showIcon
                title={text('Login.Storage')}
              />
            )}
            <Form<LoginRequest>
              name="login"
              className={styles.form ?? ''}
              layout="vertical"
              requiredMark={false}
              initialValues={remembered.credentials ?? { userName: '', password: '' }}
              onFinish={(values) => {
                // onFinish 内部处理请求失败并释放提交锁，Form 的回调不接收 Promise。
                void onFinish(values)
              }}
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
                  autoCapitalize="none"
                  spellCheck={false}
                  onPressEnter={(event) => {
                    event.preventDefault()
                    passwordInputRef.current?.focus()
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
                  ref={passwordInputRef}
                  className={styles.input ?? ''}
                  prefix={<LockOutlined aria-hidden />}
                  placeholder={text('Login.EnterPassword')}
                  autoComplete="current-password"
                />
              </Form.Item>
              <div className={styles.rememberRow}>
                <Checkbox
                  checked={rememberPassword}
                  disabled={clearingRemembered}
                  aria-describedby="remember-password-hint"
                  onChange={(event) => {
                    void onRememberChange(event.target.checked)
                  }}
                >
                  {text('Login.Remember')}
                </Checkbox>
                <span id="remember-password-hint" className={styles.rememberHint}>
                  {text('Login.Warning')}
                </span>
              </div>
              {rememberError && (
                <Alert
                  className={styles.rememberAlert ?? ''}
                  type="warning"
                  showIcon
                  title={text(rememberError)}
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

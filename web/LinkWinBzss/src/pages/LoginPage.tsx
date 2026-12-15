import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Alert, Button, Checkbox, ConfigProvider, Form, Input, message } from 'antd'
import { ArrowRightOutlined, LockOutlined, UserOutlined } from '@ant-design/icons'
// Unsplash: https://unsplash.com/photos/0A7YwYhZhWw
import cargoShip from '@/assets/login-cargo-ship.jpg'
import ThemeSwitch from '@/components/ThemeSwitch'
import { useTheme } from '@/store/theme'
import { sso } from '@/sso'
import { readSession } from '@/session'
import { loginAppearances, loginInputConfig } from './loginTheme'
import styles from './LoginPage.module.css'
import {
  clearRememberedCredentials,
  readRememberedCredentials,
  saveRememberedCredentials,
  subscribeRememberedCredentials,
  type LoginCredentials
} from './rememberedCredentials'

export function LoginPage() {
  const navigate = useNavigate()
  const { resolvedTheme } = useTheme()
  const appearance = loginAppearances[resolvedTheme]
  const [loading, setLoading] = useState(false)
  const [remembered] = useState(readRememberedCredentials)
  const [rememberPassword, setRememberPassword] = useState(!!remembered.credentials)
  const [rememberError, setRememberError] = useState(remembered.error)
  const rememberSelectionRef = useRef({ checked: rememberPassword, raw: remembered.raw })
  const [clearingRemembered, setClearingRemembered] = useState(false)
  const submittingRef = useRef(false)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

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

  useEffect(() => {
    if (loading || readSession()) return
    return sso.watchLogin(
      () => mountedRef.current && !submittingRef.current,
      () => navigate('/home', { replace: true })
    )
  }, [loading, navigate])

  if (readSession()) return <Navigate to="/home" replace />

  const onFinish = async (values: LoginCredentials) => {
    if (submittingRef.current) return
    submittingRef.current = true
    setLoading(true)
    try {
      await sso.login(values)
      if (!mountedRef.current) return
      const selection = rememberSelectionRef.current
      if (selection.checked) {
        try {
          saveRememberedCredentials(
            values,
            selection.raw,
            () => rememberSelectionRef.current === selection && mountedRef.current
          )
        } catch {
          // 登录已经完成，密码记忆失败只提示，不撤销会话或阻断跳转。
          if (mountedRef.current) message.warning('记住密码失败，请检查浏览器存储设置')
        }
      }
      message.success('登录成功')
      navigate('/home', { replace: true })
    } catch (error) {
      if (mountedRef.current) message.error(error instanceof Error ? error.message : '登录失败')
    } finally {
      submittingRef.current = false
      if (mountedRef.current) setLoading(false)
    }
  }

  const onRememberChange = (checked: boolean) => {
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
      // 取消时立即清除，不等下次登录；清除期间阻止重复操作，保留表单输入。
      clearRememberedCredentials()
      const latest = readRememberedCredentials()
      rememberSelectionRef.current = { checked: !!latest.credentials, raw: latest.raw }
      setRememberPassword(!!latest.credentials)
      setRememberError(latest.error)
    } catch {
      setRememberError('清除记住的密码失败，请检查浏览器存储设置后重试')
    } finally {
      setClearingRemembered(false)
    }
  }

  return (
    <ConfigProvider theme={appearance.theme} input={loginInputConfig}>
      <main className={styles.container} style={appearance.style}>
        <aside className={styles.visual} aria-label="业务系统">
          <img className={styles.visualImage} src={cargoShip} alt="" fetchPriority="high" />
          <div className={styles.visualShade} />
          <div className={styles.visualCopy}>
            <span className={styles.visualLine} aria-hidden="true" />
            <p className={styles.visualTitle}>
              让工作，
              <br />
              从容有序。
            </p>
            <div className={styles.visualCaption}>
              <span>业务系统</span>
              <span className={styles.visualSpark} aria-hidden="true">
                ✳
              </span>
            </div>
          </div>
        </aside>
        <div className={styles.panel}>
          <header className={styles.header}>
            <ThemeSwitch />
          </header>
          <section className={styles.formWrap} aria-labelledby="login-form-title">
            <div className={styles.formHeading}>
              <h1 id="login-form-title" className={styles.formTitle}>
                登录
              </h1>
              <p className={styles.formDescription}>业务系统</p>
            </div>
            <Form<LoginCredentials>
              className={styles.form}
              layout="vertical"
              requiredMark={false}
              initialValues={remembered.credentials ?? { userName: '', password: '' }}
              onFinish={(values) => {
                void onFinish(values)
              }}
            >
              <Form.Item
                label={<span className={styles.label}>用户名</span>}
                name="userName"
                rules={[{ required: true, message: '请输入用户名' }]}
              >
                <Input
                  size="large"
                  className={styles.input}
                  prefix={<UserOutlined aria-hidden />}
                  placeholder="请输入用户名"
                  autoComplete="username"
                  autoFocus
                />
              </Form.Item>
              <Form.Item
                label={<span className={styles.label}>密码</span>}
                name="password"
                rules={[{ required: true, message: '请输入密码' }]}
              >
                <Input.Password
                  size="large"
                  className={styles.input}
                  prefix={<LockOutlined aria-hidden />}
                  placeholder="请输入密码"
                  autoComplete="current-password"
                />
              </Form.Item>
              <div className={styles.rememberRow}>
                <Checkbox
                  checked={rememberPassword}
                  disabled={clearingRemembered}
                  aria-describedby="remember-password-hint"
                  onChange={(event) => {
                    onRememberChange(event.target.checked)
                  }}
                >
                  记住密码
                </Checkbox>
                <span id="remember-password-hint" className={styles.rememberHint}>
                  请勿在公共设备上使用
                </span>
              </div>
              {rememberError && (
                <Alert
                  className={styles.rememberAlert}
                  type="warning"
                  showIcon
                  title={rememberError}
                />
              )}
              <Form.Item className={styles.submitItem}>
                <Button
                  size="large"
                  className={styles.submitButton}
                  type="primary"
                  htmlType="submit"
                  loading={loading}
                  disabled={loading}
                  aria-busy={loading}
                  block
                >
                  <span>{loading ? '登录中' : '登录'}</span>
                  {!loading && <ArrowRightOutlined className={styles.submitArrow} aria-hidden />}
                </Button>
              </Form.Item>
            </Form>
          </section>
        </div>
      </main>
    </ConfigProvider>
  )
}

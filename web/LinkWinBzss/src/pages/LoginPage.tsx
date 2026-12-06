import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Button, ConfigProvider, Form, Input, message } from 'antd'
import { ArrowRightOutlined, LockOutlined, UserOutlined } from '@ant-design/icons'
import yard from '@/assets/port-container-trucks.jpg'
import ThemeSwitch from '@/components/ThemeSwitch'
import { useTheme } from '@/store/theme'
import { api } from '@/api'
import { readSession, writeSession } from '@/session'
import { loginAppearances, loginInputConfig } from './loginTheme'
import styles from './LoginPage.module.css'

type LoginResult = {
  token: string
  userName: string
  nickName: string
}

export function LoginPage() {
  const navigate = useNavigate()
  const { resolvedTheme } = useTheme()
  const appearance = loginAppearances[resolvedTheme]
  const [loading, setLoading] = useState(false)
  if (readSession()) return <Navigate to="/countries" replace />

  return (
    <ConfigProvider theme={appearance.theme} input={loginInputConfig}>
      <main className={styles.container} style={appearance.style}>
        <aside className={styles.visual} aria-label="业务系统">
          <img className={styles.visualImage} src={yard} alt="" fetchPriority="high" />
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
                欢迎回来
              </h1>
              <p className={styles.formDescription}>登录你的账号，继续今天的工作。</p>
            </div>
            <Form
              className={styles.form}
              layout="vertical"
              requiredMark={false}
              onFinish={async (values: { userName: string; password: string }) => {
                setLoading(true)
                try {
                  const data = await api<LoginResult>('/auth/api/auth/login', {
                    method: 'POST',
                    body: JSON.stringify(values)
                  })
                  writeSession(data)
                  message.success('登录成功')
                  navigate('/countries', { replace: true })
                } catch (error) {
                  message.error(error instanceof Error ? error.message : '登录失败')
                } finally {
                  setLoading(false)
                }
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
              <Form.Item className={styles.submitItem}>
                <Button
                  size="large"
                  className={styles.submitButton}
                  type="primary"
                  htmlType="submit"
                  loading={loading}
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

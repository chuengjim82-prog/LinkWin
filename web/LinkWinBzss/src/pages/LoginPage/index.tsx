import LoginLayout from '@shared/layouts/LoginLayout'
import useLanguage from '@shared/i18n/useLanguage'
import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { message } from 'antd'
import mark from '@/assets/lw-mark.svg'
// Unsplash: https://unsplash.com/photos/0A7YwYhZhWw
import cargoShip from '@/assets/login-cargo-ship.jpg'
import { SupersededLoginError } from '@shared/sso'
import { sso } from '@/sso'
import { readSession } from '@/session'
import {
  clearRememberedCredentials,
  readRememberedCredentials,
  saveRememberedCredentials,
  subscribeRememberedCredentials,
  type LoginCredentials
} from './rememberedCredentials'

export default function LoginPage() {
  const {
    reference: { text }
  } = useLanguage()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [remembered] = useState(readRememberedCredentials)
  const [rememberPassword, setRememberPassword] = useState(!!remembered.credentials)
  const [rememberError, setRememberError] = useState<typeof remembered.error | 'Login.Clear'>(
    remembered.error
  )
  const rememberSelectionRef = useRef({ checked: rememberPassword, raw: remembered.raw })
  const remoteRememberRevision = useRef(0)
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
        remoteRememberRevision.current++
        const checked = !!value.credentials
        rememberSelectionRef.current = { checked, raw: value.raw }
        setRememberPassword(checked)
        setRememberError(value.error)
      }),
    []
  )

  useEffect(() => {
    if (readSession()) return
    return sso.watchLogin(
      () => mountedRef.current,
      () => navigate('/home', { replace: true })
    )
  }, [navigate])

  if (readSession()) return <Navigate to="/home" replace />

  const onFinish = async (values: LoginCredentials) => {
    if (submittingRef.current) return
    submittingRef.current = true
    // 允许本页在等待中调整勾选，其他标签页的记忆变更不能授权本次回写。
    const rememberRevision = remoteRememberRevision.current
    setLoading(true)
    try {
      await sso.login(values)
      if (!mountedRef.current) return
      const selection = rememberSelectionRef.current
      if (selection.checked && rememberRevision === remoteRememberRevision.current) {
        try {
          saveRememberedCredentials(
            values,
            selection.raw,
            () => rememberSelectionRef.current === selection && mountedRef.current
          )
        } catch {
          // 登录已经完成，密码记忆失败只提示，不撤销会话或阻断跳转。
          if (mountedRef.current) message.warning(text('Login.Save'))
        }
      }
      message.success(text('Login.Success'))
      void navigate('/home', { replace: true })
    } catch (error) {
      if (error instanceof SupersededLoginError) return
      if (mountedRef.current)
        message.error(error instanceof Error ? error.message : text('Login.Failed'))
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
      setRememberError('Login.Clear')
    } finally {
      setClearingRemembered(false)
    }
  }

  return (
    <LoginLayout
      appTitle={text('Log.Bzss')}
      caption={text('Login.BzssCaption')}
      logo={mark}
      image={cargoShip}
      centeredImage
      initial={remembered.credentials}
      loading={loading}
      remember={rememberPassword}
      clearing={clearingRemembered}
      warning={rememberError}
      autoFocus
      onRemember={(checked) => void onRememberChange(checked)}
      onSubmit={(values) => void onFinish(values)}
    />
  )
}

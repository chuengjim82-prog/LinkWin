import LoginLayout from '@shared/layouts/LoginLayout'
import useLanguage from '@shared/i18n/useLanguage'
import { useEffect, useRef, useState } from 'react'
import { message } from 'antd'
import { login } from '@/api/auth'
import type { LoginRequest } from '@/types/auth'
import { useApp } from '@/store/AppContext'
import { sessionLanguage } from '@shared/sso'
import { sso } from '@/sso'
import { appEmblem, usePageTitle } from '@/branding'
// Unsplash: https://unsplash.com/photos/BQSsGu0he24
import port from '@/assets/login-port.jpg'
import type { LoginDestination } from '@/auth/recovery'
import { prepareLoginDestination } from './redirect'
import LoginRedirect from './LoginRedirect'
import { isCurrentRequestSession, SessionStorageError, type RequestSession } from '@/auth/session'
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
  const [loading, setLoading] = useState(false)
  const [remembered] = useState(readRememberedCredentials)
  const [rememberPassword, setRememberPassword] = useState(!!remembered.credentials)
  const [rememberError, setRememberError] = useState<typeof remembered.error | 'Login.Clear'>(
    remembered.error
  )
  const rememberSelectionRef = useRef({ checked: rememberPassword, raw: remembered.raw })
  const remoteRememberRevision = useRef(0)
  const [clearingRemembered, setClearingRemembered] = useState(false)
  const [destination, setDestination] = useState<{
    session: RequestSession
    value: LoginDestination
  } | null>(null)
  const submittingRef = useRef(false)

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

  usePageTitle(text('Login.Title'))

  useEffect(() => {
    if (user) return
    return sso.watchLogin(isCurrentSession, async ({ userName, nickName, token, ...rest }) => {
      submittingRef.current = true
      try {
        await saveLogin({ userName, nickName, ...sessionLanguage(rest) }, token)
      } finally {
        submittingRef.current = false
      }
    })
  }, [user, isCurrentSession, saveLogin])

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
    // 允许本页在等待中调整勾选，其他标签页的记忆变更不能授权本次回写。
    const rememberRevision = remoteRememberRevision.current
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
      if (selection.checked && rememberRevision === remoteRememberRevision.current) {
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
    <LoginLayout
      appTitle={text('Home.App')}
      logo={appEmblem}
      image={port}
      caption={text('Login.Caption')}
      initial={remembered.credentials}
      loading={loading}
      remember={rememberPassword}
      clearing={clearingRemembered}
      warning={rememberError}
      storageError={!!session.storageError}
      onRemember={(checked) => void onRememberChange(checked)}
      onSubmit={(values) => void onFinish(values)}
    />
  )
}

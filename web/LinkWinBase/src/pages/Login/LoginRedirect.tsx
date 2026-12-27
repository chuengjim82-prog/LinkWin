import useLanguage from '@shared/i18n/useLanguage'
import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Spin, message } from 'antd'
import { loginRecovery, type LoginDestination } from '@/auth/recovery'
import { notifyRecoveryStorage } from '@/auth/loginRedirect'
import { prepareLoginDestination } from './redirect'
import { useApp } from '@/store/AppContext'

export default function LoginRedirect({
  userName,
  destination
}: {
  userName: string
  destination: LoginDestination | null
}) {
  const {
    reference: { text }
  } = useLanguage()
  const navigate = useNavigate()
  const { isCurrentSession } = useApp()
  const consumed = useRef(false)
  useEffect(() => {
    if (consumed.current || !isCurrentSession()) return
    const result = destination ?? prepareLoginDestination(userName)
    consumed.current = true
    notifyRecoveryStorage(loginRecovery.clear())
    if (result.unavailable) {
      message.warning({ key: 'login-recovery-unavailable', content: text('Login.Unavailable') })
    }
    void navigate(result.target, { replace: true })
  }, [destination, userName, navigate, isCurrentSession, text])
  return (
    <div role="status" style={{ padding: 48, textAlign: 'center' }}>
      <Spin /> {text('Login.Returning')}
    </div>
  )
}

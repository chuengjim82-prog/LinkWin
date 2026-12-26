import { Component, type ReactNode } from 'react'
import { Skeleton } from 'antd'
import useLanguage from '../i18n/useLanguage'
import styles from './PageErrorBoundary.module.css'

export function PageLoading() {
  const { ui } = useLanguage()
  return (
    <div className={styles.loading} role="status" aria-label={ui('Message.Loading')}>
      <Skeleton active paragraph={{ rows: 5 }} />
    </div>
  )
}

export function PageFailure() {
  const { ui } = useLanguage()
  return (
    <section role="alert" className={styles.error}>
      <h1>{ui('Message.PageFailed')}</h1>
      <p>{ui('Message.PageRecovery')}</p>
      <button type="button" onClick={() => window.location.reload()}>
        {ui('Button.Reload')}
      </button>
    </section>
  )
}

/** Suspense 只处理等待；模块加载失败需要可操作的错误界面。 */
export default class PageErrorBoundary extends Component<
  { children: ReactNode; resetKey: string },
  { failed: boolean; resetKey: string }
> {
  state = { failed: false, resetKey: this.props.resetKey }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  static getDerivedStateFromProps(props: { resetKey: string }, state: { resetKey: string }) {
    return props.resetKey !== state.resetKey ? { failed: false, resetKey: props.resetKey } : null
  }

  render() {
    if (this.state.failed) return <PageFailure />
    return this.props.children
  }
}

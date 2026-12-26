import { useEffect, useId } from 'react'
import type { LoginViewProps } from './LoginLayout'
import styles from './MobileLogin.module.css'

export default function MobileLogin({ appTitle, logo, style, tools, children }: LoginViewProps) {
  const title = useId()
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    function reveal() {
      const field = document.activeElement
      if (
        !(field instanceof HTMLInputElement) ||
        field.form?.name !== 'login' ||
        !viewport ||
        viewport.scale !== 1
      )
        return
      const rect = field.getBoundingClientRect()
      const top = viewport.offsetTop
      if (rect.bottom > top + viewport.height - 16 || rect.top < top + 16)
        field.scrollIntoView({ block: 'center', behavior: 'instant' })
    }
    viewport.addEventListener('resize', reveal)
    return () => viewport.removeEventListener('resize', reveal)
  }, [])
  return (
    <main className={styles.container} style={style}>
      <header className={styles.header}>{tools}</header>
      <section className={styles.panel} aria-labelledby={title}>
        <h1 id={title} className={styles.brand}>
          <img src={logo} alt="" />
          <span>{appTitle}</span>
        </h1>
        {children}
      </section>
    </main>
  )
}

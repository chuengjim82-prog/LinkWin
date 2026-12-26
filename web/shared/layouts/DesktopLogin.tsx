import { useId } from 'react'
import useLanguage from '../i18n/useLanguage'
import type { LoginViewProps } from './LoginLayout'
import styles from './LoginLayout.module.css'

export default function DesktopLogin({
  appTitle,
  logo,
  image,
  caption,
  centeredImage,
  style,
  tools,
  children
}: LoginViewProps) {
  const {
    reference: { text }
  } = useLanguage()
  const title = useId()
  return (
    <main className={styles.container} style={style}>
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
        <header className={styles.header}>{tools}</header>
        <section className={styles.formWrap} aria-labelledby={title}>
          <h1 id={title} className={styles.formHeading}>
            <img src={logo} alt="" />
            <span>{appTitle}</span>
          </h1>

          {children}
        </section>
      </div>
    </main>
  )
}

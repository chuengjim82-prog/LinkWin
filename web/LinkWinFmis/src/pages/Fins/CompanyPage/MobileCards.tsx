import type { ReactNode } from 'react'
import styles from './index.module.css'
export function mobile(key: string, title: string, value: ReactNode) {
  return (
    <div className={styles.line} key={key}>
      <span>{title}</span>
      {key === 'companyId' ? <strong>{value}</strong> : value}
    </div>
  )
}

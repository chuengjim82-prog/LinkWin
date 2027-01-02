import { Tabs, type TabsProps } from 'antd'
import styles from './PageTabs.module.css'

export type PageTabsProps = Pick<
  TabsProps,
  'items' | 'activeKey' | 'defaultActiveKey' | 'onChange' | 'onTabClick' | 'tabBarExtraContent'
> & {
  'aria-label'?: string
}

/** 一级列表导航。带内容的页签撑满剩余空间，筛选型页签只占导航栏高度。 */
export default function PageTabs(props: PageTabsProps) {
  const panels = props.items?.some((item) => item.children != null)
  return (
    <Tabs
      {...props}
      {...(props['aria-label'] ? { role: 'group' } : {})}
      className={(panels ? styles.panels : styles.filters) ?? ''}
      tabBarStyle={{ margin: 0, paddingInline: 12 }}
    />
  )
}

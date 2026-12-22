import { createContext, type RefObject } from 'react'

// 退出请求会先清掉会话，路由拦截已来不及保存。只有存在未提交内容的页面注册检查。
export type BeforeLogout = () => Promise<boolean>
export const BeforeLogoutContext = createContext<RefObject<BeforeLogout | null> | null>(null)

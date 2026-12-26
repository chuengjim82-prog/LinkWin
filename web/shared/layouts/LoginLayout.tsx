import { ConfigProvider, Form } from 'antd'
import type { ReactNode, CSSProperties } from 'react'
import GuestLanguageSwitch from '../components/GuestLanguageSwitch'
import ThemeSwitch from '../components/ThemeSwitch'
import useMediaQuery from '../components/useMediaQuery'
import { useTheme } from '../store/theme'
import { loginAppearances, loginInputConfig } from './loginTheme'
import DesktopLogin from './DesktopLogin'
import MobileLogin from './MobileLogin'
import LoginForm, { type Credentials, type LoginFormProps } from './LoginForm'

interface Brand {
  appTitle: string
  logo: string
  caption?: string | undefined
  centeredImage?: boolean | undefined
  image: string
}
export type LoginViewProps = Brand & { style: CSSProperties; tools: ReactNode; children: ReactNode }

// 表单实例留在布局切换之外。会话恢复、跨标签同步和密码记忆仍由各系统管理。
export default function LoginLayout({
  appTitle,
  logo,
  image,
  caption,
  centeredImage,
  ...props
}: Brand & LoginFormProps) {
  const [form] = Form.useForm<Credentials>()
  const desktop = useMediaQuery('(min-width: 768px)')
  const View = desktop ? DesktopLogin : MobileLogin
  const { resolvedTheme } = useTheme()
  const appearance = loginAppearances[resolvedTheme]
  return (
    <ConfigProvider theme={appearance.theme} input={loginInputConfig}>
      <View
        style={appearance.style}
        appTitle={appTitle}
        logo={logo}
        image={image}
        caption={caption}
        centeredImage={centeredImage}
        tools={
          <>
            <GuestLanguageSwitch />
            <ThemeSwitch />
          </>
        }
      >
        <LoginForm {...props} form={form} />
      </View>
    </ConfigProvider>
  )
}

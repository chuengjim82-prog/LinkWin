import useLanguage from '@shared/i18n/useLanguage'
import { useLocation } from 'react-router-dom'
import { Result } from 'antd'
import { FileSearchOutlined } from '@ant-design/icons'
import { usePageTitle } from '@/branding'

export default function NotFound() {
  const location = useLocation()
  const { ui } = useLanguage()
  const title = ui('Menu.NotFound')
  usePageTitle(title)
  return <Result icon={<FileSearchOutlined />} title={title} subTitle={location.pathname} />
}

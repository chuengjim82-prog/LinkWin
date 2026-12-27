import { useLocation } from 'react-router-dom'
import { Result } from 'antd'
import { FileSearchOutlined } from '@ant-design/icons'
import { usePageTitle } from '@/branding'

export default function NotFound() {
  const location = useLocation()
  usePageTitle('未找到页面')
  return <Result icon={<FileSearchOutlined />} title="未找到页面" subTitle={location.pathname} />
}

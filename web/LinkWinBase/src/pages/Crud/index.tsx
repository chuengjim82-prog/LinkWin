import { Fragment, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Result } from 'antd'
import { FileSearchOutlined } from '@ant-design/icons'
import { usePageTitle } from '@/branding'
import { findResource } from '@/resources'
import AttnPage from '@/pages/Services/AttnPage'
import CostPage from '@/pages/Services/CostPage'
import ServicesPage from '@/pages/Services/ServicesPage'

export default function CrudPage() {
  const location = useLocation()
  const resource = findResource(location.pathname)
  const services = location.pathname === '/base/serv-kind'
  const attachments = location.pathname === '/base/serv-attn'
  const costs = location.pathname === '/base/serv-cost'
  const [size, setSize] = useState(20)
  usePageTitle(resource?.title ?? '未找到页面')
  if (services) return <ServicesPage />
  if (attachments) return <AttnPage />
  if (costs) return <CostPage />
  if (!resource)
    return <Result icon={<FileSearchOutlined />} title="未找到页面" subTitle={location.pathname} />
  // 资源切换时重建列表和表单，防止旧请求和编辑状态串页；分页大小仍跨资源保留。
  return <Fragment key={resource.path}>{resource.render({ size, onSizeChange: setSize })}</Fragment>
}

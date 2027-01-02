import PageTabs from '@shared/components/PageTabs'
import { Button, Spin } from 'antd'
import { useListState } from '@shared/hooks/ListHistory'
import useLanguage from '@shared/i18n/useLanguage'
import { attachmentApiRoot } from '@/api/Base/Serv5Attn'
import { resourcePath } from '@/api/Common/Resource'
import { ResourceList, type ResourceRow } from '@/components/Resource/ResourcePage'
import guide from '@/components/Service/ServicesPage.module.css'
import { useAttachmentOptions } from '@/components/Service/useAttachmentOptions'
import { usePagedList } from '@/components/usePagedList'
import { useRelatedResource, useServiceText } from '@/i18n/serviceLanguage'
import type { ResourceDef } from '@/resources'
import { columnWidths } from './DesktopTable'
import { cardHeader } from './MobileCards'
import styles from './index.module.css'

const definition: ResourceDef = {
  key: 'serv5-attns',
  title: '业务附件定义',
  path: '/base/serv5-attn',
  apiRoot: attachmentApiRoot,
  columns: [
    { dataIndex: 'attnType', title: '附件类型' },
    { dataIndex: 'names', title: '附件名称' },
    { dataIndex: 'fileType', title: '文件类型' },
    { dataIndex: 'servKindId', title: '业务类型' },
    { dataIndex: 'sortIndex', title: '排序' },
    { dataIndex: 'neExtract', title: '提取内容' },
    { dataIndex: 'ocrAction', title: '识别分类编码' },
    { dataIndex: 'isActived', title: '启用' },
    { dataIndex: 'remark', title: '备注' }
  ],
  fields: [
    {
      name: 'servKindId',
      label: '业务类型',
      type: 'number',
      control: 'lookup',
      required: true,
      defaultValue: 0
    },
    { name: 'attnType', label: '附件类型', type: 'text', required: true, maxLength: 50 },
    { name: 'names', label: '附件名称', type: 'text', control: 'multiLang', required: true },
    {
      name: 'fileType',
      label: '文件类型',
      type: 'text',
      required: true,
      control: 'lookup',
      options: ['File', 'Invoice'].map((value) => ({ value, label: value }))
    },
    { name: 'sortIndex', label: '排序', type: 'number', required: true, defaultValue: 0 },
    { name: 'neExtract', label: '提取内容', type: 'bool', defaultValue: false },
    { name: 'ocrAction', label: '识别分类编码', type: 'text', maxLength: 64 },
    { name: 'isActived', label: '启用', type: 'bool', defaultValue: true },
    { name: 'remark', label: '备注', type: 'textarea', maxLength: 255 }
  ]
}

export default function Serv5AttnPage() {
  const { ui } = useLanguage()
  const text = useServiceText()
  const { resource, kinds, failed, retry } = useAttachmentOptions(
    useRelatedResource('Serv5Attn', definition)
  )
  const [selectedId, setSelectedId] = useListState('attachment-kind', -1)
  const kind = kinds?.find((entry) => entry.id === selectedId)
  const kindId = selectedId > 0 && kinds && !kind ? -1 : selectedId
  const list = usePagedList<ResourceRow>(
    resourcePath(resource),
    kindId === -1 ? '' : new URLSearchParams({ servKindId: String(kindId) }).toString()
  )
  const fields = resource.fields.map((field) =>
    field.name === 'servKindId' && kind && kind.isActived !== false
      ? { ...field, defaultValue: kind.id }
      : field
  )
  return (
    <section className={guide.catalog} aria-label={resource.title}>
      <div>
        {failed ? (
          <Button type="link" onClick={retry}>
            {text('Serv1Kind.Retry')}
          </Button>
        ) : !kinds ? (
          <Spin size="small" />
        ) : (
          <PageTabs
            aria-label={text('Serv5Attn.servKindId')}
            items={[
              { id: -1, displayName: ui('Form.All'), code: '' },
              ...kinds,
              { id: 0, displayName: text('Serv4ItemAttn.General'), code: '' }
            ].map(({ id, displayName, code }) => ({
              key: String(id),
              label: (
                <span title={code ? displayName + '（' + code + '）' : displayName}>
                  {displayName}
                </span>
              )
            }))}
            activeKey={String(kindId)}
            onChange={(key) => {
              const id = Number(key)
              if (id === kindId) return
              setSelectedId(id)
              list.setPage(1)
            }}
          />
        )}
      </div>
      <div
        className={styles.panel}
        id="attachment-list"
        role="region"
        aria-label={text('Serv5Attn.servKindId')}
      >
        <ResourceList
          list={list}
          resource={{ ...resource, fields }}
          columnWidths={columnWidths}
          cardHeader={cardHeader}
          mobileCardClass={styles.card}
          drawerEditor
        />
      </div>
    </section>
  )
}

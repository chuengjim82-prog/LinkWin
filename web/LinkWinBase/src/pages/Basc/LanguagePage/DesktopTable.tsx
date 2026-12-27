import { Tag } from 'antd'
import type { ListColumn } from '@shared/components/DataList'
import useLanguageAdmin from '@/components/Language/useLanguageAdmin'
import type { Language } from '@/types/Basc/LanguageAdmin'

export function useColumns(): ListColumn<Language>[] {
  const { ui, text } = useLanguageAdmin()
  return [
    { key: 'lngNameCn', title: text('Language.ChineseName'), render: (l) => l.lngNameCn },
    { key: 'langCode', title: text('Language.Code'), width: 145, render: (l) => l.langCode },
    {
      key: 'lngNameNl',
      title: text('Language.Native'),
      render: (l) => <bdi dir={l.isFromRtl ? 'rtl' : 'ltr'}>{l.lngNameNl}</bdi>
    },
    {
      key: 'isDefault',
      title: text('Language.SystemDefault'),
      width: 160,
      render: (l) => (l.isDefault ? <Tag color="blue">{text('Language.Default')}</Tag> : '—')
    },
    {
      key: 'isFromRtl',
      title: text('Language.Direction'),
      width: 145,
      render: (l) => (l.isFromRtl ? text('Language.Rtl') : text('Language.Ltr'))
    },
    {
      key: 'isActived',
      title: ui('Form.Status'),
      width: 95,
      render: (l) => (
        <Tag color={l.isActived ? 'green' : 'default'}>
          {l.isActived ? ui('Button.Enable') : ui('Button.Disable')}
        </Tag>
      )
    },
    { key: 'sortIndex', title: text('Language.Sort'), width: 80, render: (l) => l.sortIndex }
  ]
}

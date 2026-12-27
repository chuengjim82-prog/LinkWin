import type { ListColumn } from '@shared/components/DataList'
import type { CompanyDto } from '@/types/Basc/Company'
import useLanguage from '@shared/i18n/useLanguage'

function CompanyStatus({ enabled }: { enabled: boolean }) {
  const { ui } = useLanguage()
  return ui(enabled ? 'Form.Enabled' : 'Form.Disabled')
}

export const desktopColumns: ListColumn<CompanyDto>[] = [
  { key: 'id', title: 'ID', width: 70, render: (row) => row.id },
  { key: 'code', title: '主体编码', width: 140, render: (row) => row.code },
  { key: 'nameLc', title: '公司名称', width: 220, render: (row) => row.nameLc },
  { key: 'nameEn', title: '英文名称', width: 220, render: (row) => row.nameEn },
  { key: 'crNumber', title: '登记证编号', width: 166, render: (row) => row.crNumber },
  { key: 'legalName', title: '法人姓名', width: 130, render: (row) => row.legalName },
  { key: 'countryId', title: '注册国家', width: 110, render: (row) => row.countryId },
  {
    key: 'regDate',
    title: '注册日期',
    width: 130,
    render: (row) => row.regDate?.slice(0, 10) || '—'
  },
  {
    key: 'expDate',
    title: '有效期至',
    width: 130,
    render: (row) => row.expDate?.slice(0, 10) || '—'
  },
  {
    key: 'isActived',
    title: '启用',
    width: 90,
    render: (row) => <CompanyStatus enabled={row.isActived} />
  },
  { key: 'remark', title: '备注', width: 220, render: (row) => row.remark }
]

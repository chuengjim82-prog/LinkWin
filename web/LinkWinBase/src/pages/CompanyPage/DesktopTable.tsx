import type { ListColumn } from '@shared/components/DataList'
import type { CompanyDto } from '@/types/bzss'
import dayjs from 'dayjs'
export const desktopColumns: ListColumn<CompanyDto>[] = [
  { key: 'id', title: 'ID', width: 70, render: (row) => row.id },
  { key: 'cnName', title: '中文名', width: 220, render: (row) => row.cnName },
  { key: 'enName', title: '英文名', width: 220, render: (row) => row.enName },
  { key: 'statusI', title: '状态', width: 80, render: (row) => row.statusI },
  { key: 'statusS', title: '状态说明', width: 120, render: (row) => row.statusS },
  { key: 'crNumber', title: '注册号', width: 150, render: (row) => row.crNumber },
  { key: 'legalMan', title: '法人', width: 120, render: (row) => row.legalMan },
  {
    key: 'regDate',
    title: '注册日期',
    width: 168,
    render: (row) => (row.regDate ? dayjs(row.regDate).format('YYYY-MM-DD HH:mm') : '—')
  },
  { key: 'countryId', title: '国家', width: 90, render: (row) => row.countryId },
  { key: 'cityName', title: '城市', width: 120, render: (row) => row.cityName },
  { key: 'address', title: '地址', width: 240, render: (row) => row.address },
  { key: 'phone', title: '电话', width: 150, render: (row) => row.phone },
  { key: 'email', title: '邮箱', width: 210, render: (row) => row.email },
  { key: 'remark', title: '备注', width: 200, render: (row) => row.remark }
]

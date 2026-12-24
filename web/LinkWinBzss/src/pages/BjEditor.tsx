import useLanguage from '@shared/i18n/useLanguage'
import BackButton from '@shared/components/BackButton'
import useFeeName, { type FeeItem } from '@/components/useFeeName'
import useEditorDrawer from '@shared/components/useEditorDrawer'
import type { ReactNode } from 'react'
import { Button, Empty, Space, Popconfirm, Spin } from 'antd'
import { DeleteOutlined, EditOutlined, PlusOutlined, FileTextOutlined } from '@ant-design/icons'
import type { ItemValues } from './BjItemFields'
import view from './CgBjTemplatePage.module.css'
import styles from './BjTemplatePage.module.css'

type Option = { id: number; displayName: string }
type Summary = {
  bjName: string
  bjCode: string
  servTypeId?: number
  servNameId?: number | null
  remark?: string
  isActived?: boolean
  statuss?: string
}
type Props<T> = {
  title: string
  purchase: boolean
  template: boolean
  saved?: Summary
  kindName?: string | number
  extra?: ReactNode
  itemTable?: ReactNode
  guard?: ReactNode
  review?: () => void
  reviewing?: boolean
  items: T[]
  types: Option[]
  products: Option[]
  fees: FeeItem[]
  loading: boolean
  loadFailed: boolean
  blocked: boolean
  saving: boolean
  back: () => void
  retry: () => void
  openNewItem: () => void
  setItemEditing: (row: T) => void
  removeItem: (row: T) => Promise<void>
  editInfo: () => void
  children: ReactNode
}

type ItemRow = ItemValues & { id: number }

export default function BjEditor<T extends ItemRow>({ guard, children, ...props }: Props<T>) {
  const desktop = useEditorDrawer()
  // 切换屏宽仅挂载或卸载背景详情，保留表单实例和正在等待的路由拦截。
  return (
    <>
      {guard}
      {(desktop || !children) && <BjDetail {...props} desktop={desktop} />}
      {children}
    </>
  )
}

function BjDetail<T extends ItemRow>({
  desktop,
  title,
  purchase,
  template,
  saved,
  kindName,
  extra,
  itemTable,
  review,
  items,
  types,
  products,
  fees,
  loading,
  loadFailed,
  blocked,
  saving,
  reviewing = saving,
  back,
  retry,
  openNewItem,
  setItemEditing,
  removeItem,
  editInfo
}: Omit<Props<T>, 'children' | 'guard'> & { desktop: boolean }) {
  const { ui } = useLanguage()
  const { feeName } = useFeeName()
  const banner = [
    view.summary,
    styles.banner,
    purchase ? styles.purchase : styles.sales,
    template ? '' : styles.quote
  ].join(' ')
  return (
    <section
      className={desktop && itemTable ? view.tableEditor : view.editor}
      aria-label={'编辑' + title}
    >
      <div className={banner}>
        <div className={view.head}>
          <BackButton onClick={back}>返回列表</BackButton>
          <span className={view.caption}>{title}</span>
          <Button
            className={view.editInfo}
            icon={<EditOutlined />}
            disabled={blocked}
            onClick={editInfo}
          >
            编辑报价信息
          </Button>
        </div>
        <h1>{saved?.bjName || (loadFailed ? ui('Message.LoadFailed') : ui('Button.Loading'))}</h1>
        {saved && (
          <>
            <div className={view.meta}>
              <span
                className={
                  saved.isActived || saved.statuss === '待审核' ? view.active : view.inactive
                }
              >
                {template
                  ? saved.isActived
                    ? ui('Form.Enabled')
                    : ui('Form.Disabled')
                  : saved.statuss}
              </span>
              <span>{kindName}</span>
              <span>
                {types.find((t) => t.id === saved.servTypeId)?.displayName ||
                  saved.servTypeId ||
                  '未设置业务子类'}
              </span>
              <span>
                {products.find((p) => p.id === saved.servNameId)?.displayName ||
                  saved.servNameId ||
                  '请编辑报价信息补选产品服务'}
              </span>
              <span className={view.code}>{saved.bjCode}</span>
            </div>
            {extra && <div className={view.facts}>{extra}</div>}
            {saved.remark && <p className={view.note}>{saved.remark}</p>}
            {review && (
              <div className={view.review}>
                <Button type="primary" disabled={blocked} loading={reviewing} onClick={review}>
                  提交审核
                </Button>
              </div>
            )}
          </>
        )}
      </div>
      <div className={view.head}>
        <h2>报价明细</h2>
        {!loading && !loadFailed && <span className={view.count}>{items.length} 项</span>}
        <Button
          type="primary"
          data-action="create"
          icon={<PlusOutlined />}
          disabled={blocked}
          onClick={saved?.servNameId ? openNewItem : editInfo}
        >
          新增报价明细
        </Button>
      </div>
      {loading ? (
        <Spin className={view.empty} />
      ) : loadFailed ? (
        <Empty className={view.empty} description="报价资料加载失败">
          <Button onClick={retry}>{ui('Button.Reload')}</Button>
        </Empty>
      ) : !items.length ? (
        <div className={view.empty}>
          <FileTextOutlined className={view.document} />
          <h3>暂无报价明细</h3>
          <p>添加费用项目和对应的计价区间</p>
          <Button
            type="link"
            icon={<PlusOutlined />}
            disabled={blocked}
            onClick={saved?.servNameId ? openNewItem : editInfo}
          >
            添加第一条明细
          </Button>
        </div>
      ) : desktop && itemTable ? (
        itemTable
      ) : (
        <ol className={view.list}>
          {items.map((row, index) => (
            <li key={row.id} className={view.card}>
              <span className={view.index}>{String(index + 1).padStart(2, '0')}</span>
              <div className={view.service}>
                <strong>
                  {feeName(fees.find((f) => f.id === row.feeItemId)) || row.feeItemId}
                </strong>
              </div>
              <div className={view.qty}>
                <span>
                  数量 {row.begQty} – {row.endQty} {row.unit}
                </span>
                <small>
                  {row.withTax ? '含税' : '未含税'} · 税率 {row.taxRate} ·{' '}
                  {row.isPayOn ? '代缴' : '非代缴'}
                </small>
              </div>
              <div className={view.price}>
                <strong>
                  {row.price?.toLocaleString('zh-CN', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 3
                  })}
                </strong>
                <small>
                  币种 {row.currency} / {row.unit}
                </small>
              </div>
              <Space size={2} className={view.actions}>
                <Button
                  type="text"
                  aria-label="编辑明细"
                  disabled={!!itemTable && saving}
                  title="编辑明细"
                  icon={<EditOutlined />}
                  onClick={() => setItemEditing(row)}
                />
                <Popconfirm title="确认删除这条明细？" onConfirm={() => removeItem(row)}>
                  <Button
                    type="text"
                    danger
                    disabled={!!itemTable && saving}
                    icon={<DeleteOutlined />}
                    aria-label="删除明细"
                    title="删除明细"
                  />
                </Popconfirm>
              </Space>
              {row.remark && <p className={view.remark}>{row.remark}</p>}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

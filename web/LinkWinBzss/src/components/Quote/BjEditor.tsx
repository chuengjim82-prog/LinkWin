import AutoSaveStatus from './AutoSaveStatus'
import { ItemSelection } from './ItemSelection'
import { QuoteItemApi } from './QuoteItemApi'
import usePricingOptions from './usePricingOptions'
import { useFunctionAccess } from '@shared/useFunctionAccess'
import useQuoteText from '@/i18n/useQuoteText'
import useLanguage from '@shared/i18n/useLanguage'
import BackButton from '@shared/components/BackButton'
import type { FeeItem } from '@/types/Finis/FeeItem'
import useFeeName from '@/components/useFeeName'
import useEditorDrawer from '@shared/components/useEditorDrawer'
import { useCallback, useRef, useState, type ReactNode, type Ref } from 'react'
import { Button, Empty, Space, Popconfirm, Spin } from 'antd'
import { DeleteOutlined, EditOutlined, PlusOutlined, FileTextOutlined } from '@ant-design/icons'
import type { ItemValues } from './BjItemFields'
import ItemDialog from './ItemDialog'
import type { InlineEdit } from './useInlineEdit'
import view from './CgBjTemplatePage.module.css'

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
type Props<T extends ItemRow> = {
  inline: InlineEdit<T>
  title: string
  purchase: boolean
  template: boolean
  saved?: Summary
  kindName?: string | number
  extra?: ReactNode
  itemApi: string
  itemTable: ReactNode
  switchView: (action: () => void) => void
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
  removeItem: (row: T | T[]) => Promise<void>
  editInfo: () => void
  children: ReactNode
}

type ItemRow = ItemValues & { id: number }

export default function BjEditor<T extends ItemRow>({ guard, children, ...props }: Props<T>) {
  const desktop = useEditorDrawer()
  const scrollTop = useRef(0)
  // 手机端编辑时明细列表会卸载，返回时恢复原来的阅读位置。
  const listRef = useCallback((list: HTMLOListElement | null) => {
    if (!list) return
    list.scrollTop = scrollTop.current
    return () => {
      scrollTop.current = list.scrollTop
    }
  }, [])
  // 切换屏宽仅挂载或卸载背景详情，保留表单实例和正在等待的路由拦截。
  return (
    <>
      <QuoteItemApi.Provider value={props.itemApi}>
        {guard}
        {(desktop || !children) && <BjDetail {...props} desktop={desktop} listRef={listRef} />}
        {children}
      </QuoteItemApi.Provider>
    </>
  )
}

function BjDetail<T extends ItemRow>({
  desktop,
  listRef,
  title,
  purchase,
  template,
  saved,
  kindName,
  extra,
  itemTable,
  inline,
  switchView,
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
}: Omit<Props<T>, 'children' | 'guard'> & { desktop: boolean; listRef: Ref<HTMLOListElement> }) {
  const text = useQuoteText()
  const { ui, actionName } = useLanguage()
  const { feeName } = useFeeName()
  const { methods, modes } = usePricingOptions()
  const can = useFunctionAccess()
  const canEdit = can('edit') && can('update')
  const canAddLine = can('create') && (!!saved?.servNameId || canEdit)
  const tablePreference = purchase
    ? 'purchaseQuote.itemTable'
    : template
      ? 'salesTemplate.itemTable'
      : 'salesQuote.itemTable'
  const [tableMode, setTableMode] = useState(() => {
    try {
      return sessionStorage.getItem(tablePreference) === 'true'
    } catch {
      return false
    }
  })
  const selection = useState<number[]>([])
  const selectedIds = new Set(selection[0])
  const selectedItems = items.filter((row) => selectedIds.has(row.id))
  const canDeleteBatch =
    desktop && canEdit && tableMode && can('delete') && items.length > 0 && !loading && !loadFailed
  const deleteDisabled = blocked || saving || !!inline.batchTask || !selectedItems.length
  const [priceId, setPriceId] = useState<number>()
  const priceRow = priceId == null ? undefined : items.find((item) => item.id === priceId)
  const showTable = desktop && canEdit && tableMode
  function toggleView() {
    switchView(() => {
      selection[1]([])
      setTableMode(!tableMode)
      try {
        sessionStorage.setItem(tablePreference, String(!tableMode))
      } catch {
        // 浏览器禁用会话存储时，仍可在当前页面切换视图。
      }
    })
  }
  return (
    <section
      className={view.editor}
      aria-label={canEdit ? actionName(ui('Button.Edit'), title) : title}
    >
      <div className={view.summary} data-flow={purchase ? 'purchase' : 'sales'}>
        <div className={view.head}>
          <BackButton onClick={back}>{text('Back')}</BackButton>
          <span className={view.caption}>{title}</span>
          {canEdit && (
            <div className={view.tools}>
              <Button
                className={view.editInfo}
                icon={<EditOutlined />}
                disabled={blocked}
                onClick={editInfo}
              >
                {text('EditInfo')}
              </Button>
              {saved && review && (
                <Button type="primary" disabled={blocked} loading={reviewing} onClick={review}>
                  {text('Review')}
                </Button>
              )}
            </div>
          )}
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
                  text('NoType')}
              </span>
              <span>
                {products.find((p) => p.id === saved.servNameId)?.displayName ||
                  saved.servNameId ||
                  text('NoProduct')}
              </span>
              <span className={view.code}>{saved.bjCode}</span>
            </div>
            {extra && <div className={view.facts}>{extra}</div>}
            {saved.remark && <p className={view.note}>{saved.remark}</p>}
          </>
        )}
      </div>
      <div className={view.head} data-table-view={(showTable && items.length > 0) || undefined}>
        <h2>{text('Lines')}</h2>
        {!loading && !loadFailed && (
          <span className={view.count}>{text('LineCount', { count: items.length })}</span>
        )}
        {desktop && canEdit && items.length > 0 && (
          <Button type="link" disabled={blocked} onClick={toggleView}>
            {text(tableMode ? 'CardView' : 'TableEdit')}
          </Button>
        )}
        {showTable && items.length > 0 && (
          <AutoSaveStatus
            editor={inline}
            rows={items}
            blocked={blocked || saving || loading || loadFailed}
          />
        )}
        {canDeleteBatch && (
          <Popconfirm
            title={text('ConfirmDeleteLines', { count: selectedItems.length })}
            disabled={deleteDisabled}
            okText={ui('Button.Delete')}
            okButtonProps={{ danger: true }}
            onConfirm={() => {
              if (!deleteDisabled) void removeItem(selectedItems)
            }}
          >
            <Button
              danger
              className={view.batchDelete}
              disabled={deleteDisabled}
              icon={<DeleteOutlined />}
            >
              {text('DeleteLines')}
            </Button>
          </Popconfirm>
        )}
        {canAddLine && (
          <Button
            type="primary"
            data-action="create"
            icon={<PlusOutlined />}
            disabled={blocked}
            onClick={openNewItem}
          >
            {text('AddLine')}
          </Button>
        )}
      </div>
      {loading ? (
        <Spin className={view.empty} />
      ) : loadFailed ? (
        <Empty className={view.empty} description={text('LoadFailed')}>
          <Button onClick={retry}>{ui('Button.Reload')}</Button>
        </Empty>
      ) : !items.length ? (
        <div className={view.empty}>
          <FileTextOutlined className={view.document} />
          <h3>{text('NoLines')}</h3>
          {canAddLine && (
            <>
              <p>{text('LineHint')}</p>
              <Button type="link" icon={<PlusOutlined />} disabled={blocked} onClick={openNewItem}>
                {text('First')}
              </Button>
            </>
          )}
        </div>
      ) : (
        <>
          {/* 缩窄窗口时保留表格编辑草稿，移动端仍展示卡片。 */}
          {canEdit && tableMode && (
            <ItemSelection.Provider value={selection}>{itemTable}</ItemSelection.Provider>
          )}
          {!showTable && (
            <ol ref={listRef} className={view.list} aria-label={text('Lines')}>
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
                      {methods.find((x) => x.value === row.recMethod)?.label}{' '}
                      {row.recMethod === 2 && (
                        <>· {modes.find((x) => x.value === row.priceMode)?.label}</>
                      )}
                    </span>
                    <small>
                      {row.withTax ? text('WithTax') : text('WithoutTax')} · {text('TaxRate')}{' '}
                      {row.taxRate}%
                    </small>
                  </div>
                  <div className={view.price}>
                    {(row.priceMode === 3 || row.priceMode === 4) && canEdit ? (
                      <Button
                        type="link"
                        className={view.tierLink}
                        disabled={blocked || saving}
                        onClick={() => inline.run(() => setPriceId(row.id))}
                      >
                        {row.priceMode === 4
                          ? text('Routes', { count: row.routes.length })
                          : text('Tiers', { count: row.tiers.length })}
                      </Button>
                    ) : (
                      <strong>
                        {row.priceMode === 3 || row.priceMode === 4
                          ? row.priceMode === 4
                            ? text('Routes', { count: row.routes.length })
                            : text('Tiers', { count: row.tiers.length })
                          : row.price?.toLocaleString('zh-CN', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 3
                            })}
                      </strong>
                    )}
                    {row.tiers?.map((t) => (
                      <small key={t.begQty} dir="ltr">
                        {t.begQty} – {t.endQty} · {t.price}
                      </small>
                    ))}
                    <small>
                      {text('Money')} {row.currency || '—'} / {row.unit}
                    </small>
                  </div>
                  <Space size={2} className={view.actions}>
                    {canEdit && (
                      <Button
                        type="text"
                        aria-label={text('EditLine')}
                        disabled={!!itemTable && saving}
                        title={text('EditLine')}
                        icon={<EditOutlined />}
                        onClick={() => setItemEditing(row)}
                      />
                    )}
                    {can('delete') && (
                      <Popconfirm
                        title={text('ConfirmRemoval')}
                        onConfirm={() => void removeItem(row)}
                      >
                        <Button
                          type="text"
                          danger
                          disabled={!!itemTable && saving}
                          icon={<DeleteOutlined />}
                          aria-label={text('DeleteLine')}
                          title={text('DeleteLine')}
                        />
                      </Popconfirm>
                    )}
                  </Space>
                  {row.remark && <p className={view.remark}>{row.remark}</p>}
                </li>
              ))}
            </ol>
          )}
        </>
      )}
      {priceRow && canEdit && (
        <ItemDialog
          row={priceRow}
          field={priceRow.priceMode === 4 ? 'routes' : 'tiers'}
          editor={inline}
          name={feeName(fees.find((f) => f.id === priceRow.feeItemId)) || '#' + priceRow.feeItemId}
          close={() => setPriceId(undefined)}
        />
      )}
    </section>
  )
}

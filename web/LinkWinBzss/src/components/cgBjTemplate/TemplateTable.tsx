import { useEffect, useState, type ReactNode, type Ref } from 'react'
import { Button, Popconfirm, Tooltip } from 'antd'
import { DeleteOutlined } from '@ant-design/icons'
import DataList, { type ListProps } from '@shared/components/DataList'
import useLanguage from '@shared/i18n/useLanguage'
import { hasTemplateItems } from '@/api/cgBjTemplate'
import type { PurchaseTemplate } from '@/types/cgBjTemplate'
import type { Field } from './fields'
import { InlineActions, inlineColumns } from './InlineCells'
import type { InlineEdit } from './useInlineEdit'
import styles from './InlineCells.module.css'

type Named = { id: number; displayName: string }
type Choices<T> = {
  rows: T[]
  props: { loading: boolean }
  error: string
  retry: () => void
}

type Props = {
  rows: PurchaseTemplate[]
  editor: InlineEdit<PurchaseTemplate>
  kinds: Choices<Named>
  types: Choices<Named & { servKindId: number; isActived: boolean }>
  filters: ReactNode
  toolbar: ReactNode
  viewport: Ref<HTMLDivElement>
  page: ListProps<PurchaseTemplate>['page']
  loading: boolean
  syncing: boolean
  error: string
  retry: () => void
  details: (id: number) => void
  remove: (id: number) => Promise<void>
}

// 主表没有明细数量，仅在编辑当行时读取一条，未确认前不开放业务类型。
function useKindLock(id?: number) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ id: number; locked?: boolean; error?: string }>()
  if (result && result.id !== id) setResult(undefined)
  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    const { signal } = controller
    void hasTemplateItems(id, signal).then(
      (locked) => {
        if (!signal.aborted) setResult({ id, locked })
      },
      () => {
        if (!signal.aborted) setResult({ id, error: '检查报价明细失败' })
      }
    )
    return () => controller.abort()
  }, [id, attempt])
  return {
    result: result?.id === id ? result : undefined,
    retry: () => {
      setResult(undefined)
      setAttempt((n) => n + 1)
    }
  }
}

export default function TemplateTable({
  rows,
  editor,
  kinds,
  types,
  filters,
  toolbar,
  viewport,
  page,
  loading,
  syncing,
  error,
  retry,
  details,
  remove
}: Props) {
  const { ui } = useLanguage()
  const active = editor.draft?.row
  const lock = useKindLock(active?.id)
  const kindOptions = kinds.rows.map((item) => ({ label: item.displayName, value: item.id }))
  const fields: Field<PurchaseTemplate>[] = [
    { key: 'bjCode', title: '模板单号', kind: 'text', max: 50, width: 170 },
    { key: 'bjName', title: '模板名称', kind: 'text', max: 250, width: 210 },
    {
      key: 'servKindId',
      title: '业务类型',
      kind: 'select',
      width: 146,
      display: (row) =>
        kinds.rows.find((k) => k.id === row.servKindId)?.displayName ?? String(row.servKindId),
      options: lock.result?.locked === false ? kindOptions : [],
      loading: !lock.result || kinds.props.loading,
      locked: lock.result?.locked ? '已有报价明细，业务类型不可修改' : undefined,
      loadError: lock.result?.error || kinds.error,
      retry: lock.result?.error ? lock.retry : kinds.retry,
      pick: (row, servKindId) => ({ ...row, servKindId, servTypeId: 0 })
    },
    {
      key: 'servTypeId',
      title: '业务子类',
      kind: 'select',
      width: 156,
      optional: true,
      display: (row) =>
        types.rows.find((t) => t.id === row.servTypeId)?.displayName ||
        (row.servTypeId ? String(row.servTypeId) : '—'),
      options: types.rows
        .filter((t) => t.isActived && t.servKindId === active?.servKindId)
        .map((t) => ({ value: t.id, label: t.displayName })),
      loading: types.props.loading,
      loadError: types.error,
      retry: types.retry
    },
    { key: 'isActived', title: ui('Button.Enable'), kind: 'switch', width: 76 },
    { key: 'remark', title: '备注', kind: 'remark', max: 255, width: 200 }
  ]
  return (
    <div className={styles.grid}>
      <DataList<PurchaseTemplate>
        dataSource={rows}
        columns={inlineColumns(rows, fields, editor)}
        filters={filters}
        toolbar={toolbar}
        tableViewportRef={viewport}
        page={page}
        stickyHeader
        selectedId={active?.id}
        loading={loading}
        interactionBlocked={loading || syncing || !!error}
        error={error}
        retry={retry}
        actionWidth={154}
        actions={(row) => (
          <InlineActions editor={editor} id={row.id}>
            <Button
              size="small"
              type="link"
              disabled={editor.deletingId != null}
              onClick={() => details(row.id)}
            >
              查看明细
            </Button>
            <Popconfirm title={ui('Button.ConfirmDelete')} onConfirm={() => void remove(row.id)}>
              <Tooltip title={ui('Button.Delete')}>
                <Button
                  type="text"
                  size="small"
                  danger
                  disabled={editor.deletingId != null}
                  loading={editor.deletingId === row.id}
                  icon={<DeleteOutlined />}
                  aria-label={ui('Button.Delete')}
                />
              </Tooltip>
            </Popconfirm>
          </InlineActions>
        )}
      />
    </div>
  )
}

import { useFunctionAccess } from '@shared/useFunctionAccess'
import type { ReactNode, Ref } from 'react'
import { Button, Popconfirm } from 'antd'
import { DeleteOutlined, EditOutlined } from '@ant-design/icons'
import DataList, { type ListColumn, type ListProps } from '@shared/components/DataList'
import useLanguage from '@shared/i18n/useLanguage'
import type { PurchaseTemplate } from '@/types/FinsCg/BjTplInfo'
import type { Field, Row } from './fields'
import { InlineActions, inlineColumns } from './InlineCells'
import type { InlineEdit } from './useInlineEdit'
import styles from './InlineCells.module.css'

type Named = { id: number; displayName: string }
export type Choices<T> = {
  rows: T[]
  props: { loading: boolean }
  error: string
  retry: () => void
}

export type InfoTableProps<T extends Row> = {
  partnerName: (id: number) => string
  templates: Choices<
    Pick<PurchaseTemplate, 'id' | 'bjCode' | 'bjName' | 'servKindId' | 'servTypeId' | 'servNameId'>
  >
  currencies: Choices<{ code: string; displayName: string }>
  rows: T[]
  editor: InlineEdit<T>
  kinds: Choices<Named>
  products: Choices<Named & { servKindId: number; isActived: boolean; isBuy: boolean }>
  types: Choices<Named & { servKindId: number; isActived: boolean }>
  filters: ReactNode
  toolbar: ReactNode
  viewport: Ref<HTMLDivElement>
  page: ListProps<T>['page']
  loading: boolean
  syncing: boolean
  error: string
  retry: () => void
  details: (id: number) => void
  remove: (id: number) => Promise<void>
}

export default function InfoTable<T extends Row>({
  fields,
  status,
  rows,
  editor,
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
}: InfoTableProps<T> & { fields: Field<T>[]; status?: ListColumn<T> }) {
  const { ui } = useLanguage()
  const can = useFunctionAccess()
  const columns = inlineColumns(rows, fields, editor)
  if (status) columns.splice(columns.findIndex((column) => column.key === 'bjName') + 1, 0, status)
  return (
    <div className={styles.grid}>
      <DataList<T>
        dataSource={rows}
        columns={columns}
        filters={filters}
        toolbar={toolbar}
        tableViewportRef={viewport}
        page={page}
        stickyHeader
        selectedId={editor.draft?.row.id}
        loading={loading}
        interactionBlocked={loading || syncing || !!error}
        error={error}
        retry={retry}
        actionWidth={112}
        actions={(row) => (
          <InlineActions editor={editor} id={row.id}>
            <Button
              size="small"
              type="text"
              icon={<EditOutlined />}
              aria-label={ui('Button.Edit')}
              title={ui('Button.Edit')}
              disabled={editor.deletingId != null}
              onClick={() => details(row.id)}
            />
            {can('delete') && (
              <Popconfirm title={ui('Button.ConfirmDelete')} onConfirm={() => void remove(row.id)}>
                <Button
                  type="text"
                  size="small"
                  danger
                  disabled={editor.deletingId != null}
                  loading={editor.deletingId === row.id}
                  icon={<DeleteOutlined />}
                  aria-label={ui('Button.Delete')}
                  title={ui('Button.Delete')}
                />
              </Popconfirm>
            )}
          </InlineActions>
        )}
      />
    </div>
  )
}

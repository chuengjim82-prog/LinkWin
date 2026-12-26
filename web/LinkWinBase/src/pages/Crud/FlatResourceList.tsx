import { useEditGuard } from '@shared/hooks/useEditGuard'
import { useFunctionAccess } from '@shared/useFunctionAccess'
import { usePageSize } from '@shared/hooks/useListPreferences'
import useLanguage from '@shared/i18n/useLanguage'
import SearchBar from '@shared/components/SearchBar'
import { useEffect, useRef, useState } from 'react'
import { Button, message } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import DataList, { ListActions } from '@shared/components/DataList'
import ContinueAdding from '@shared/components/ContinueAdding'
import { usePageTitle } from '@/branding'
import { useApp } from '@/store/AppContext'
import type { Entity, ResourceDef } from '@/resources/types'
import { FormValueError } from '@/resources/formValues'
import type { ListColumn } from '@shared/components/DataList'
import type { ReactNode } from 'react'
import { useResourceQuery } from './useResourceQuery'
import ResourceEditForm, { countResourceFormFields } from './ResourceEditForm'
import EditorDrawer from '@shared/components/EditorDrawer'
import useMediaQuery from '@shared/components/useMediaQuery'
import searchStyles from '../SingleLineSearch.module.css'
import listStyles from './RecordCard.module.css'
type Props<E extends Entity, F extends object, C, U> = {
  resource: ResourceDef<E, F, C, U>
  inlineLabels?: boolean
  columns: ListColumn<E>[]
  cardLabel: (row: E) => string
  cardContent: (row: E, actions: ReactNode, columns: ListColumn<E>[]) => ReactNode
  cardClassName: string | undefined
}

export default function FlatResourceList<E extends Entity, F extends object, C, U>({
  resource: definition,
  inlineLabels = false,
  columns,
  cardContent,
  cardLabel,
  cardClassName
}: Props<E, F, C, U>) {
  const { ui, reference, actionName } = useLanguage()
  const can = useFunctionAccess()
  const pageText = reference.page(definition.path, true)
  const resource = pageText
    ? {
        ...definition,
        title: pageText.title,
        fields: definition.fields.map((field) => ({
          ...field,
          label: pageText.field(field.name, field.label)
        }))
      }
    : definition
  const desktopColumns = pageText
    ? columns.map((column) => ({ ...column, title: pageText.field(column.key, column.title) }))
    : columns
  const formId = definition.path.split('/').at(-1) + '-editor'
  const mobile = useMediaQuery('(max-width: 767px)')
  const narrow = useMediaQuery('(max-width: 420px)')
  usePageTitle(resource.title)
  const { isCurrentSession } = useApp()
  const [size, setSize] = usePageSize(definition.path)
  const {
    query,
    setQuery,
    setReloadVersion,
    items,
    loading,
    loadFailed,
    total,
    selectedId,
    setSelectedId,
    viewportRef,
    interactionBlocked,
    request
  } = useResourceQuery(resource, size)
  const [keyword, setKeyword] = useState(query.keyword)
  const [editor, setEditor] = useState<{ id: number | null; values: F; version: number }>()
  const guard = useEditGuard(() => setEditor(undefined), editor?.version)
  const [keepAdding, setKeepAdding] = useState(false)
  const [busy, setBusy] = useState<'save' | 'delete' | null>(null)
  const [confirmation, setConfirmation] = useState<{ id: number; request: typeof request }>()
  const pending = useRef(false)
  const mounted = useRef(false)
  const queryRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const blocked = interactionBlocked || busy !== null
  const refresh = () => setReloadVersion((v) => v + 1)
  function search(value: string) {
    setQuery({ keyword: value.trim(), page: 1, appsId: null })
    refresh()
  }
  function edit(row?: E) {
    if (blocked || !isCurrentSession()) return
    setKeepAdding(false)
    setEditor({ id: row?.id ?? null, values: resource.toForm(row), version: 0 })
  }
  async function write(kind: 'save' | 'delete', operation: () => Promise<unknown>) {
    // 抽屉已固定编辑对象，后台关键字查询不应吞掉保存操作。删除仍依赖当前列表。
    if (kind === 'delete' && blocked) return
    if (pending.current || !mounted.current || !isCurrentSession()) return
    pending.current = true
    setBusy(kind)
    try {
      await operation()
      if (!mounted.current || !isCurrentSession()) return
      if (kind === 'save') {
        guard.clear()
        setEditor((current) =>
          keepAdding && current?.id === null
            ? { id: null, values: resource.toForm(), version: current.version + 1 }
            : undefined
        )
      }
      message.success(kind === 'save' ? ui('Message.Saved') : ui('Message.Deleted'))
      refresh()
    } catch (error) {
      // 请求失败由拦截器提示，转换错误在本页显示，保留当前输入。
      if (error instanceof FormValueError) message.error(error.message)
    } finally {
      pending.current = false
      if (mounted.current) {
        setBusy(null)
        setConfirmation(undefined)
      }
    }
  }
  async function submit(values: F) {
    if (!editor) return
    const { id } = editor
    await write('save', () =>
      id === null
        ? resource.api.create(resource.toCreate(values))
        : resource.api.update(id, resource.toUpdate(values))
    )
  }
  const saving = busy === 'save'
  const twoColumnForm = countResourceFormFields(resource) > 6
  return (
    <section className={listStyles.page} aria-label={pageText?.manage ?? resource.title + '管理'}>
      <DataList<E>
        resourceKey={resource.path}
        stickyHeader
        loading={loading}
        interactionBlocked={blocked}
        tableViewportRef={viewportRef}
        focusReturnRef={queryRef}
        filters={
          <div className={searchStyles.filters}>
            <SearchBar
              compact={mobile}
              loading={blocked}
              value={keyword}
              onChange={setKeyword}
              queryRef={queryRef}
              onSearch={search}
              onReset={() => {
                search('')
              }}
              actions={
                can('create') && (
                  <Button
                    type="primary"
                    data-action="create"
                    aria-label={ui('Button.Create')}
                    icon={<PlusOutlined aria-hidden />}
                    disabled={blocked}
                    onClick={() => edit()}
                  >
                    {!narrow && ui('Button.Create')}
                  </Button>
                )
              }
            />
          </div>
        }
        columns={desktopColumns}
        dataSource={items}
        selectedId={typeof selectedId === 'number' ? selectedId : null}
        onSelect={setSelectedId}
        cardClassName={[listStyles.card, cardClassName].filter(Boolean).join(' ')}
        cardLabel={cardLabel}
        cardContent={(row, actions) => cardContent(row, actions, desktopColumns)}
        actions={(row, mobile) => (
          <ListActions
            labels={mobile}
            disabled={blocked}
            edit={() => edit(row)}
            confirm={{
              disabled: blocked,
              open: confirmation?.request === request && confirmation.id === row.id,
              onOpenChange: (open) => {
                if (!pending.current) setConfirmation(open ? { id: row.id, request } : undefined)
              },
              okButtonProps: { loading: busy === 'delete' },
              cancelButtonProps: { disabled: busy === 'delete' },
              onConfirm: () => void write('delete', () => resource.api.remove(row.id))
            }}
          />
        )}
        actionWidth={112}
        page={{
          current: query.page,
          size,
          total,
          onChange: (page, nextSize) => {
            setSize(nextSize)
            setQuery((current) => ({ ...current, page }))
          }
        }}
        error={loadFailed ? ui('Message.LoadRetry') : ''}
        retry={refresh}
      />
      {editor && (
        <EditorDrawer
          mobileDrawer
          width={twoColumnForm ? 640 : 520}
          formId={formId}
          title={actionName(
            ui(editor.id === null ? 'Button.Create' : 'Button.Edit'),
            resource.title
          )}
          saving={saving}
          footerStart={
            editor.id === null && (
              <ContinueAdding checked={keepAdding} onChange={setKeepAdding} disabled={saving} />
            )
          }
          onCancel={() => {
            if (!pending.current) guard.cancel()
          }}
        >
          <ResourceEditForm
            layout={inlineLabels ? 'drawer' : 'vertical'}
            twoColumn={twoColumnForm}
            key={editor.version}
            onEdited={guard.mark}
            formId={formId}
            resource={resource}
            editingId={editor.id}
            initialValues={editor.values}
            treeModel={undefined}
            onSubmit={submit}
            active
            saving={saving}
          />
        </EditorDrawer>
      )}
    </section>
  )
}

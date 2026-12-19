import { useEffect, useRef, useState } from 'react'
import { Button, Input, Modal, message } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import DataList, { ListActions } from '@shared/components/DataList'
import ContinueAdding from '@shared/components/ContinueAdding'
import { usePageTitle } from '@/branding'
import { useApp } from '@/store/AppContext'
import { codexResource as resource } from '@/resources/definitions'
import { FormValueError } from '@/resources/formValues'
import type { CodexDto, CodexForm } from '@/resources/forms/codex'
import { useResourceQuery } from '../Crud/useResourceQuery'
import ResourceEditForm from '../Crud/ResourceEditForm'
import crud from '../Crud/Crud.module.css'
import { desktopColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import styles from './index.module.css'

const formId = 'codex-editor'
export default function CodexPage() {
  usePageTitle(resource.title)
  const { isCurrentSession } = useApp()
  const [size, setSize] = useState(20)
  const [keyword, setKeyword] = useState('')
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
  const [editor, setEditor] = useState<{ id: number | null; values: CodexForm; version: number }>()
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
  function edit(row?: CodexDto) {
    if (blocked || !isCurrentSession()) return
    setKeepAdding(false)
    setEditor({ id: row?.id ?? null, values: resource.toForm(row), version: 0 })
  }
  async function write(kind: 'save' | 'delete', operation: () => Promise<unknown>) {
    if (blocked || pending.current || !mounted.current || !isCurrentSession()) return
    pending.current = true
    setBusy(kind)
    try {
      await operation()
      if (!mounted.current || !isCurrentSession()) return
      if (kind === 'save') {
        setEditor((current) =>
          keepAdding && current
            ? { id: null, values: resource.toForm(), version: current.version + 1 }
            : undefined
        )
      }
      message.success(kind === 'save' ? '保存成功' : '删除成功')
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
  async function submit(values: CodexForm) {
    if (!editor) return
    const { id } = editor
    await write('save', () =>
      id === null
        ? resource.api.create(resource.toCreate(values))
        : resource.api.update(id, resource.toUpdate(values))
    )
  }
  const saving = busy === 'save'
  return (
    <section className={styles.page} aria-label="单据编码管理">
      <DataList<CodexDto>
        resourceKey={resource.path}
        stickyHeader
        loading={loading}
        interactionBlocked={blocked}
        tableViewportRef={viewportRef}
        focusReturnRef={queryRef}
        filters={
          <form
            className={crud.searchBar}
            onSubmit={(e) => {
              e.preventDefault()
              search(keyword)
            }}
          >
            <Input
              className={crud.keywordInput}
              aria-label="关键字"
              placeholder="请输入关键字"
              allowClear
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
            <div className={crud.searchActions}>
              <Button ref={queryRef} type="primary" data-action="query" htmlType="submit">
                查询
              </Button>
              <Button
                onClick={() => {
                  setKeyword('')
                  search('')
                }}
              >
                重置
              </Button>
              <Button
                type="primary"
                data-action="create"
                icon={<PlusOutlined aria-hidden />}
                disabled={blocked}
                onClick={() => edit()}
              >
                新增
              </Button>
            </div>
          </form>
        }
        columns={desktopColumns}
        dataSource={items}
        selectedId={typeof selectedId === 'number' ? selectedId : null}
        onSelect={setSelectedId}
        cardClassName={styles.card}
        cardLabel={(row) => row.name}
        cardContent={(row, actions) => <MobileCards row={row} actions={actions} />}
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
        error={loadFailed ? '数据加载失败，请重试' : ''}
        retry={refresh}
      />
      <Modal
        open={!!editor}
        width={560}
        centered
        className={crud.editDialog ?? ''}
        classNames={{ container: crud.dialogContainer ?? '', body: crud.dialogBody ?? '' }}
        title={editor?.id ? '编辑单据编码' : '新增单据编码'}
        confirmLoading={saving}
        footer={(buttons) => (
          <ContinueAdding checked={keepAdding} onChange={setKeepAdding} disabled={saving}>
            {buttons}
          </ContinueAdding>
        )}
        onCancel={() => {
          if (!pending.current) setEditor(undefined)
        }}
        okButtonProps={{ disabled: blocked, htmlType: 'submit', form: formId }}
        cancelButtonProps={{ disabled: saving }}
        closable={!saving}
        mask={{ closable: !saving }}
        keyboard={!saving}
        destroyOnHidden
      >
        {editor && (
          <ResourceEditForm
            key={editor.version}
            formId={formId}
            resource={resource}
            editingId={editor.id}
            initialValues={editor.values}
            treeModel={undefined}
            onSubmit={submit}
            active
            saving={saving}
          />
        )}
      </Modal>
    </section>
  )
}

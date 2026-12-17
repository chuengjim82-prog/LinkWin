import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  Button,
  Empty,
  Input,
  Modal,
  Pagination,
  Popconfirm,
  Select,
  Space,
  Spin,
  Table,
  Tooltip,
  message
} from 'antd'
import { DeleteOutlined, EditOutlined, InboxOutlined, PlusOutlined } from '@ant-design/icons'
import type { TableColumnsType } from 'antd'
import dayjs from 'dayjs'
import DataListLayout from '@/components/DataListLayout'
import { appLabel, type AppOption } from '@/components/appsUser'
import { appsInfoApi } from '@/api/entities'
import { useAppsUserLabels } from './useAppsUserLabels'
import IconGlyph from '@/components/icons/IconGlyph'
import type { Entity, FieldDef, ResourceDef, ResourcePageProps } from '@/resources/types'
import { FormValueError } from '@/resources/formValues'
import { useApp } from '@/store/AppContext'
import { treeLabel, type TreeRow } from './tree'
import { useDepartmentLabels } from './useDepartmentLabels'
import { useCrudInfoLabels } from './useCrudInfoLabels'
import { fieldText } from './fieldText'
import styles from './Crud.module.css'
import { useCrudRelationOptions } from './useCrudRelationOptions'
import { crudMenuTypeLabel } from './menuType'

import ResourceEditForm from './ResourceEditForm'
import { useResourceQuery } from './useResourceQuery'

export default function ResourceCrudPage<E extends Entity, F extends object, C, U>({
  resource,
  size,
  onSizeChange
}: {
  resource: ResourceDef<E, F, C, U>
} & ResourcePageProps) {
  const { refreshMenus, isCurrentSession } = useApp()
  const [searchKeyword, setSearchKeyword] = useState('')
  const [draftAppsId, setDraftAppsId] = useState<number>()
  const [apps, setApps] = useState<AppOption[]>([])
  const tableFields = resource.fields.filter((field) => field.table !== false)
  const tree = resource.tree
  if (tree)
    tableFields.sort(
      (a, b) => Number(b.name === tree.nameField) - Number(a.name === tree.nameField)
    )
  const columnWidth = (field: FieldDef<E, F>) =>
    field.name === resource.tree?.nameField ? 300 : field.name === 'id' ? 90 : 160
  const actionWidth = resource.tree ? 150 : 112
  const tableWidth = tableFields.reduce((width, field) => width + columnWidth(field), actionWidth)
  const {
    query,
    setQuery,
    setReloadVersion,
    expandedKeys,
    setExpandedKeys,
    locatedId,
    selectedId,
    setSelectedId,
    pendingLocateRef,
    total,
    items,
    treeModel,
    view,
    searchExpandedKeys,
    setSearchExpandedKeys,
    searching,
    request,
    loading,
    loadFailed,
    interactionBlocked,
    viewportRef,
    scrollbarRef,
    scrollWidth,
    isOverflowing
  } = useResourceQuery(resource, size, tableWidth)
  const appsUserLabel = useAppsUserLabels(
    items,
    resource.relations?.appsId,
    resource.relations?.userId
  )
  const departmentLabel = useDepartmentLabels(items, resource.relations?.departmentId)
  const crudInfoLabel = useCrudInfoLabels(items, resource.relations?.crudId)
  const roleOptions = useCrudRelationOptions(
    'crudRole',
    Boolean(resource.relations?.crudRoleId),
    items
  )
  const dataRoleOptions = useCrudRelationOptions(
    'dataRole',
    Boolean(resource.relations?.dataRoleId),
    items
  )
  const infoOptions = useCrudRelationOptions(
    'crudInfoId',
    Boolean(resource.relations?.crudInfoId),
    items
  )
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [formSession, setFormSession] = useState(0)
  const [formValues, setFormValues] = useState<F>(() => resource.toForm())
  const [deleteConfirmation, setDeleteConfirmation] = useState<{
    request: object
    id: number
  } | null>(null)
  const [deleting, setDeleting] = useState(false)
  const deletingRef = useRef(false)
  const queryButtonRef = useRef<HTMLButtonElement>(null)
  const mountedRef = useRef(false)
  const submittingRef = useRef(false)
  const actionStateRef = useRef({ blocked: true, open: false, formSession: 0 })
  const api = resource.api
  useEffect(() => {
    if (!resource.queryApps) return
    let cancelled = false
    appsInfoApi
      .page({ page: 1, size: 200 })
      .then((data) => {
        if (!cancelled) setApps(data.items)
      })
      .catch(() => {
        if (!cancelled) setApps([])
      })
    return () => {
      cancelled = true
    }
  }, [resource.queryApps])
  const deleteId = deleteConfirmation?.request === request ? deleteConfirmation.id : null
  const setDeleteId = (id: number | null) =>
    setDeleteConfirmation(id === null ? null : { request, id })
  const keywordId = `${resource.path}-keyword`
  const editFormId = `${resource.path}-edit-form`

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  useLayoutEffect(() => {
    // 弹出层退出动画和异步校验可能保留旧回调，操作前必须读取最新状态。
    actionStateRef.current = { blocked: interactionBlocked, open, formSession }
  }, [interactionBlocked, open, formSession])

  function highlight(value: string) {
    const needle = resource.tree ? query.keyword.trim().toLowerCase() : ''
    if (!needle) return value
    const parts = []
    let offset = 0
    const text = value.toLowerCase()
    for (let index = text.indexOf(needle); index !== -1; index = text.indexOf(needle, offset)) {
      parts.push(
        value.slice(offset, index),
        <mark key={index}>{value.slice(index, index + needle.length)}</mark>
      )
      offset = index + needle.length
    }
    parts.push(value.slice(offset))
    return parts
  }

  const columns: TableColumnsType<TreeRow<E>> = [
    ...tableFields.map((field) => ({
      title: field.label,
      key: field.name,
      width: columnWidth(field),
      ellipsis: true,
      render: (_value: unknown, node: TreeRow<E>) => {
        if (node.kind === 'group')
          return field.name === resource.tree?.nameField ? '层级异常' : null
        const row = node.record
        const value = field.read(row)
        if (field.name === resource.tree?.nameField)
          return (
            <span className={styles.treeName ?? ''}>
              <span className={styles.treeNameText ?? ''} title={treeLabel(row, resource.tree)}>
                {highlight(treeLabel(row, resource.tree))}
              </span>
              {Boolean(node.treeIssue) && (
                <Tooltip title={String(node.treeIssue)}>
                  <span className={styles.treeIssue ?? ''}>{String(node.treeIssue)}</span>
                </Tooltip>
              )}
            </span>
          )
        if (treeModel && field.name === 'parentId') {
          if (value === null || value === undefined || value === '' || Number(value) === 0)
            return ''
          // 从完整树查找上级，搜索后的展示范围不影响名称解析；缺失上级不能伪装成顶级。
          const parent = treeModel.byId.get(Number(value))
          const label = `${parent ? treeLabel(parent, treeModel.config) : '上级不存在'}（${fieldText(value)}）`
          return <span title={label}>{highlight(label)}</span>
        }
        if (field.formControl === 'crudRole')
          return roleOptions.label(resource.relations?.crudRoleId?.(row))
        if (field.formControl === 'dataRole')
          return dataRoleOptions.label(resource.relations?.dataRoleId?.(row))
        if (field.formControl === 'crudInfoId')
          return infoOptions.label(resource.relations?.crudInfoId?.(row))
        if (field.formControl === 'menuType') return crudMenuTypeLabel(value)
        if (field.kind === 'bool') return value ? '是' : '否'
        if (field.kind === 'icon')
          return <IconGlyph name={value == null ? undefined : fieldText(value)} />
        if (field.kind === 'date' && value)
          return dayjs(fieldText(value)).format('YYYY-MM-DD HH:mm')
        if (field.formControl === 'app')
          return appsUserLabel('appsId', resource.relations?.appsId?.(row))
        if (field.formControl === 'user')
          return appsUserLabel('userId', resource.relations?.userId?.(row))
        if (field.formControl === 'department')
          return departmentLabel(resource.relations?.departmentId?.(row))
        if (field.formControl === 'crudInfo' && resource.relations?.crudId)
          return crudInfoLabel(resource.relations.crudId(row))
        if (value === null || value === undefined || value === '') return ''
        return highlight(fieldText(value))
      }
    })),
    {
      title: '操作',
      key: 'actions',
      width: actionWidth,
      fixed: 'right',
      align: 'center',
      className: styles.actionColumn ?? '',
      render: (_value: unknown, node: TreeRow<E>) => {
        if (node.kind === 'group') return null
        const reason = resource.readOnlyReason?.(node.record)
        const blocked = interactionBlocked || Boolean(reason)
        const hasChildren = Boolean(treeModel?.children.get(Number(node.id))?.length)
        const deleteBlocked = blocked || hasChildren
        const childAfterEdit = resource.path === '/auth/crud-menus'
        const addChild = resource.tree && (
          <Tooltip title={node.treeIssue ? '请先修复层级异常' : '新增子级'}>
            <Button
              type="primary"
              data-action="create"
              size="small"
              icon={<PlusOutlined />}
              aria-label="新增子级"
              disabled={interactionBlocked || Boolean(node.treeIssue)}
              onClick={() => openCreate(node.record)}
            />
          </Tooltip>
        )
        return (
          <Space size={4}>
            {!childAfterEdit && addChild}
            <Tooltip title={reason ?? '编辑'}>
              <Button
                type="text"
                size="small"
                className={styles.editButton ?? ''}
                icon={<EditOutlined />}
                aria-label="编辑"
                disabled={blocked}
                onClick={() => openEdit(node.record)}
              />
            </Tooltip>
            {childAfterEdit && addChild}
            <Popconfirm
              title="确认删除？"
              disabled={deleteBlocked}
              open={!deleteBlocked && deleteId === Number(node.id)}
              onOpenChange={(nextOpen) => {
                if (!deletingRef.current)
                  setDeleteId(
                    nextOpen && !actionStateRef.current.blocked && !deleteBlocked
                      ? Number(node.id)
                      : null
                  )
              }}
              okButtonProps={{ loading: deleting }}
              cancelButtonProps={{ disabled: deleting }}
              onConfirm={() => {
                if (!deleteBlocked) void remove(Number(node.id))
              }}
            >
              <Tooltip
                title={
                  deleteId === Number(node.id)
                    ? null
                    : (reason ?? (hasChildren ? '存在子节点，请先移动或删除子节点' : '删除'))
                }
              >
                <Button
                  type="text"
                  size="small"
                  className={styles.deleteButton ?? ''}
                  icon={<DeleteOutlined />}
                  aria-label="删除"
                  disabled={deleteBlocked}
                  danger
                />
              </Tooltip>
            </Popconfirm>
          </Space>
        )
      }
    }
  ]

  function openCreate(parent?: E) {
    if (actionStateRef.current.blocked || !isCurrentSession()) return
    setEditingId(null)
    const initial = resource.toForm()
    const values = resource.tree && parent ? resource.tree.form.child(initial, parent) : initial
    setFormValues(values)
    setFormSession((current) => current + 1)
    setOpen(true)
  }

  function openEdit(row: E) {
    if (actionStateRef.current.blocked || !isCurrentSession()) return
    setEditingId(Number(row.id))
    setFormValues(resource.toForm(row))
    setFormSession((current) => current + 1)
    setOpen(true)
  }

  async function onSubmit(values: F) {
    const actionState = actionStateRef.current
    if (
      submittingRef.current ||
      !isCurrentSession() ||
      !mountedRef.current ||
      actionState.blocked ||
      !actionState.open ||
      actionState.formSession !== formSession
    )
      return
    submittingRef.current = true
    setSaving(true)
    try {
      let savedId = editingId
      if (editingId !== null) await api.update(editingId, resource.toUpdate(values))
      else savedId = await api.create(resource.toCreate(values))
      if (!isCurrentSession()) return
      // 全局刷新与本页生命周期分开；刷新请求失败不改变已成功的保存结果。
      if (resource.path === '/auth/crud-menus') refreshMenus()
      if (!mountedRef.current) return
      if (resource.tree) pendingLocateRef.current = savedId
      message.success('保存成功')
      setOpen(false)
      setReloadVersion((current) => current + 1)
    } catch (error: unknown) {
      if (error instanceof FormValueError) message.error(error.message)
      // 保留弹窗和输入内容，网络错误由请求拦截器提示。
    } finally {
      submittingRef.current = false
      if (mountedRef.current) setSaving(false)
    }
  }

  async function remove(id: number) {
    if (
      actionStateRef.current.blocked ||
      deletingRef.current ||
      !mountedRef.current ||
      !isCurrentSession()
    )
      return
    deletingRef.current = true
    setDeleting(true)
    try {
      await api.remove(id)
      if (!isCurrentSession()) return
      if (resource.path === '/auth/crud-menus') refreshMenus()
      if (!mountedRef.current) return
      message.success('删除成功')
      setReloadVersion((current) => current + 1)
    } catch {
      // 请求拦截器已提示失败，确认框可关闭后重新发起删除。
    } finally {
      deletingRef.current = false
      if (mountedRef.current) {
        setDeleting(false)
        setDeleteId(null)
      }
    }
  }

  const createButton = (
    <Button
      type="primary"
      data-action="create"
      icon={<PlusOutlined aria-hidden />}
      disabled={interactionBlocked}
      onClick={() => openCreate()}
    >
      {resource.tree ? '新增顶级' : '新增'}
    </Button>
  )
  return (
    <section className={styles.page ?? ''} aria-label={`${resource.title}管理`}>
      <DataListLayout
        loading={loading}
        interactionBlocked={interactionBlocked}
        focusReturnRef={queryButtonRef}
        filters={
          <form
            className={styles.searchBar ?? ''}
            onSubmit={(event) => {
              event.preventDefault()
              setQuery({ page: 1, keyword: searchKeyword, appsId: draftAppsId ?? null })
              setReloadVersion((current) => current + 1)
            }}
          >
            {resource.queryApps && (
              <Select
                className={styles.filterSelect ?? ''}
                allowClear
                placeholder="全部应用"
                aria-label="应用"
                value={draftAppsId}
                options={apps.map((app) => ({ value: app.id, label: appLabel(app) }))}
                onChange={(value) => {
                  const appsId = typeof value === 'number' ? value : null
                  setDraftAppsId(appsId ?? undefined)
                  setQuery((current) =>
                    current.appsId === appsId ? current : { ...current, page: 1, appsId }
                  )
                }}
              />
            )}
            <Input
              id={keywordId}
              className={styles.keywordInput ?? ''}
              aria-label="关键字"
              allowClear
              placeholder="请输入关键字"
              value={searchKeyword}
              onChange={(event) => setSearchKeyword(event.target.value)}
            />
            <div className={styles.searchActions ?? ''}>
              <Button ref={queryButtonRef} type="primary" data-action="query" htmlType="submit">
                查询
              </Button>
              <Button
                onClick={() => {
                  setSearchKeyword('')
                  setDraftAppsId(undefined)
                  setQuery({ page: 1, keyword: '', appsId: null })
                  setReloadVersion((current) => current + 1)
                }}
              >
                重置
              </Button>
              {!resource.tree && createButton}
            </div>
          </form>
        }
        toolbar={
          resource.tree ? (
            <Space wrap>
              {locatedId !== null && searching && !view?.visible.has(locatedId) && (
                <span role="status">
                  已保存记录不在当前搜索结果中
                  <Button
                    type="link"
                    onClick={() => {
                      setSearchKeyword('')
                      setDraftAppsId(undefined)
                      setQuery({ page: 1, keyword: '', appsId: null })
                    }}
                  >
                    清空搜索查看
                  </Button>
                </span>
              )}
              <Button
                disabled={interactionBlocked}
                onClick={() =>
                  (searching ? setSearchExpandedKeys : setExpandedKeys)(view?.expandable ?? [])
                }
              >
                全部展开
              </Button>
              <Button
                disabled={interactionBlocked}
                onClick={() => (searching ? setSearchExpandedKeys : setExpandedKeys)([])}
              >
                全部收起
              </Button>
              {createButton}
            </Space>
          ) : undefined
        }
        tableViewportRef={viewportRef}
        table={
          <Table<TreeRow<E>>
            className={styles.resultTable ?? ''}
            tableLayout="fixed"
            rowKey="id"
            size="medium"
            columns={columns}
            dataSource={
              view?.roots ??
              items.map((record): TreeRow<E> => ({ kind: 'record', id: record.id, record }))
            }
            rowClassName={(row) => (row.id === selectedId ? (styles.selectedRow ?? '') : '')}
            onRow={(row) => ({
              onClick: () => setSelectedId(row.id),
              'aria-selected': row.id === selectedId
            })}
            {...(resource.tree
              ? {
                  expandable: {
                    expandedRowKeys: searching ? searchExpandedKeys : expandedKeys,
                    onExpandedRowsChange: (keys) =>
                      (searching ? setSearchExpandedKeys : setExpandedKeys)([...keys]),
                    indentSize: 20
                  }
                }
              : {})}
            pagination={false}
            scroll={{ x: tableWidth }}
            sticky={{ offsetHeader: 0, getContainer: () => viewportRef.current ?? window }}
            locale={{
              emptyText: loadFailed ? null : (
                <Empty
                  image={<InboxOutlined className={styles.emptyImage} aria-hidden />}
                  description="暂无数据"
                />
              )
            }}
          />
        }
        horizontalScrollbar={
          <div
            ref={scrollbarRef}
            className={styles.horizontalScroll ?? ''}
            data-overflow={isOverflowing}
            role="region"
            aria-label="表格横向滚动"
            tabIndex={isOverflowing ? 0 : -1}
          >
            <div className={styles.horizontalScrollContent ?? ''} style={{ width: scrollWidth }} />
          </div>
        }
        pagination={
          resource.tree ? (
            <span role="status">
              {searching ? `匹配 ${view?.matches.size ?? 0} 项 / 共 ${total} 项` : `共 ${total} 项`}
            </span>
          ) : total > 0 ? (
            <Pagination
              size="small"
              current={query.page}
              pageSize={size}
              total={total}
              showSizeChanger
              showQuickJumper
              disabled={interactionBlocked}
              showTotal={(count, range) => `第 ${range[0]}–${range[1]} 条 / 总共 ${count} 条`}
              onChange={(nextPage, nextSize) => {
                if (actionStateRef.current.blocked) return
                onSizeChange(nextSize)
                setQuery((current) => ({ ...current, page: nextSize !== size ? 1 : nextPage }))
              }}
            />
          ) : null
        }
        loadingOverlay={
          loading ? (
            <div
              className={styles.loadingMask ?? ''}
              role="status"
              aria-live="polite"
              tabIndex={-1}
            >
              <Spin size="large" />
              <span>正在加载中</span>
            </div>
          ) : loadFailed ? (
            <div className={styles.failureMask ?? ''} role="alert">
              <span>数据加载失败，请重试</span>
              <Button onClick={() => setReloadVersion((current) => current + 1)}>重新加载</Button>
            </div>
          ) : null
        }
      />

      <Modal
        open={open}
        width={560}
        centered
        className={styles.editDialog ?? ''}
        classNames={{ container: styles.dialogContainer ?? '', body: styles.dialogBody ?? '' }}
        title={editingId ? `编辑${resource.title}` : `新增${resource.title}`}
        confirmLoading={saving}
        onCancel={() => {
          if (!submittingRef.current) setOpen(false)
        }}
        okButtonProps={{ disabled: interactionBlocked, htmlType: 'submit', form: editFormId }}
        cancelButtonProps={{ disabled: saving }}
        closable={!saving}
        mask={{ closable: !saving }}
        keyboard={!saving}
        destroyOnHidden
      >
        <ResourceEditForm
          key={formSession}
          formId={editFormId}
          resource={resource}
          editingId={editingId}
          initialValues={formValues}
          treeModel={treeModel}
          onSubmit={onSubmit}
          active={open}
          saving={saving}
        />
      </Modal>
    </section>
  )
}

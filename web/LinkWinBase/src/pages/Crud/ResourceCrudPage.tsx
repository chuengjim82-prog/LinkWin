import PageTabs from '@shared/components/PageTabs'
import { useEditGuard } from '@shared/hooks/useEditGuard'
import EditorDrawer from '@shared/components/EditorDrawer'
import dialog from '@shared/components/ResourceDialog.module.css'
import { featureTypes, resourceTypes } from './permissionTypes'
import { useFunctionAccess } from '@shared/useFunctionAccess'
import useLanguage from '@shared/i18n/useLanguage'
import MultiLangText from '@shared/components/MultiLangText'
import SearchBar from '@shared/components/SearchBar'
import ContinueAdding from '@shared/components/ContinueAdding'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Button, Empty, Modal, Tooltip, message } from 'antd'
import {
  InboxOutlined,
  KeyOutlined,
  MinusSquareOutlined,
  PlusOutlined,
  PlusSquareOutlined
} from '@ant-design/icons'
import DataList, { ListActions, type ListColumn } from '@shared/components/DataList'
import dayjs from 'dayjs'
import type { AppsInfoDto } from '@/types/Auth/AppsInfo'
import { appsInfoApi } from '@/api/Auth/AppsInfo'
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
import { canExpandMenu, hierarchyIssue, localizedMenuType } from './menuType'

import ResourceEditForm, { countResourceFormFields } from './ResourceEditForm'
import { useResourceQuery } from './useResourceQuery'

export default function ResourceCrudPage<E extends Entity, F extends object, C, U>({
  resource: definition,
  layout,
  presentation,
  extraColumns,
  mobileCard,
  initialCreate,
  size,
  onSizeChange
}: {
  layout?: {
    widths: Partial<Record<string, number>>
    cardTitle: string
    className: string | undefined
  }
  resource: ResourceDef<E, F, C, U>
  presentation?: {
    toolbarAction?: React.ReactNode
    actionWidth: number
    cell?: (row: E, field: string) => React.ReactNode
    treeName?: (row: E, label: React.ReactNode) => React.ReactNode
    actions: (
      row: E,
      defaults: React.ReactNode,
      blocked: boolean,
      reload: (id?: number) => void
    ) => React.ReactNode
  }
  extraColumns?: {
    key: string
    title: string
    width: number
    render: (row: E) => React.ReactNode
  }[]
  mobileCard?: (row: E, actions: React.ReactNode) => React.ReactNode
  initialCreate?: F | undefined
} & ResourcePageProps) {
  const { ui, actionName, reference, langCode } = useLanguage()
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
  const { refreshMenus, isCurrentSession } = useApp()
  const [apps, setApps] = useState<Pick<AppsInfoDto, 'id' | 'names' | 'appsName' | 'appsCode'>[]>(
    []
  )
  const tableFields = resource.fields.filter((field) => field.table !== false)
  const tree = resource.tree
  if (tree)
    tableFields.sort(
      (a, b) => Number(b.name === tree.nameField) - Number(a.name === tree.nameField)
    )
  const columnWidth = (field: FieldDef<E, F>) =>
    field.name === resource.tree?.nameField ? 300 : field.name === 'id' ? 90 : 160
  const actionWidth =
    presentation?.actionWidth ?? (resource.tree || resource.path === '/auth/apps-info' ? 150 : 112)
  const {
    query,
    setQuery,
    setReloadVersion,
    mergeSavedRow,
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
    viewportRef
  } = useResourceQuery(resource, size)
  const [searchKeyword, setSearchKeyword] = useState(query.keyword)
  const isMenu = resource.path === '/auth/apps-menu'
  const isRole = resource.path === '/auth/crud-role' || resource.path === '/auth/data-role'
  const showAppNameOnly = resource.queryApps
  const appsUserLabel = useAppsUserLabels(
    items,
    showAppNameOnly ? undefined : resource.relations?.appsId,
    resource.relations?.userId
  )
  const departmentLabel = useDepartmentLabels(items, resource.relations?.departmentId)
  const crudInfoLabel = useCrudInfoLabels(items, resource.relations?.crudId, request)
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
  const dataInfoOptions = useCrudRelationOptions(
    'dataInfoId',
    Boolean(resource.relations?.dataInfoId),
    items
  )
  const infoOptions = useCrudRelationOptions(
    'crudInfoId',
    Boolean(resource.relations?.crudInfoId),
    items
  )
  const [open, setOpen] = useState(!!initialCreate)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [keepAdding, setKeepAdding] = useState(false)
  const [formSession, setFormSession] = useState(0)
  const [formValues, setFormValues] = useState<F>(() => initialCreate ?? resource.toForm())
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
  const childAfterEdit = isMenu || isRole
  const textAddChild = childAfterEdit || resource.path === '/auth/crud-info'
  const drawerEditor = isMenu || resource.path === '/auth/user' || isRole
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

  function renderField(field: FieldDef<E, F>, node: TreeRow<E>) {
    if (node.kind === 'group')
      return field.name === resource.tree?.nameField ? ui('Table.TreeIssue') : null
    const row = node.record
    const override = presentation?.cell?.(row, field.name)
    if (override !== undefined) return override
    const value = field.read(row)
    if (field.kind === 'multiLang' && field.name !== resource.tree?.nameField) {
      const names: Record<string, string> = {}
      if (value && typeof value === 'object')
        for (const [code, text] of Object.entries(value))
          if (typeof text === 'string') names[code] = text
      return <MultiLangText mode="subtitle" value={names} />
    }
    if (field.formControl === 'language')
      return resource.relations?.languageName?.(row) || reference.text('User.System')
    if (field.name === resource.tree?.nameField) {
      const name = treeLabel(row, resource.tree)
      const label = highlight(name)
      const issue =
        node.treeIssue && pageText ? hierarchyIssue(node.treeIssue, reference.text) : node.treeIssue
      return (
        <span className={styles.treeName ?? ''}>
          <span className={styles.treeNameText ?? ''} title={name}>
            {presentation?.treeName?.(row, label) ?? label}
          </span>
          {issue && (
            <Tooltip title={issue}>
              <span className={styles.treeIssue ?? ''}>{issue}</span>
            </Tooltip>
          )}
        </span>
      )
    }
    if (treeModel && field.name === 'parentId') {
      if (value === null || value === undefined || value === '' || Number(value) === 0) return ''
      // 从完整树查找上级，搜索后的展示范围不影响名称解析；缺失上级不能伪装成顶级。
      const parent = treeModel.byId.get(Number(value))
      const name = parent
        ? treeLabel(parent, treeModel.config)
        : reference.text('AppsMenu.ParentMissing')
      const label = isMenu ? name : `${name}（${fieldText(value)}）`
      return <span title={label}>{highlight(label)}</span>
    }
    if (field.formControl === 'crudRole')
      return roleOptions.label(resource.relations?.crudRoleId?.(row))
    if (field.formControl === 'dataRole')
      return dataRoleOptions.label(resource.relations?.dataRoleId?.(row))
    if (field.formControl === 'dataInfoId')
      return dataInfoOptions.label(resource.relations?.dataInfoId?.(row), 'name')
    if (field.formControl === 'crudType')
      return (
        featureTypes(reference.text).find((option) => option.value === value)?.label ??
        fieldText(value)
      )
    if (field.formControl === 'crudInfoId')
      return infoOptions.label(resource.relations?.crudInfoId?.(row))
    if (field.formControl === 'dataType')
      return resourceTypes(reference.text).find((option) => option.value === value)?.label ?? '—'
    if (field.formControl === 'menuType') return localizedMenuType(value, reference.text)
    if (
      isMenu &&
      field.name === 'isExpand' &&
      !canExpandMenu(row, !!treeModel?.children.get(row.id)?.length)
    )
      return '—'
    if (field.kind === 'bool') return value ? ui('Form.Yes') : ui('Form.No')
    if (field.kind === 'icon')
      return <IconGlyph name={value == null ? undefined : fieldText(value)} />
    if (field.kind === 'date' && value) return dayjs(fieldText(value)).format('YYYY-MM-DD HH:mm')
    if (showAppNameOnly && field.formControl === 'app') {
      const app = apps.find((item) => item.id === value)
      return app?.names?.[langCode]?.trim() || app?.appsName?.trim() || app?.appsCode || '—'
    }
    if (field.formControl === 'app')
      return appsUserLabel('appsId', resource.relations?.appsId?.(row))
    if (field.formControl === 'user')
      return appsUserLabel('userId', resource.relations?.userId?.(row))
    if (field.formControl === 'department')
      return departmentLabel(resource.relations?.departmentId?.(row))
    if (field.formControl === 'crudInfo' && resource.relations?.crudId)
      return crudInfoLabel(resource.relations.crudId(row), isMenu)
    if (value === null || value === undefined || value === '') return ''
    return highlight(fieldText(value))
  }
  function actions(node: TreeRow<E>) {
    if (node.kind === 'group') return null
    const reason = resource.readOnlyReason?.(node.record)
    const blocked = interactionBlocked || Boolean(reason)
    const hasChildren = Boolean(treeModel?.children.get(Number(node.id))?.length)
    const deleteBlocked = blocked || hasChildren
    const addChild = can('create') &&
      resource.tree &&
      (resource.tree.canParent?.(node.record) ?? true) && (
        <Tooltip title={node.treeIssue ? ui('Message.FixTree') : ui('Button.AddChild')}>
          <Button
            type={textAddChild ? 'text' : 'primary'}
            className={isRole ? (styles.roleAddChild ?? '') : ''}
            data-action="create"
            size="small"
            icon={<PlusOutlined />}
            aria-label={ui('Button.AddChild')}
            disabled={interactionBlocked || Boolean(node.treeIssue)}
            onClick={() => openCreate(node.record)}
          />
        </Tooltip>
      )
    const defaults = (
      <ListActions
        edit={() => openEdit(node.record)}
        disabled={blocked}
        beforeEdit={
          resource.path === '/auth/apps-info' ? (
            <Tooltip title={reference.text('AppsInfo.Authorize')}>
              <Button
                type="text"
                size="small"
                className={styles.authorizeLink ?? ''}
                aria-label={reference.text('AppsInfo.Authorize')}
                href={'#/auth/app-access?app=' + node.id}
                icon={<KeyOutlined />}
              />
            </Tooltip>
          ) : (
            !childAfterEdit && addChild
          )
        }
        afterEdit={childAfterEdit && addChild}
        editHint={reason ?? ui('Button.Edit')}
        deleteHint={
          deleteId === Number(node.id)
            ? null
            : (reason ?? (hasChildren ? ui('Message.RemoveChildren') : ui('Button.Delete')))
        }
        confirm={{
          disabled: deleteBlocked,
          open: !deleteBlocked && deleteId === Number(node.id),
          onOpenChange: (nextOpen) => {
            if (!deletingRef.current)
              setDeleteId(
                nextOpen && !actionStateRef.current.blocked && !deleteBlocked
                  ? Number(node.id)
                  : null
              )
          },
          okButtonProps: { loading: deleting },
          cancelButtonProps: { disabled: deleting },
          onConfirm: () => {
            if (!deleteBlocked) void remove(Number(node.id))
          }
        }}
      />
    )
    if (!presentation) return defaults
    return presentation.actions(node.record, defaults, blocked || !!node.treeIssue, (id) => {
      if (!mountedRef.current || !isCurrentSession()) return
      pendingLocateRef.current = id ?? null
      setReloadVersion((current) => current + 1)
    })
  }
  const rows: TreeRow<E>[] =
    view?.roots ?? items.map((record) => ({ kind: 'record', id: record.id, record }))
  const columns: ListColumn<TreeRow<E>>[] = tableFields.map((field) => ({
    key: field.name,
    title: isMenu && field.name === 'isExpand' ? ui('Form.Expand') : field.label,
    width: layout?.widths[field.name] ?? columnWidth(field),
    render: (node: TreeRow<E>) => renderField(field, node)
  }))
  if (isRole) {
    const idIndex = columns.findIndex((column) => column.key === 'id')
    if (idIndex > 0) columns.unshift(...columns.splice(idIndex, 1))
  }

  if (extraColumns)
    columns.splice(
      3,
      0,
      ...extraColumns.map((col) => ({
        ...col,
        render: (node: TreeRow<E>) => (node.kind === 'record' ? col.render(node.record) : null)
      }))
    )
  function newForm() {
    return query.appsId != null && resource.createForApp
      ? resource.createForApp(query.appsId)
      : resource.toForm()
  }
  function openCreate(parent?: E) {
    if (actionStateRef.current.blocked || !isCurrentSession()) return
    setEditingId(null)
    const initial = newForm()
    const values = resource.tree && parent ? resource.tree.form.child(initial, parent) : initial
    setFormValues(values)
    setFormSession((current) => current + 1)
    setKeepAdding(false)
    setOpen(true)
  }

  function openEdit(row: E) {
    if (actionStateRef.current.blocked || !isCurrentSession()) return
    setEditingId(Number(row.id))
    setFormValues(resource.toForm(row))
    setFormSession((current) => current + 1)
    setKeepAdding(false)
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
      // 导航树由服务端按当前账号权限生成，独立于管理列表同步。
      if (isMenu) refreshMenus()
      if (!mountedRef.current) return
      const saved =
        tree?.loadSaved && savedId !== null ? await tree.loadSaved(savedId).catch(() => null) : null
      if (!mountedRef.current || !isCurrentSession()) return
      if (saved && saved.id === savedId) {
        mergeSavedRow(saved)
      } else {
        // 写入已经成功，详情不可用时回退到原有列表同步，避免重复提交。
        if (tree) pendingLocateRef.current = savedId
        setReloadVersion((current) => current + 1)
      }
      guard.clear()
      message.success(ui('Message.Saved'))
      if (keepAdding) {
        if (editingId !== null) setFormValues(newForm())
        setEditingId(null)
        setFormSession((current) => current + 1)
      } else setOpen(false)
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
      if (isMenu) refreshMenus()
      if (!mountedRef.current) return
      message.success(ui('Message.Deleted'))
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

  const twoColumnForm = !drawerEditor && countResourceFormFields(resource) > 6
  const editorTitle = actionName(ui(editingId ? 'Button.Edit' : 'Button.Create'), resource.title)
  const guard = useEditGuard(() => setOpen(false), formSession)
  const closeEditor = () => {
    if (!submittingRef.current) guard.cancel()
  }
  const editForm = (
    <ResourceEditForm
      layout={
        drawerEditor
          ? 'drawer'
          : resource.fields.some((field) => field.kind === 'multiLang')
            ? 'vertical'
            : 'horizontal'
      }
      twoColumn={twoColumnForm}
      key={formSession}
      onEdited={guard.mark}
      formId={editFormId}
      resource={resource}
      editingId={editingId}
      initialValues={formValues}
      treeModel={treeModel}
      onSubmit={onSubmit}
      active={open}
      saving={saving}
    />
  )

  const createButton = can('create') && (
    <Button
      type="primary"
      data-action="create"
      icon={<PlusOutlined aria-hidden />}
      disabled={interactionBlocked}
      onClick={() => openCreate()}
    >
      {resource.tree ? ui('Button.AddRoot') : ui('Button.Create')}
    </Button>
  )
  const locationNotice = locatedId !== null && searching && !view?.visible.has(locatedId) && (
    <span role="status">
      {ui('Message.NotVisible')}
      <Button
        type="link"
        onClick={() => {
          setSearchKeyword('')
          setQuery({ page: 1, keyword: '', appsId: null })
        }}
      >
        {ui('Button.ClearSearch')}
      </Button>
    </span>
  )
  const expanded = searching ? searchExpandedKeys : expandedKeys
  const setExpanded = searching ? setSearchExpandedKeys : setExpandedKeys
  const expandable = view?.expandable ?? []
  function treeButton(expand: boolean) {
    const label = ui(expand ? 'Button.ExpandAll' : 'Button.CollapseAll')
    const Icon = expand ? PlusSquareOutlined : MinusSquareOutlined
    return (
      <Tooltip title={label}>
        <Button
          disabled={interactionBlocked || (isMenu && !expandable.length)}
          aria-label={label}
          icon={<Icon aria-hidden />}
          onClick={() => setExpanded(expand ? expandable : [])}
        />
      </Tooltip>
    )
  }
  function treeActions() {
    if (!tree) return null
    if (isMenu) {
      const open = new Set(expanded)
      return treeButton(!expandable.length || expandable.some((key) => !open.has(key)))
    }
    return (
      <>
        {treeButton(true)}
        {treeButton(false)}
      </>
    )
  }
  return (
    <section
      className={layout?.className ?? styles.page}
      aria-label={pageText?.manage ?? ui('Form.Manage', { name: resource.title })}
    >
      {resource.queryApps && (
        <PageTabs
          aria-label={ui('Form.App')}
          activeKey={String(query.appsId ?? 'all')}
          items={[
            { key: 'all', label: ui('Form.AllApps') },
            ...apps.map((app) => ({
              key: String(app.id),
              label:
                app.names?.[langCode]?.trim() ||
                app.appsName?.trim() ||
                app.appsCode ||
                String(app.id)
            }))
          ]}
          onChange={(key) =>
            setQuery((current) => ({
              ...current,
              page: 1,
              appsId: key === 'all' ? null : Number(key)
            }))
          }
        />
      )}
      <DataList<TreeRow<E>>
        resourceKey={resource.path}
        stickyHeader
        loading={loading}
        interactionBlocked={interactionBlocked}
        focusReturnRef={queryButtonRef}
        filters={
          <SearchBar
            value={searchKeyword}
            onChange={setSearchKeyword}
            queryRef={queryButtonRef}
            inputId={keywordId}
            onSearch={() => {
              setQuery((current) => ({ ...current, page: 1, keyword: searchKeyword }))
              setReloadVersion((current) => current + 1)
            }}
            onReset={() => {
              setQuery({ page: 1, keyword: '', appsId: null })
              setReloadVersion((current) => current + 1)
            }}
            wrap={Boolean(tree)}
            actions={
              <>
                {treeActions()}
                {presentation?.toolbarAction}
                {createButton}
              </>
            }
          />
        }
        toolbar={tree && locationNotice ? locationNotice : undefined}
        tableViewportRef={viewportRef}
        dataSource={rows}
        columns={columns}
        {...(layout && { cardTitle: layout.cardTitle })}
        cardContent={
          mobileCard
            ? (node, buttons) => (node.kind === 'record' ? mobileCard(node.record, buttons) : null)
            : undefined
        }
        actions={actions}
        actionWidth={actionWidth}
        selectedId={selectedId}
        onSelect={setSelectedId}
        tree={
          tree
            ? {
                expanded,
                ...(isRole && { expandColumnKey: tree.nameField }),
                expand: setExpanded,
                children: (node) => node.children,
                groupTitle: (node) => (node.kind === 'group' ? ui('Table.TreeIssue') : undefined)
              }
            : undefined
        }
        empty={
          <Empty
            image={<InboxOutlined className={styles.emptyImage} aria-hidden />}
            description={ui('Button.Empty')}
          />
        }
        summary={
          tree ? (
            <span role="status">
              {searching
                ? ui('Table.Matches', { matches: view?.matches.size ?? 0, count: total })
                : ui('Table.Items', { count: total })}
            </span>
          ) : undefined
        }
        page={
          tree
            ? undefined
            : {
                current: query.page,
                size,
                total,
                onChange: (page, nextSize) => {
                  if (actionStateRef.current.blocked) return
                  onSizeChange(nextSize)
                  setQuery((current) => ({ ...current, page }))
                }
              }
        }
        error={loadFailed ? ui('Message.LoadRetry') : ''}
        retry={() => setReloadVersion((current) => current + 1)}
      />

      {drawerEditor ? (
        open && (
          <EditorDrawer
            mobileDrawer
            title={editorTitle}
            onCancel={closeEditor}
            saving={saving}
            submit={
              <Button
                type="primary"
                htmlType="submit"
                form={editFormId}
                loading={saving}
                disabled={interactionBlocked}
              >
                {ui('Button.Save')}
              </Button>
            }
            footerStart={
              editingId === null && (
                <ContinueAdding checked={keepAdding} onChange={setKeepAdding} disabled={saving} />
              )
            }
          >
            {editForm}
          </EditorDrawer>
        )
      ) : (
        <Modal
          open={open}
          width={twoColumnForm ? 680 : 560}
          centered
          className={dialog.dialog ?? ''}
          classNames={{ container: dialog.container ?? '', body: dialog.body ?? '' }}
          title={editorTitle}
          okText={ui('Button.Confirm')}
          cancelText={ui('Button.Cancel')}
          confirmLoading={saving}
          footer={(buttons) => (
            <ContinueAdding checked={keepAdding} onChange={setKeepAdding} disabled={saving}>
              {buttons}
            </ContinueAdding>
          )}
          onCancel={closeEditor}
          okButtonProps={{
            'aria-keyshortcuts': 'Control+S Meta+S',
            disabled: interactionBlocked,
            htmlType: 'submit',
            form: editFormId
          }}
          cancelButtonProps={{ disabled: saving }}
          closable={!saving}
          mask={{ closable: !saving }}
          keyboard={!saving}
          destroyOnHidden
        >
          {editForm}
        </Modal>
      )}
    </section>
  )
}

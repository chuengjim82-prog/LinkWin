import { useQueryButtonProps } from '@shared/components/QueryButton'
import { useFunctionAccess } from '@shared/useFunctionAccess'
import { useEffect, useState, useRef } from 'react'
import { usePageSize } from '@shared/hooks/useListPreferences'
import { Button, Checkbox, Input, Modal, Popconfirm, Select, Tag, Tree } from 'antd'
import { PlusOutlined, ApartmentOutlined } from '@ant-design/icons'
import useLanguage from '@shared/i18n/useLanguage'
import DataList, { type ListColumn } from '@shared/components/DataList'
import { loadDirectory, removeRecord } from '@/api/Auth/Organization'
import { usePageTitle } from '@/branding'
import type { Department, Directory, Employee } from '@/types/Auth/Organization'
import { descendants, levels, type Target, type OrgText } from './model'
import Editor from './Editor'
import styles from './index.module.css'

const empty: Directory = { employees: [], departments: [], users: [], companies: [] }
type Node = { key: number; title: React.ReactNode; children: Node[] }
function departmentTree(data: Directory, query: string, text: OrgText) {
  const counts = new Map<number, number>()
  for (const emp of data.employees)
    for (const a of emp.assignments)
      if (a.effective) counts.set(a.deptId, (counts.get(a.deptId) ?? 0) + 1)
  const byParent = new Map<number, Department[]>()
  for (const d of data.departments)
    byParent.set(d.parentId, [...(byParent.get(d.parentId) ?? []), d])
  function branch(parent: number): Node[] {
    return (byParent.get(parent) ?? []).flatMap((d) => {
      const children = branch(d.id)
      if (
        !children.length &&
        !(d.deptCode + ' ' + d.displayName).toLowerCase().includes(query.trim().toLowerCase())
      )
        return []
      return [
        {
          key: d.id,
          children,
          title: (
            <span className={styles.label}>
              {d.displayName}
              {!d.isActived && text('Department.Inactive')}
              <small>{counts.get(d.id) ?? 0}</small>
            </span>
          )
        }
      ]
    })
  }
  return branch(0)
}
export default function Organization({
  departments,
  columns,
  card,
  cardClass
}: {
  departments: boolean
  columns: (data: Directory, scope: Set<number> | null, text: OrgText) => ListColumn<Employee>[]
  card: (
    e: Employee,
    actions: React.ReactNode,
    data: Directory,
    scope: Set<number> | null,
    text: OrgText
  ) => React.ReactNode
  cardClass: string
}) {
  const {
    langCode,
    ui,
    reference: { text }
  } = useLanguage()
  const can = useFunctionAccess()
  usePageTitle(departments ? text('Department.Title') : text('Employee.Title'))

  const queryButton = useQueryButtonProps()
  const [data, setData] = useState(empty)
  const [busy, setBusy] = useState(true)
  const [failed, setFailed] = useState(false)
  const [revision, setRevision] = useState(0)
  const [selected, setSelected] = useState(0)
  const [sub, setSub] = useState(true)
  const [query, setQuery] = useState('')
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const resourceKey = departments ? '/auth/department' : '/auth/employee'
  const [size, setSize] = usePageSize(resourceKey)
  const [target, setTarget] = useState<Target>()
  const [adding, setAdding] = useState(false)
  const pending = useRef(false)
  const refresh = () => {
    setBusy(true)
    setFailed(false)
    setRevision((n) => n + 1)
  }
  useEffect(() => {
    const controller = new AbortController()
    loadDirectory(controller.signal, departments ? 'departments' : 'employees')
      .then((result) => {
        if (!controller.signal.aborted) setData(result)
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false)
      })
    return () => controller.abort()
  }, [revision, langCode, departments])
  const dept = departments
    ? (data.departments.find((d) => d.id === selected) ?? data.departments[0])
    : undefined
  const scope = dept ? (sub ? descendants(data.departments, dept.id) : new Set([dept.id])) : null
  const current = data.employees.filter(
    (e) => !departments || e.assignments.some((a) => a.effective && scope?.has(a.deptId))
  )
  const filtered = current.filter((e) =>
    [e.empCode, e.empName, e.nameEn, e.phone, e.email].some((s) =>
      s.toLowerCase().includes(keyword.toLowerCase().trim())
    )
  )
  const actual = Math.min(page, Math.max(1, Math.ceil(filtered.length / size)))
  const unavailable = busy || failed
  function newDepartment(parent: number) {
    setTarget({ kind: 'department', parent })
  }
  function edit(row: Employee) {
    setTarget({ kind: 'employee', row, addTo: 0 })
  }
  async function remove(row: Employee | Department) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    try {
      await removeRecord('empCode' in row ? 'employees' : 'departments', row.id, row.version)
      if ('deptCode' in row) setSelected(row.parentId)
      refresh()
    } catch {
      setBusy(false)
    } finally {
      pending.current = false
    }
  }
  function saved(id: number, keep: boolean) {
    if (target?.kind === 'department' && !keep) {
      setSelected(id)
      setPage(1)
    }
    if (!keep) setTarget(undefined)
    refresh()
  }
  const director = data.employees.find(
    (e) =>
      e.id === dept?.directorId && e.assignments.some((a) => a.effective && a.deptId === dept?.id)
  )
  return (
    <div className={styles.page}>
      {departments && (
        <aside className={styles.tree}>
          <div className={styles.heading}>
            <span>
              <ApartmentOutlined /> {text('Department.Title')}
            </span>
            <Button
              size="small"
              icon={<PlusOutlined />}
              disabled={unavailable || !can('create')}
              onClick={() => newDepartment(0)}
            >
              {text('Department.AddRoot')}
            </Button>
          </div>
          <Input.Search
            enterButton={<Button {...queryButton} />}
            placeholder={text('Department.Search')}
            value={query}
            allowClear
            onChange={(e) => setQuery(e.target.value)}
          />
          <Tree
            key={query || data.departments.length}
            blockNode
            defaultExpandAll
            treeData={departmentTree(data, query, text)}
            selectedKeys={dept ? [dept.id] : []}
            onSelect={(keys) => {
              if (typeof keys[0] === 'number') {
                setSelected(keys[0])
                setPage(1)
              }
            }}
          />
        </aside>
      )}
      <section
        className={styles.panel}
        aria-label={text(departments ? 'Department.Title' : 'Employee.Title')}
      >
        {dept && (
          <div className={styles.header}>
            <div>
              <h3>
                {dept.displayName} <Tag>{levels(text)[dept.deptType - 1]}</Tag>
              </h3>
              <div className={styles.info}>
                <span>{dept.deptCode}</span>
                <span>
                  {text('Department.DirectorName', {
                    name: director?.empName ?? text('Department.Unassigned')
                  })}
                </span>
                <span>{text('Department.Count', { count: current.length })}</span>
              </div>
            </div>
            <div className={styles.tools}>
              <Checkbox
                checked={sub}
                onChange={(e) => {
                  setSub(e.target.checked)
                  setPage(1)
                }}
              >
                {text('Department.Include')}
              </Checkbox>
              <Button
                size="small"
                disabled={unavailable || !can('edit')}
                onClick={() => setTarget({ kind: 'department', row: dept, parent: dept.parentId })}
              >
                {text('Department.Edit')}
              </Button>
              <Button
                size="small"
                disabled={unavailable || !can('create')}
                onClick={() => newDepartment(dept.id)}
              >
                {text('Department.Child')}
              </Button>
              <Popconfirm
                okText={ui('Button.Confirm')}
                cancelText={ui('Button.Cancel')}
                title={text('Department.Delete')}
                onConfirm={() => void remove(dept)}
              >
                <Button size="small" disabled={unavailable || !can('delete')} danger>
                  {ui('Button.Delete')}
                </Button>
              </Popconfirm>
              <Button
                size="small"
                type="primary"
                disabled={unavailable || !dept.isActived}
                onClick={() => setAdding(true)}
              >
                {text('Department.AddExisting')}
              </Button>
            </div>
          </div>
        )}
        <DataList<Employee>
          resourceKey={resourceKey}
          loading={busy}
          error={failed ? text('Department.LoadFailed') : null}
          retry={refresh}
          onSearch={(value, source) => {
            if (source === 'manual') refresh()
            setKeyword(value)
            setPage(1)
          }}
          searchLabel={text('Employee.Search')}
          onCreate={() => setTarget({ kind: 'employee', addTo: dept?.id ?? 0 })}
          createDisabled={unavailable || (departments && !dept?.isActived)}
          onEdit={edit}
          onDelete={(row) => remove(row)}
          actions={
            departments
              ? (row) => (
                  <Button type="link" size="small" disabled={unavailable} onClick={() => edit(row)}>
                    {text('Department.EditAssignment')}
                  </Button>
                )
              : undefined
          }
          actionWidth={departments && !langCode.startsWith('zh') ? 155 : 112}
          columns={columns(data, scope, text)}
          cardContent={(e, actions) => card(e, actions, data, scope, text)}
          cardClassName={cardClass}
          cardLabel={(e) => e.empName}
          dataSource={filtered.slice((actual - 1) * size, actual * size)}
          page={{
            current: actual,
            size,
            total: filtered.length,
            onChange: (p, s) => {
              setPage(p)
              setSize(s)
            }
          }}
          empty={departments && !dept ? text('Department.Empty') : undefined}
        />
      </section>
      {adding && dept && (
        <Modal
          open
          centered
          title={text('Department.AddExisting') + ' · ' + dept.displayName}
          footer={null}
          onCancel={() => setAdding(false)}
        >
          <Select<number>
            className={styles.full ?? ''}
            showSearch={{ optionFilterProp: 'label' }}
            placeholder={text('Department.PickEmployee')}
            options={data.employees
              .filter((e) => !e.assignments.some((a) => a.deptId === dept.id && a.effective))
              .map((e) => ({ label: e.empName + ' · ' + e.empCode, value: e.id }))}
            onChange={(id) => {
              const row = data.employees.find((e) => e.id === id)
              if (row) {
                setAdding(false)
                setTarget({ kind: 'employee', row, addTo: dept.id })
              }
            }}
          />
        </Modal>
      )}
      {target && (
        <Editor target={target} data={data} onClose={() => setTarget(undefined)} onSaved={saved} />
      )}
    </div>
  )
}

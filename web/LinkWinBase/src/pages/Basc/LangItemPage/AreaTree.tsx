import useLanguageAdmin from '@/components/Language/useLanguageAdmin'
import { useState, type Key } from 'react'
import { Button, Input, Tree, Popconfirm, Tooltip } from 'antd'
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  PlusSquareOutlined,
  MinusSquareOutlined
} from '@ant-design/icons'
import type { DataNode } from 'antd/es/tree'
import type { LangAreaType, LanguageCatalog, LangArea } from '@/types/Basc/LanguageAdmin'
import styles from './index.module.css'

type Props = {
  catalog: LanguageCatalog
  filter: LangAreaType | undefined
  selected: number
  app: number | undefined
  select: (id: number) => void
  edit: (row: LangArea) => void
  remove: (id: number) => Promise<void>
}

export default function AreaTree({ catalog, selected, select, edit, remove, app, filter }: Props) {
  const { ui, text, areaTypes, applicationName } = useLanguageAdmin()
  const appNames = new Map(catalog.apps.map((a) => [a.id, applicationName(a)]))
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState<Key[]>([])
  const [searchExpanded, setSearchExpanded] = useState<Key[]>()
  const term = search.trim().toLowerCase()
  const expandable: Key[] = []
  const children = new Map<string, LangArea[]>()
  for (const a of catalog.areas) {
    const key = a.appsId + '/' + a.areaType + '/' + a.parentId
    const group = children.get(key) ?? []
    group.push(a)
    children.set(key, group)
  }
  function node(
    appsId: number,
    id: number,
    title: string,
    type?: LangAreaType,
    area?: LangArea
  ): DataNode[] {
    const key = id || 'app-' + appsId + '-' + (type ?? 'root')
    const nested = type
      ? (children.get(appsId + '/' + type + '/' + id) ?? []).flatMap((child) =>
          node(appsId, child.id, child.areaName, type, child)
        )
      : areaTypes
          .filter((t) => !filter || t.value === filter)
          .flatMap((t) => node(appsId, 0, t.label, t.value))
    if (
      term &&
      !nested.length &&
      !(title + ' ' + (area?.areaCode ?? '')).toLowerCase().includes(term)
    )
      return []
    if (nested.length) expandable.push(key)
    function add() {
      edit({
        id: 0,
        appsId,
        areaType: type ?? filter ?? 1,
        parentId: id,
        areaName: '',
        areaCode: '',
        sortIndex: 0
      })
    }
    return [
      {
        key,
        selectable: !!id,
        children: nested,
        title: (
          <div className={styles.node}>
            <span title={title}>{title}</span>
            <div onClick={(e) => e.stopPropagation()}>
              {type && (
                <Tooltip title={id ? text('LangArea.AddChild') : text('LangArea.AddRoot')}>
                  <Button
                    type="text"
                    size="small"
                    aria-label={
                      area
                        ? text('LangArea.AddUnder', { name: title })
                        : text('LangArea.AddInType', {
                            app: appNames.get(appsId) ?? '',
                            type: title
                          })
                    }
                    icon={<PlusOutlined />}
                    onClick={add}
                  />
                </Tooltip>
              )}
              {area && (
                <>
                  <Button
                    type="text"
                    size="small"
                    aria-label={text('LangArea.EditNamed', { name: title })}
                    icon={<EditOutlined />}
                    onClick={() => edit(area)}
                  />
                  <Popconfirm
                    okText={ui('Button.Confirm')}
                    cancelText={ui('Button.Cancel')}
                    title={text('LangArea.DeleteConfirm', { name: title })}
                    onConfirm={() => void remove(id).catch(() => undefined)}
                  >
                    <Button
                      danger
                      type="text"
                      size="small"
                      aria-label={text('LangArea.DeleteNamed', { name: title })}
                      icon={<DeleteOutlined />}
                    />
                  </Popconfirm>
                </>
              )}
            </div>
          </div>
        )
      }
    ]
  }
  const tree = catalog.apps
    .filter((a) => app === undefined || a.id === app)
    .flatMap((a) => node(a.id, 0, applicationName(a)))
  const expandedKeys = term ? (searchExpanded ?? expandable) : expanded
  const setExpandedKeys = term ? setSearchExpanded : setExpanded
  const open = new Set(expandedKeys)
  const expand = !expandable.length || expandable.some((key) => !open.has(key))
  const label = ui(expand ? 'Button.ExpandAll' : 'Button.CollapseAll')
  const Icon = expand ? PlusSquareOutlined : MinusSquareOutlined
  return (
    <aside className={styles.tree}>
      <div className={styles.treeSearch}>
        <Input
          allowClear
          aria-label={text('LangArea.Search')}
          placeholder={ui('Form.ModuleSearch')}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setSearchExpanded(undefined)
          }}
        />
        <Tooltip title={label}>
          <Button
            aria-label={label}
            icon={<Icon aria-hidden />}
            disabled={!expandable.length}
            onClick={() => setExpandedKeys(expand ? expandable : [])}
          />
        </Tooltip>
      </div>
      <div className={styles.treeNodes}>
        <Tree
          blockNode
          showLine={{ showLeafIcon: false }}
          treeData={tree}
          selectedKeys={[selected]}
          expandedKeys={expandedKeys}
          onExpand={setExpandedKeys}
          onSelect={(_, info) => {
            if (typeof info.node.key === 'number') select(info.node.key)
          }}
        />
        {!tree.length && <span>{text('LangArea.NoMatch')}</span>}
      </div>
    </aside>
  )
}

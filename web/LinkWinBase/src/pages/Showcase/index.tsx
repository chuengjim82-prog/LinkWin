import { usePageTitle } from '@/branding'
import { Link, useSearchParams } from 'react-router-dom'
import { useLayoutEffect, useRef, useState } from 'react'
import useMediaQuery from '@shared/components/useMediaQuery'
import { Button, Empty, Input, Select, Tabs, Tag, message } from 'antd'
import {
  AppstoreOutlined,
  BookOutlined,
  CopyOutlined,
  ReloadOutlined,
  SearchOutlined
} from '@ant-design/icons'
import { catalog, type LayoutRegion } from './catalog'
import Preview from './Preview'
import styles from './index.module.css'

// 发布版保留示例与预览，不将原始 TSX 文件嵌入静态资源。
const sources = import.meta.env.DEV
  ? import.meta.glob<string>(
      [
        '../../../../shared/components/**/*.tsx',
        '../../../../shared/useFilePicker.ts',
        '../../../../LinkWinBzss/src/components/useUploadSelection.ts',
        '../../../../shared/layouts/{Workspace,HeaderBar,LoginLayout}.tsx',
        '../../components/**/*.tsx',
        '../../../../LinkWinBzss/src/components/Quote/{CurrencyInput,BjResults}.tsx',
        '../../../../LinkWinBzss/src/components/{CountrySelect,CitySelect,UploadConfirmDialog}.tsx'
      ],
      { query: '?raw', import: 'default', eager: true }
    )
  : undefined
const groups = Array.from(new Set(catalog.map((item) => item.category)))

function LayoutPreview({ name, regions }: { name: string; regions: LayoutRegion[] }) {
  const [active, setActive] = useState(regions[0])
  return (
    <>
      <div role="group" aria-label="布局区域" className={styles.regions} data-layout={name}>
        {regions.map((region) => (
          <button
            type="button"
            key={region.label}
            aria-pressed={region === active}
            onClick={() => setActive(region)}
          >
            {region.label}
          </button>
        ))}
      </div>
      <dl aria-label="区域参数" aria-live="polite">
        {Object.entries(active?.params ?? {}).map(([key, desc]) => (
          <div key={key}>
            <dt dir="ltr">{key}</dt>
            <dd>{desc}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}

function Code({ value }: { value: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      message.success('已复制')
    } catch {
      message.warning('复制失败，请选择代码手动复制')
    }
  }
  return (
    <div className={styles.code}>
      <div>
        <span>TSX</span>
        <Button size="small" type="text" icon={<CopyOutlined />} onClick={() => void copy()}>
          复制代码
        </Button>
      </div>
      <pre dir="ltr">
        <code>{value}</code>
      </pre>
    </div>
  )
}
export default function Showcase({ guide }: { guide: boolean }) {
  const title = usePageTitle(guide ? '组件手册' : '组件展示')
  const [params, setParams] = useSearchParams()
  const name = params.get('component')
  const setName = (component: string) => setParams({ component }, { replace: true })
  const [query, setQuery] = useState('')
  const [version, setVersion] = useState(0)
  const keyword = query.trim().toLowerCase()
  const results = catalog.filter((item) =>
    [
      item.name,
      item.category,
      item.title,
      item.scope,
      ...(guide ? [item.note, ...Object.keys(item.params)] : [])
    ].some((label) => label.toLowerCase().includes(keyword))
  )
  const item = results.find((entry) => entry.name === name) ?? results[0]
  const showDirectory = useMediaQuery('(min-width: 901px)')
  const selected = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    if (showDirectory) selected.current?.scrollIntoView({ block: 'nearest' })
  }, [showDirectory, item, keyword])
  const parameters =
    item &&
    (Object.keys(item.params).length ? (
      <dl>
        {Object.entries(item.params).map(([key, desc]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{desc}</dd>
          </div>
        ))}
      </dl>
    ) : (
      <p>无需传参，组件从系统上下文读取配置。</p>
    ))
  const componentSource =
    item &&
    sources &&
    Object.entries(sources).find(
      ([path]) =>
        path.endsWith('/' + item.source) &&
        path.includes(
          item.scope === '共享'
            ? '/shared/'
            : item.scope === '基础系统'
              ? '../../components/'
              : '/LinkWinBzss/'
        )
    )?.[1]
  const relatedSource =
    item?.name === 'DataList'
      ? /\/DataList\/(DesktopTable|SelectableTable)\.tsx$/
      : item?.name === 'UploadConfirmDialog'
        ? /\/(useUploadSelection|useFilePicker)\.ts$/
        : undefined
  const source =
    componentSource && relatedSource
      ? [
          componentSource,
          ...Object.entries(sources ?? {})
            .filter(([path]) => relatedSource.test(path))
            .map(([path, code]) => '// ' + path.split('/').pop() + '\n' + code)
        ].join('\n\n')
      : componentSource
  return (
    <section className={styles.page} aria-label={title}>
      <aside className={styles.side}>
        <header>
          {guide ? <BookOutlined /> : <AppstoreOutlined />}
          <h1>{title}</h1>
          <span>
            {results.length} / {catalog.length}
          </span>
        </header>
        <Input
          prefix={<SearchOutlined />}
          placeholder="搜索组件名称或用途"
          aria-label="搜索组件"
          allowClear
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <nav aria-label="组件目录">
          {groups.map((group) => {
            const entries = results.filter((entry) => entry.category === group)
            return (
              entries.length > 0 && (
                <div key={group}>
                  <h3>{group}</h3>
                  {entries.map((entry) => (
                    <button
                      type="button"
                      key={entry.name}
                      ref={entry === item ? selected : null}
                      aria-current={entry === item ? 'true' : undefined}
                      onClick={() => setName(entry.name)}
                    >
                      {entry.title}
                    </button>
                  ))}
                </div>
              )
            )
          })}
        </nav>
        <div className={styles.mobile}>
          <Select
            aria-label="选择组件"
            style={{ width: '100%' }}
            value={item?.name ?? null}
            onChange={setName}
            options={results.map((entry) => ({
              label: entry.title + ' · ' + entry.name,
              value: entry.name
            }))}
          />
        </div>
      </aside>
      {item ? (
        <article key={item.name} className={styles.detail}>
          <header>
            <div className={styles.row}>
              <h2>{item.title}</h2>
              <Tag color="blue">{item.scope}</Tag>
            </div>
            <code>{item.name}</code>
            <p>{item.note}</p>
            <Link
              className={styles.jump}
              to={{
                pathname: guide ? '/dev/components' : '/dev/component-guide',
                search: '?component=' + item.name
              }}
            >
              {guide ? '查看交互预览' : '查看组件手册'} →
            </Link>
          </header>
          {guide ? (
            <div className={styles.guide}>
              <h3>使用示例</h3>
              <Code value={item.code} />
              <h3>常用参数</h3>
              {parameters}
              <h3>组件文件</h3>
              <code dir="ltr">
                web/
                {item.scope === '共享'
                  ? 'shared'
                  : item.scope === '基础系统'
                    ? 'LinkWinBase/src'
                    : 'LinkWinBzss/src'}
                /{item.source}
              </code>
            </div>
          ) : (
            <>
              <section className={styles.demo} aria-label="效果预览">
                <div className={styles.row}>
                  <strong>效果预览</strong>
                  <Button
                    type="text"
                    icon={<ReloadOutlined />}
                    onClick={() => setVersion((v) => v + 1)}
                  >
                    重置
                  </Button>
                </div>
                <div className={styles.stage}>
                  <div>
                    {item.regions ? (
                      <LayoutPreview key={version} name={item.name} regions={item.regions} />
                    ) : (
                      <Preview name={item.name} key={version} />
                    )}
                  </div>
                </div>
              </section>
              <Tabs
                items={[
                  { key: 'usage', label: '使用示例', children: <Code value={item.code} /> },
                  {
                    key: 'params',
                    label: '常用参数',
                    children: parameters
                  },
                  ...(sources
                    ? [
                        {
                          key: 'source',
                          label: '源码',
                          children: source ? (
                            <Code value={source} />
                          ) : (
                            <Empty description="未找到组件源码" />
                          )
                        }
                      ]
                    : [])
                ]}
              />
            </>
          )}
        </article>
      ) : (
        <div className={styles.detail}>
          <Empty description="没有匹配的组件">
            <Button onClick={() => setQuery('')}>清空搜索</Button>
          </Empty>
        </div>
      )}
    </section>
  )
}

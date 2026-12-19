import { useState } from 'react'
import { Button, Empty, Input, Select, Tabs, Tag, message } from 'antd'
import { AppstoreOutlined, CopyOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons'
import { catalog } from './catalog'
import Preview from './Preview'
import styles from './index.module.css'

// 仅开发路由加载组件源文件，业务系统的依赖和接口不会在这里执行。
const sources = import.meta.glob<string>(
  [
    '../../../../shared/components/**/*.tsx',
    '../../components/**/*.tsx',
    '../../../../LinkWinBzss/src/components/{CountrySelect,CitySelect,UploadConfirmDialog}.tsx'
  ],
  { query: '?raw', import: 'default', eager: true }
)
const groups = Array.from(new Set(catalog.map((item) => item.category)))
const first = catalog[0]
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
export default function Showcase() {
  const [name, setName] = useState(first?.name)
  const [query, setQuery] = useState('')
  const [version, setVersion] = useState(0)
  const keyword = query.trim().toLowerCase()
  const results = catalog.filter((item) =>
    [item.name, item.category, item.title, item.scope].some((label) =>
      label.toLowerCase().includes(keyword)
    )
  )
  const item = results.find((entry) => entry.name === name) ?? results[0]
  const source =
    item &&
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
  return (
    <section className={styles.page} aria-label="组件展示">
      <aside className={styles.side}>
        <header>
          <AppstoreOutlined />
          <h1>组件展示</h1>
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
          </header>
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
                <Preview name={item.name} key={version} />
              </div>
            </div>
          </section>
          <Tabs
            items={[
              { key: 'usage', label: '使用示例', children: <Code value={item.code} /> },
              {
                key: 'params',
                label: '常用参数',
                children: Object.keys(item.params).length ? (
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
                )
              },
              {
                key: 'source',
                label: '源码',
                children: source ? <Code value={source} /> : <Empty description="未找到组件源码" />
              }
            ]}
          />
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

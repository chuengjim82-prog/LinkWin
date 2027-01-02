import { useState } from 'react'
import { DownOutlined } from '@ant-design/icons'
import { AutoComplete, Button, Form, Input, Modal, Select, Space, Switch, Tag, message } from 'antd'
import useFilePicker from '@shared/useFilePicker'
import ContinueAdding from '@shared/components/ContinueAdding'
import EditorDrawer from '@shared/components/EditorDrawer'
import FormSection from '@shared/components/FormSection'
import DataList, { ListActions } from '@shared/components/DataList'
import DataListLayout from '@shared/components/DataListLayout'
import PageTabs from '@shared/components/PageTabs'
import ResetButton from '@shared/components/ResetButton'
import SearchBar from '@shared/components/SearchBar'
import MultiLangInput from '@shared/components/MultiLangInput'
import MultiLangText from '@shared/components/MultiLangText'
import MenuDirectory from '@shared/components/MenuDirectory'
import ColumnSettings from '@shared/components/ColumnSettings'
import MenuTools, { type MenuDensity, type MenuTarget } from '@shared/components/MenuTools'
import ThemeBoundary from '@shared/components/ThemeBoundary'
import ThemeSwitch from '@shared/components/ThemeSwitch'
import SystemSwitch from '@shared/components/SystemSwitch'
import IconGlyph from '@/components/icons/IconGlyph'
import IconPicker from '@/components/IconPicker'
import RemoteEntitySelect from '@/components/RemoteEntitySelect'
import DepartmentSelect from '@/components/DepartmentSelect'
import UserSelect from '@/components/UserSelect'
import PageErrorBoundary from '@shared/components/PageErrorBoundary'
import type { PagedQuery } from '@/types/Common/Api'
import styles from './index.module.css'

const currencies = [
  { value: 'SAR', label: 'SAR - 沙币' },
  { value: 'CNY', label: 'CNY - 人民币' },
  { value: 'USD', label: 'USD - 美元' },
  { value: 'EUR', label: 'EUR - 欧元' }
]
const services = [
  { id: 1, name: '清关', code: 'HYCG' },
  { id: 2, name: '派送', code: 'HYPS' }
]
const reader = {
  page: ({ keyword }: PagedQuery) => {
    const items = services.filter((row) => row.name.includes(keyword ?? ''))
    return Promise.resolve({ items, total: items.length })
  },
  detail: (id: number) => Promise.resolve(services.find((row) => row.id === id) ?? null)
}
const translations = { zh: '海运', en: 'Ocean freight', ar: 'الشحن البحري' }
const cities = [
  ['上海', '深圳'],
  ['迪拜', '阿布扎比']
]
const menus: MenuTarget[] = [
  { key: 'users', path: '/auth/user', label: '用户', group: '权限管理' },
  { key: 'country', path: '/basc/country', label: '国家信息', group: '基础资料' }
]

function UploadPreview() {
  const [file, setFile] = useState<File>()
  const { pick, inputProps } = useFilePicker((next) => setFile(next))
  return (
    <>
      <input {...inputProps} />
      <Button onClick={() => pick()}>上传示例文件</Button>
      <Modal
        open={!!file}
        title="文件上传确认"
        okText="模拟确认"
        onCancel={() => setFile(undefined)}
        onOk={() => {
          setFile(undefined)
          void message.info('演示完成，未上传文件')
        }}
      >
        <Button onClick={() => pick()}>重新选择</Button>{' '}
        <bdi style={{ overflowWrap: 'anywhere' }}>{file?.name}</bdi>
      </Modal>
    </>
  )
}

export default function Preview({ name }: { name: string }) {
  const [checked, setChecked] = useState(false)
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [id, setId] = useState<number | null>(null)
  const [icon, setIcon] = useState('AppstoreOutlined')
  const [country, setCountry] = useState(0)
  const [language, setLanguage] = useState('zh')
  const [visible, setVisible] = useState(['name', 'code'])
  const [density, setDensity] = useState<MenuDensity>('compact')
  const [favorites, setFavorites] = useState<MenuTarget[]>([])
  const menuProps = {
    items: menus,
    favorites,
    recentItems: menus.slice(1),
    onFavorite: (item: MenuTarget) =>
      setFavorites((current) =>
        current.includes(item) ? current.filter((entry) => entry !== item) : [item, ...current]
      ),
    onNavigate: (item: MenuTarget) => setText(item.path)
  }
  const rows = services.filter((row) => row.name.includes(text))
  const select = { value: id, onChange: setId }
  const close = () => setOpen(false)
  switch (name) {
    case 'FormSection':
      return (
        <FormSection
          title="更多设置"
          summary={<Tag color="blue">{checked ? '已启用' : '未启用'}</Tag>}
        >
          <Space orientation="vertical" style={{ width: '100%' }}>
            <Space>
              启用
              <Switch checked={checked} onChange={setChecked} />
            </Space>
            <Input placeholder="请输入备注" />
          </Space>
        </FormSection>
      )
    case 'ContinueAdding':
      return (
        <ContinueAdding checked={checked} onChange={setChecked} disabled={false}>
          <Button onClick={() => setChecked(false)}>取消</Button>
          <Button
            type="primary"
            onClick={() => void message.success(checked ? '已保存，继续新增' : '已保存并关闭')}
          >
            保存
          </Button>
        </ContinueAdding>
      )
    case 'EditorDrawer':
      return (
        <>
          <Button type="primary" onClick={() => setOpen(true)}>
            打开编辑抽屉
          </Button>
          {open && (
            <EditorDrawer title="编辑名称" formId="demo-form" onCancel={close}>
              <form
                id="demo-form"
                onSubmit={(e) => {
                  e.preventDefault()
                  close()
                  message.success('示例已保存')
                }}
              >
                <Input aria-label="名称" required defaultValue="清关" />
              </form>
            </EditorDrawer>
          )}
        </>
      )
    case 'PageTabs':
      return (
        <PageTabs
          aria-label="示例状态"
          defaultActiveKey="all"
          items={[
            { key: 'all', label: '全部', children: <p>示例订单共 3 笔</p> },
            { key: 'open', label: '待确认', children: <p>待确认订单共 1 笔</p> }
          ]}
        />
      )
    case 'ResetButton':
      return (
        <Space wrap>
          <Input
            aria-label="示例关键字"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <ResetButton disabled={!text} onClick={() => setText('')} />
        </Space>
      )
    case 'SearchBar':
      return (
        <>
          <SearchBar onSearch={setText} onReset={() => setText('')} />
          <p role="status">{rows.map((row) => row.name).join('、') || '没有匹配的服务'}</p>
        </>
      )
    case 'DataList':
      return (
        <div className={styles.list}>
          <DataList
            dataSource={rows}
            resourceKey="demo"
            actionHeaderExtra={
              <Button
                type="link"
                size="small"
                aria-label="统计"
                onClick={() => void message.info('匹配服务数 ' + rows.length)}
              >
                统计
              </Button>
            }
            actions={(row) => (
              <Button type="link" onClick={() => void message.info(row.name)}>
                详情
              </Button>
            )}
            columns={[
              { key: 'name', title: '名称', render: (row) => <bdi dir="auto">{row.name}</bdi> },
              { key: 'code', title: '编码', render: (row) => row.code }
            ]}
            onSearch={setText}
            searchLabel="服务"
            cardTitle="name"
          />
        </div>
      )
    case 'DataListLayout':
      return (
        <div className={styles.list}>
          <DataListLayout
            filters={
              <Input
                placeholder="筛选名称"
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            }
            table={rows.map((row) => (
              <p key={row.id}>{row.name}</p>
            ))}
            pagination={<>共 {rows.length} 条</>}
          />
        </div>
      )
    case 'ListActions':
      return (
        <ListActions
          labels
          edit={() => void message.info('编辑示例')}
          confirm={{
            title: '确认删除示例？',
            onConfirm: () => {
              message.success('已确认')
            }
          }}
        />
      )
    case 'MultiLangInput':
      return (
        <Form>
          <MultiLangInput
            name="title"
            label="名称"
            languages={[
              { langCode: 'zh', langName: '中文', isFromRtl: false },
              { langCode: 'en', langName: 'English', isFromRtl: false }
            ]}
          />
        </Form>
      )
    case 'MultiLangText':
      return <MultiLangText mode="subtitle" value={translations} />
    case 'MenuDirectory':
      return (
        <>
          <MenuDirectory title="首页" welcome="欢迎，林悦" {...menuProps} />
          <span role="status">{text}</span>
        </>
      )
    case 'ColumnSettings':
      return (
        <Space wrap>
          <ColumnSettings
            fields={[
              { key: 'name', title: '名称' },
              { key: 'code', title: '编码' }
            ]}
            visible={visible}
            onChange={setVisible}
          />
          <span role="status">
            {[visible.includes('name') && '清关', visible.includes('code') && 'HYCG']
              .filter(Boolean)
              .join(' · ')}
          </span>
        </Space>
      )
    case 'MenuTools':
      return (
        <Space wrap>
          <MenuTools {...menuProps} density={density} onDensityChange={setDensity} />
          <span role="status">
            {density === 'compact' ? '紧凑布局' : '宽松布局'}
            {text && ' · ' + text}
          </span>
        </Space>
      )
    case 'ThemeSwitch':
      return <ThemeSwitch />
    case 'ThemeBoundary':
      return (
        <ThemeBoundary>
          <Space wrap>
            <ThemeSwitch />
            <Button type="primary">主要按钮</Button>
          </Space>
        </ThemeBoundary>
      )
    case 'SystemSwitch':
      return (
        <SystemSwitch
          sso={{
            listApps: () =>
              Promise.resolve([
                {
                  key: 'guide',
                  name: '组件手册（模拟）',
                  href: '#/dev/component-guide?component=SystemSwitch'
                },
                { key: 'bzss', name: '业务系统（模拟）', href: null }
              ])
          }}
        />
      )
    case 'LanguageSwitcher':
      return (
        <Space wrap>
          <Select
            value={language}
            onChange={setLanguage}
            options={['zh', 'en', 'ar'].map((value, i) => ({
              value,
              label: ['中文', 'English', 'العربية'][i]
            }))}
          />
          <MultiLangText language={language} value={translations} />
        </Space>
      )
    case 'IconPicker':
      return <IconPicker value={icon} onChange={setIcon} />
    case 'IconGlyph':
      return (
        <Space wrap>
          <IconPicker value={icon} onChange={setIcon} />
          <IconGlyph name={icon} decorative />
          {icon}
        </Space>
      )
    case 'PageErrorBoundary':
      return (
        <PageErrorBoundary resetKey="demo">
          <Tag color="success">页面内容正常</Tag>
        </PageErrorBoundary>
      )
    case 'RemoteEntitySelect':
      return (
        <RemoteEntitySelect
          {...select}
          api={reader}
          entityName="基础服务"
          placeholder="搜索清关或派送"
          getLabel={(row) => row.name}
        />
      )
    case 'DepartmentSelect':
      return <DepartmentSelect {...select} />
    case 'UserSelect':
      return <UserSelect {...select} />
    case 'CurrencyInput':
      return (
        <Space wrap>
          <AutoComplete
            aria-label="币种编码"
            placeholder="选择或输入币种编码"
            allowClear
            suffix={<DownOutlined aria-hidden />}
            defaultActiveFirstOption={false}
            style={{ width: 190, maxWidth: '100%' }}
            value={text}
            onChange={(value) => setText((value ?? '').trim().toUpperCase())}
            options={currencies}
            filterOption={(input, option) =>
              currencies.some((item) => item.value === input) ||
              !!option?.label.includes(input.trim().toUpperCase())
            }
          />
          <bdi role="status">{text.trim().toUpperCase()}</bdi>
        </Space>
      )
    case 'BjResults':
      return (
        <div className={styles.list}>
          <DataList
            dataSource={rows}
            resourceKey="quote-example"
            onSearch={setText}
            cardTitle="name"
            columns={[
              { key: 'code', title: '报价单号', render: (row) => 'XS-' + row.code },
              { key: 'name', title: '报价名称', render: (row) => row.name },
              { key: 'currency', title: '结算币种', render: () => 'CNY' }
            ]}
            actions={(row) => (
              <Button type="link" onClick={() => void message.info('示例单号 XS-' + row.code)}>
                查看明细
              </Button>
            )}
          />
        </div>
      )
    case 'CountrySelect':
    case 'CitySelect':
      return (
        <Space wrap>
          <Select
            aria-label="国家"
            value={country}
            onChange={setCountry}
            options={[
              { value: 0, label: '中国' },
              { value: 1, label: '阿联酋' }
            ]}
          />
          <Select
            key={country}
            aria-label="城市"
            placeholder="选择城市"
            allowClear
            options={cities[country]?.map((value) => ({ value, label: value })) ?? []}
          />
        </Space>
      )
    case 'UploadConfirmDialog':
      return <UploadPreview />
  }
}

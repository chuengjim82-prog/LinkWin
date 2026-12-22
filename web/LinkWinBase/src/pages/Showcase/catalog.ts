type Entry = {
  name: string
  title: string
  category: string
  scope: '共享' | '基础系统' | '业务系统'
  note: string
  params: Record<string, string>
  code: string
  source: string
}

function component(
  name: string,
  title: string,
  category: string,
  note: string,
  params: Record<string, string>,
  example: string,
  scope: Entry['scope'] = '共享'
): Entry {
  const folder = scope === '共享' ? '@shared/components/' : '@/components/'
  const path = name === 'ListActions' ? 'DataList' : name === 'IconGlyph' ? 'icons/IconGlyph' : name
  const symbol =
    name === 'ListActions' || name === 'UploadConfirmDialog' ? '{ ' + name + ' }' : name
  const source =
    name === 'ListActions' ? 'DataList/ListActions' : name === 'DataList' ? 'DataList/index' : path
  return {
    name,
    title,
    category,
    scope,
    note,
    params,
    source: source + '.tsx',
    code: 'import ' + symbol + " from '" + folder + path + "'\n\n" + example
  }
}

const selectProps = {
  value: 'number | null · 当前记录 ID',
  onChange: '(id) => void · 选择或清空',
  active: 'boolean · 表单关闭时设为 false',
  disabled: 'boolean · 禁止选择'
}
export const catalog = [
  component(
    'FormSection',
    '折叠表单分组',
    '表单与操作',
    '把可选字段收进分组，折叠时仍保留输入。',
    {
      title: 'string · 分组标题',
      summary: 'ReactNode · 标题旁的摘要',
      defaultOpen: 'boolean · 默认收起',
      onOpenChange: '(open) => void · 展开状态改变时触发',
      children: 'ReactNode · 分组内容'
    },
    `<FormSection title="更多设置">
  <label>备注 <input /></label>
</FormSection>`
  ),
  component(
    'ContinueAdding',
    '保存后继续新增',
    '表单与操作',
    '放在保存按钮左侧。保存成功后由页面重置表单或关闭编辑器。',
    {
      checked: 'boolean · 当前勾选状态',
      onChange: '(checked) => void · 接收布尔值',
      disabled: 'boolean · 保存期间禁用',
      children: 'ReactNode · 可选的右侧操作按钮'
    },
    `// 在组件内使用 React 的 useState
const [keepAdding, setKeepAdding] = useState(false)

return (
  <ContinueAdding checked={keepAdding}
    onChange={setKeepAdding} disabled={saving} />
)`
  ),
  component(
    'EditorDrawer',
    '编辑抽屉',
    '表单与操作',
    '桌面右侧打开，手机默认切换为独立表单。',
    {
      title: 'string · 编辑标题',
      onCancel: '() => void · 退出编辑',
      formId: 'string · 关联表单并显示保存按钮',
      footerStart: 'ReactNode · 操作栏左侧内容',
      saving: 'boolean · 提交中',
      showBack: 'boolean · 默认显示返回按钮，保存期间禁用',
      mobileDrawer: 'boolean · 手机上也使用抽屉'
    },
    `<EditorDrawer title="编辑名称" formId="name-form" onCancel={closeEditor}>
  <form id="name-form" onSubmit={save}>
    <input name="name" required />
  </form>
</EditorDrawer>`
  ),
  component(
    'MultiLangInput',
    '多语言输入',
    '表单与操作',
    '在 Ant Design Form 中按语言代码收集文本。',
    {
      name: 'string · 表单字段',
      label: 'string · 字段标签',
      languages: 'InputLanguage[] · 默认使用系统语言列表',
      requiredLanguages: 'string[] · 默认中文必填',
      multiline: 'boolean · 多行输入'
    },
    `<Form>
  <MultiLangInput name="title" label="名称" />
</Form>`
  ),
  component(
    'SearchBar',
    '查询栏',
    '数据展示',
    '停止输入 300 毫秒后自动查询，也可按回车或点击查询，重置恢复全部示例。仅筛选本地数据。',
    {
      onSearch: '(keyword: string) => void · 页面处理查询并回到第一页',
      onReset: '() => void · 显示重置按钮，清空关键字后由页面重置其他条件',
      value: 'string · 受控关键字，和 onChange 配对使用',
      onChange: '(value: string) => void · 更新输入草稿',
      children: 'ReactNode · 关键字之前的附加条件，例如应用选择器',
      actions: 'ReactNode · 追加业务操作',
      onCreate: '() => void · 显示新增按钮',
      compact: 'boolean · 紧凑模式使用图标查询，清空输入即查询',
      loading: 'boolean · 加载期间禁用手动查询按钮'
    },
    `<SearchBar onSearch={search} onReset={() => search('')} />`
  ),
  component(
    'DataList',
    '通用列表',
    '数据展示',
    '同一份数据在电脑显示表格，手机显示卡片。输入名称可筛选示例。',
    {
      dataSource: 'T[] · 每条数据需要唯一 id',
      columns: 'ListColumn<T>[] · 列定义',
      cardTitle: 'string · 移动端标题字段',
      onSearch: '(keyword) => void · 由页面处理筛选',
      page: 'ListPage · 当前页、每页数量、总数和回调'
    },
    `<DataList
  dataSource={[{ id: 1, name: '清关' }]}
  columns={[{ key: 'name', title: '名称', render: row => row.name }]}
  cardTitle="name"
/>`
  ),
  component(
    'DataListLayout',
    '列表布局',
    '数据展示',
    '自定义筛选、内容和分页区域时使用。',
    {
      filters: 'ReactNode · 筛选栏',
      toolbar: 'ReactNode · 操作栏',
      table: 'ReactNode · 列表内容',
      pagination: 'ReactNode · 底部分页'
    },
    `<DataListLayout filters={<input placeholder="搜索" />}
  table={<div>清关</div>} pagination="共 1 条" />`
  ),
  component(
    'ListActions',
    '列表操作',
    '数据展示',
    '统一编辑和删除入口，删除前二次确认。',
    {
      edit: '() => void · 编辑回调',
      confirm: 'Partial<PopconfirmProps> · 确认文本与回调',
      labels: 'boolean · 显示按钮文字',
      disabled: 'boolean · 禁用操作'
    },
    `<ListActions labels edit={editRow}
  confirm={{ title: '确认删除？', onConfirm: deleteRow }} />`
  ),
  component(
    'MultiLangText',
    '多语言文本',
    '数据展示',
    '按当前语言展示文本，支持并列或副标题。',
    {
      value: 'Record<string, string> · 语言代码对应文本',
      mode: 'current / all / subtitle',
      language: 'string · 指定首选语言',
      empty: 'ReactNode · 缺省显示 —'
    },
    `<MultiLangText value={{ zh: '海运', en: 'Ocean freight' }} mode="subtitle" />`
  ),
  component(
    'RemoteEntitySelect',
    '远程数据选择',
    '选择器',
    '按关键字查询并分页加载记录。此处使用示例数据。',
    {
      ...selectProps,
      api: 'EntityReader · 提供 page 和 detail',
      getLabel: '(item) => string · 显示名称',
      entityName: 'string · 实体名称',
      placeholder: 'string · 输入提示'
    },
    `<RemoteEntitySelect api={departmentApi} entityName="部门"
  placeholder="选择部门" getLabel={item => item.deptName}
  value={id} onChange={setId} />`,
    '基础系统'
  ),
  ...['UserSelect', 'DepartmentSelect'].map((name, i) =>
    component(
      name,
      i ? '部门选择' : '用户选择',
      '选择器',
      '打开后使用当前账号的查询权限读取数据，选择结果仅保留在预览中。',
      selectProps,
      '<' + name + ' value={id} onChange={setId} />',
      '基础系统'
    )
  ),
  component(
    'CountrySelect',
    '国家选择',
    '选择器',
    '业务系统专用。这里用本地示例演示国家与城市联动。',
    {
      countries: 'useCountries(active) · 国家数据及重试方法',
      value: 'number · 国家 ID',
      onChange: '(id) => void · 选择国家'
    },
    `import { useCountries } from '@/components/CountrySelect'

const countries = useCountries(true)
return <CountrySelect countries={countries} value={id} onChange={setId} />`,
    '业务系统'
  ),
  component(
    'CitySelect',
    '城市选择',
    '选择器',
    '业务系统专用。监听表单中的 countryId，使用本地数据演示联动。',
    {
      value: 'string | null · 城市本地名',
      allowClear: 'boolean · 允许清空',
      onChange: '(name) => void · 选择或清空'
    },
    `<Form.Item name="cityName">
  <CitySelect allowClear />
</Form.Item>`,
    '业务系统'
  ),
  component(
    'IconPicker',
    '图标选择',
    '图标与文件',
    '按名称和风格查找图标。',
    {
      value: 'string · 当前图标名',
      onChange: '(name) => void · 选中图标',
      active: 'boolean · 默认开启'
    },
    '<IconPicker value={icon} onChange={setIcon} />',
    '基础系统'
  ),
  component(
    'IconGlyph',
    '图标渲染',
    '图标与文件',
    '根据图标名动态加载图标。',
    {
      name: 'string · 图标名',
      decorative: 'boolean · 纯装饰时开启',
      className: 'string · 自定义样式'
    },
    '<IconGlyph name="AppstoreOutlined" decorative />',
    '基础系统'
  ),
  component(
    'UploadConfirmDialog',
    '上传确认',
    '图标与文件',
    '业务系统专用。预览仅模拟选择与确认，不上传文件。',
    {
      open: 'boolean · 是否打开',
      uploading: 'boolean · 上传状态',
      progress: 'number · 百分比',
      onConfirm: '(file, options) => void · 确认上传',
      onCancel: '() => void · 取消'
    },
    `<UploadConfirmDialog open={open} uploading={uploading}
  progress={progress} onConfirm={upload} onCancel={closeDialog} />`,
    '业务系统'
  ),
  component(
    'MenuTools',
    '菜单搜索与布局',
    '系统与外观',
    '按菜单名称或上级目录搜索，点击结果或按回车打开页面。预览使用模拟菜单，布局和跳转只在示例内生效。',
    {
      items:
        'MenuTarget[] · 每个入口提供唯一 key、路径 path、名称 label、上级目录 group 和可选的 icon',
      density: "'compact' | 'comfortable' · 紧凑或宽松布局，默认传入 compact",
      onDensityChange: '(density) => void · 切换侧栏行距，由布局层保存偏好',
      onNavigate: '(item) => void · 按 item.key 定位菜单，按 item.path 打开页面'
    },
    `<MenuTools
  items={[{ key: 'users', path: '/auth/users', label: '用户', group: '权限管理' }]}
  density={density}
  onDensityChange={setDensity}
  onNavigate={item => openPage(item.path)}
/>`
  ),
  component(
    'ThemeSwitch',
    '主题切换',
    '系统与外观',
    '切换整个工作台的显示模式。',
    { compactOnNarrow: 'boolean · 窄屏显示紧凑按钮' },
    '<ThemeSwitch compactOnNarrow />'
  ),
  component(
    'ThemeBoundary',
    '主题容器',
    '系统与外观',
    '结合系统主题、语言方向和屏幕尺寸配置子组件。',
    { children: 'ReactNode · 主题范围内的组件' },
    '<ThemeBoundary><App /></ThemeBoundary>'
  ),
  component(
    'LanguageSwitcher',
    '语言切换',
    '系统与外观',
    '在工作台切换语言会更新账号偏好。此处用示例文本模拟切换。',
    {},
    '<LanguageSwitcher />'
  ),
  component(
    'SystemSwitch',
    '系统切换',
    '系统与外观',
    '读取可用系统。示例链接已禁用，避免离开预览。',
    { sso: '提供 listApps() 方法的单点登录客户端' },
    `import { sso } from '@/sso'

<SystemSwitch sso={sso} />`
  ),
  component(
    'PageErrorBoundary',
    '页面异常处理',
    '系统与外观',
    '子页面渲染异常时显示恢复入口。预览展示正常状态。',
    { resetKey: 'string · 改变时清除异常状态', children: 'ReactNode · 受保护的内容' },
    '<PageErrorBoundary resetKey={location.key}><Outlet /></PageErrorBoundary>',
    '基础系统'
  )
]

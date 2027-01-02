export type LayoutRegion = {
  label: string
  params: Record<string, string>
}

type Entry = {
  regions?: LayoutRegion[]
  name: string
  title: string
  category: string
  scope: '共享' | '基础系统' | '业务系统'
  note: string
  params: Record<string, string>
  code: string
  source: string
}

const componentPaths: Record<string, string> = {
  ListActions: 'DataList',
  IconGlyph: 'icons/IconGlyph',
  CurrencyInput: 'Quote/CurrencyInput',
  BjResults: 'Quote/BjResults'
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
  const path = componentPaths[name] ?? name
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
    source: 'components/' + source + '.tsx',
    code: 'import ' + symbol + " from '" + folder + path + "'\n\n" + example
  }
}

function layout(
  name: string,
  title: string,
  note: string,
  regions: LayoutRegion[],
  example: string
): Entry {
  return {
    name,
    title,
    category: '页面布局',
    scope: '共享',
    note,
    regions,
    params: Object.fromEntries(regions.flatMap(({ params }) => Object.entries(params))),
    source: 'layouts/' + name + '.tsx',
    code: 'import ' + name + " from '@shared/layouts/" + name + "'\n" + example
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
    '把可选字段收进分组，折叠时保留输入。展开和收起文案随系统语言切换。',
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
    '桌面从行尾方向打开，手机默认切换为独立表单，操作栏贴住可视区域底部。桌面和手机均按一个字段一行排列，折叠分组内也保持单列。',
    {
      title: 'string · 编辑标题',
      onCancel: '() => void · 退出编辑',
      width: 'number | string · 桌面宽度，默认 520',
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
    'PageTabs',
    '一级页签',
    '数据展示',
    '基础、业务、财务系统共用。单层列表导航放在查询栏上方。切换筛选条件由页面更新列表，独立列表可放入各项 children。',
    {
      items: '页签数组，提供稳定的 key 和本地化 label，可含 icon、children',
      activeKey: '当前选中项，与 onChange 配合使用',
      defaultActiveKey: '非受控模式的初始页签',
      onChange: '切换页签后更新查询条件',
      onTabClick: '需要重复点击同一页签时使用',
      tabBarExtraContent: '页签栏末端的操作，权限由调用页面判断'
    },
    `<PageTabs items={items} activeKey={tab} onChange={setTab}
  tabBarExtraContent={settings} />`
  ),
  component(
    'ResetButton',
    '重置按钮',
    '表单与操作',
    '自定义查询栏使用描边重置按钮。电脑端显示图标和文字，手机端仅显示图标。点击不会提交表单。',
    {
      onClick: '() => void · 清空筛选条件并查询第一页',
      disabled: 'boolean · 禁用重置操作'
    },
    `<ResetButton onClick={resetFilters} />`
  ),
  component(
    'SearchBar',
    '查询栏',
    '数据展示',
    '停止输入 300 毫秒后自动查询，也可按回车或点击查询，重置恢复全部示例。仅筛选本地数据。',
    {
      onSearch: '(keyword: string) => void · 页面处理查询并回到第一页',
      onReset: '() => void · 显示带图标的重置按钮，清空关键字后由页面重置其他条件',
      value: 'string · 受控关键字，和 onChange 配对使用',
      onChange: '(value: string) => void · 更新输入草稿',
      children: 'ReactNode · 关键字之前的附加条件，例如应用选择器',
      actions: 'ReactNode · 追加业务操作',
      onCreate: '() => void · 显示新增按钮',
      compact: 'boolean · 紧凑模式使用图标查询，清空输入即查询',
      wrap: 'boolean · 附加条件和操作较多时允许换行',
      loading: 'boolean · 加载期间禁用手动查询按钮'
    },
    `<SearchBar onSearch={search} onReset={() => search('')} />`
  ),
  component(
    'DataList',
    '通用列表',
    '数据展示',
    '桌面表格默认点击行高亮，点击其他行切换选中。悬停时在文字旁显示复制按钮，长文本可复制全文。操作列表头提供列设置，按 resourceKey 保存显示列，配合 usePageSize 保存每页条数（20/50/100）。手机保留全部卡片字段，切换布局不丢失查询。',
    {
      dataSource: 'T[] · 每条数据需要唯一 id',
      columns: 'ListColumn<T>[] · 列定义，align 可指定对齐方式',
      selectedId: '当前选中行的 id，搭配 onSelect 由页面控制',
      onSelect: '(id) => void · 选中行时更新页面状态',
      selectionColumn: '{ header, render, width } · 在 ID 前增加固定选择列',
      fixedActionWidth: 'boolean · 宽屏下保持操作列宽度，其余列按可用宽度分配',
      mobileFeed: 'MobileFeedOptions · 手机端传累计数据，支持下拉刷新及滚动加载',
      scrollListOnly: 'boolean · 固定外围工具栏，仅滚动列表内容，不显示分页栏',
      cardTitle: 'string · 移动端标题字段',
      resourceKey: 'string · 当前资源标识，用于持久化桌面列显示偏好（与 usePageSize 共用标识）',
      columnSettings: 'boolean · 由页面管理列和导出时传 false，避免重复设置',
      actionHeaderExtra: 'ReactNode · 在桌面操作列头追加按钮，手机端可在查询区提供同一入口',
      filters: 'ReactNode · 多条件查询区',
      toolbar: 'ReactNode · 附加操作或状态页签',
      actions: '(row, mobile) => ReactNode · 行级操作',
      onSearch: '(keyword) => void · 由页面处理筛选',
      page: 'ListPage · 当前页、每页数量、总数和回调'
    },
    `<DataList
  resourceKey="services"
  actionHeaderExtra={<button type="button" onClick={showCount}>统计</button>}
  dataSource={[{ id: 1, name: '清关', code: 'HYCG' }]}
  columns={[
    { key: 'name', title: '名称', render: row => row.name },
    { key: 'code', title: '编码', render: row => row.code }
  ]}
  actions={row => <button onClick={() => showDetails(row.id)}>详情</button>}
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
    '按关键字查询并分页加载记录，加载失败时可按原条件重试。此处只筛选本地数据。',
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
    'CurrencyInput',
    '币种编码',
    '选择器',
    '采购和销售的报价明细、模板明细及海运订单的发票、商品共用。可按编码或名称搜索，选中后显示编码，也可直接输入编码。业务页面在保存前校验币种。预览仅使用本地示例。',
    {
      value: 'string · 币种编码，未设置时为空字符串',
      onChange: '(value) => void · 更新当前输入，保留用户尚未完成的编码',
      onSelect: '(code) => void · 选中候选币种，行内编辑可在此触发保存',
      onFocus: '(event) => void · 输入框获得焦点时触发',
      open: 'boolean · 受控模式下是否展开候选项',
      onOpenChange: '(open) => void · 下拉列表展开或收起时触发',
      allowClear: 'boolean · 显示清空按钮',
      suffix: 'ReactNode · 输入框尾部图标',
      popupMatchSelectWidth: 'boolean | number · 传 true 跟随输入框宽度，默认 220 像素',
      style: 'CSSProperties · 输入框样式',
      disabled: 'boolean · 保存期间禁止编辑'
    },
    `<Form.Item label="币种" name="currency">
  <CurrencyInput disabled={saving} allowClear suffix={<DownOutlined />} />
</Form.Item>`,
    '业务系统'
  ),
  component(
    'BjResults',
    '报价与模板列表',
    '数据展示',
    '销售报价和模板使用通用表格，窄屏切换为摘要和更多字段。桌面采购单据使用独立的行内编辑器。预览仅模拟查询和查看明细。',
    {
      purchase: 'boolean · 区分供应商与客户',
      template: 'boolean · 显示模板或报价单字段',
      resourceKey: 'string · 资源路径',
      title: 'string · 空列表标题',
      dataSource: 'ListRecord[] · 当前页记录',
      partnerName: '(id) => string · 返回往来单位名称',
      kinds: 'Named[] · 业务类型',
      types: 'Named[] · 业务子类',
      products: 'Named[] · 产品服务'
    },
    `<BjResults title="销售报价" resourceKey="/finsxs/bj-info" purchase={false} template={false}
  dataSource={rows} kinds={kinds} types={types} products={products} partnerName={partnerName}
  onEdit={openDetail} onDelete={removeQuote} />`,
    '业务系统'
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
      value: 'string | null · 城市中文原名',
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
    '两套系统共用图标目录。按名称加载图标，网络异常时可以单独重试。',
    {
      name: 'string · 图标名',
      decorative: 'boolean · 纯装饰时开启',
      className: 'string · 自定义样式'
    },
    '<IconGlyph name="AppstoreOutlined" decorative />'
  ),
  component(
    'UploadConfirmDialog',
    '上传确认',
    '图标与文件',
    '业务系统先打开系统文件选择框，选好后显示确认弹窗。可重新选文件或拖入替换，点击开始上传才发送。预览仅模拟选择与确认，不上传文件。',
    {
      initialFile: 'File · 首次选中的文件，有文件时才挂载弹窗',
      title: 'string · 可选的资料名称与操作',
      uploading: 'boolean · 上传状态',
      progress: 'number · 百分比',
      onConfirm: '(file, options) => void · 确认上传',
      onCancel: '() => void · 取消'
    },
    `import useUploadSelection from '@/components/useUploadSelection'

const { pick, inputProps, selection, clear } = useUploadSelection<number>()

<input {...inputProps} />
<Button onClick={() => pick(row.id)}>上传</Button>
{selection && (
  <UploadConfirmDialog initialFile={selection.file} uploading={uploading}
    progress={progress} onCancel={clear}
    onConfirm={(file, options) => upload(selection.target, file, options)} />
)}`,
    '业务系统'
  ),
  component(
    'MenuDirectory',
    '工作台功能目录',
    '系统与外观',
    '按授权目录排列入口，支持多词筛选和回车打开第一项。星标与菜单搜索共用收藏记录。预览仅在本地模拟收藏和跳转。',
    {
      title: 'string · 区域名称',
      welcome: 'string · 工作台标题',
      empty: 'ReactNode · 菜单加载中或加载失败时的占位和重试操作',
      items: 'MenuTarget[] · 当前账号可访问的入口',
      favorites: 'MenuTarget[] · 已收藏的菜单',
      recentItems: 'MenuTarget[] · 最近访问的菜单',
      onFavorite: '(item) => void · 收藏或取消收藏',
      onNavigate: '(item) => void · 打开选中的入口'
    },
    `<MenuDirectory title="首页" welcome="欢迎，林悦"
  items={items} favorites={favorites} recentItems={recentItems}
  onFavorite={toggleFavorite}
  onNavigate={item => openPage(item.path)} />`
  ),
  component(
    'ColumnSettings',
    '显示列设置',
    '数据展示',
    '隐藏暂时不用的列，至少保留一项。海运订单和货柜由页面分别保存显示列并控制导出。',
    {
      fields: '{ key, title }[] · 可选列，固定列由调用方保留',
      visible: 'string[] · 正在显示的列键',
      onChange: '(keys) => void · 更新显示列',
      iconOnly: 'boolean · 默认只显示图标，设为 false 在按钮上同时显示文字',
      labels: '{ trigger, title, all } · 自定义入口和面板文案'
    },
    `<ColumnSettings fields={[{key: 'name', title: '名称'}, {key: 'code', title: '编码'}]}
  visible={visible} onChange={setVisible} />`
  ),
  component(
    'MenuTools',
    '菜单搜索与布局',
    '系统与外观',
    '点击桌面顶栏或手机导航抽屉里的放大镜打开搜索，桌面也可用 Ctrl+K 或 ⌘K。未输入关键词时依次显示我的收藏、最近访问和全部菜单，同一菜单只出现一次。点击星标可直接收藏或取消收藏，方向键选择后按回车跳转。',
    {
      items:
        'MenuTarget[] · 每个入口提供唯一 key、路径 path、名称 label、上级目录 group 和可选的 icon',
      favorites: 'MenuTarget[] · 已收藏的菜单，与工作台功能目录共用',
      recentItems: 'MenuTarget[] · 最近访问的菜单，排除已在收藏区展示的入口',
      onFavorite: '(item) => void · 切换收藏状态，传入后显示星标，首页除外',
      presentation:
        "'icon' | 'header' · 图标组或桌面顶栏紧凑按钮（启用 ⌘ K / Ctrl K）。页面内示例与手机抽屉使用 icon",
      density: "'compact' | 'comfortable' · 紧凑或宽松布局，默认传入 compact",
      onDensityChange: '(density) => void · 切换侧栏行距，由布局层保存偏好',
      onNavigate: '(item) => void · 按 item.key 定位菜单，按 item.path 打开页面'
    },
    `<MenuTools
  items={items} favorites={favorites} recentItems={recentItems}
  onFavorite={toggleFavorite}
  density={density}
  onDensityChange={setDensity}
  onNavigate={item => openPage(item.path)}
/>`
  ),
  component(
    'ThemeSwitch',
    '主题切换',
    '系统与外观',
    '切换整个工作台的显示模式；工作区顶栏使用 iconOnly 模式配合 Tooltip 去噪。',
    {
      compactOnNarrow: 'boolean · 窄屏显示紧凑按钮',
      iconOnly: 'boolean · 仅显示图标并在悬停时以 Tooltip 展示当前主题'
    },
    '<ThemeSwitch iconOnly />'
  ),
  component(
    'ThemeBoundary',
    '主题容器',
    '系统与外观',
    '统一明暗主题、动效、语言方向和屏幕尺寸。两端共用 shared/theme/palette.ts 的配色，浅色主题使用蓝色，深色主题搭配墨绿背景和浅绿色操作按钮。',
    { children: 'ReactNode · 主题范围内的组件' },
    '<ThemeBoundary><App /></ThemeBoundary>'
  ),
  component(
    'LanguageSwitcher',
    '语言切换',
    '系统与外观',
    '在工作台切换语言会更新账号偏好。工作区顶栏默认使用 iconOnly 图标模式。',
    { iconOnly: 'boolean · 仅显示地球图标并以 Tooltip 显示当前语言' },
    '<LanguageSwitcher iconOnly />'
  ),
  component(
    'SystemSwitch',
    '系统切换',
    '系统与外观',
    '选择系统后在浏览器新标签页打开，当前页面保持不变。顶栏默认使用 iconOnly 图标模式。预览用组件手册模拟目标系统，未配置地址的选项不可点击。',
    {
      sso: '提供 listApps() 方法的单点登录客户端',
      iconOnly: 'boolean · 仅显示图标并以 Tooltip 显示说明'
    },
    `import { sso } from '@/sso'

<SystemSwitch sso={sso} iconOnly />`
  ),
  component(
    'PageErrorBoundary',
    '页面异常处理',
    '系统与外观',
    '子页面渲染异常时显示恢复入口。预览展示正常状态。',
    { resetKey: 'string · 改变时清除异常状态', children: 'ReactNode · 受保护的内容' },
    '<PageErrorBoundary resetKey={location.key}><Outlet /></PageErrorBoundary>'
  ),
  layout(
    'Workspace',
    '工作区布局',
    '点击布局示意图查看参数。业务页面保留筛选和表单状态，折叠侧栏或跨过 768px 断点时不丢失输入。',
    [
      {
        label: '侧栏导航',
        params: {
          sidebar:
            'useSidebar 的返回值 · 传入已授权菜单、当前地址、图标和导航回调。详情页用 activePath 指向父列表。',
          'menus[].isExpand':
            'boolean | null · 控制目录初始展开，false 表示收起，未配置时展开。菜单刷新时保留配置未变的目录开合状态。',
          menuStatus: "'loading' | 'ready' | 'failed' · 区分加载中、空菜单和请求失败",
          onRetryMenus: '() => void · 仅重新获取菜单，保留当前页面'
        }
      },
      {
        label: '品牌和账号',
        params: {
          appTitle: 'string · 当前语言的应用名称，也是手机端导航标题',
          brand: 'ReactNode · 返回首页的链接，内含标志和应用名',
          name: 'string · 当前用户的显示名称',
          trail: 'string[] · 从上级目录到当前页面的路径',
          onChangePassword:
            '(values: PasswordChange) => Promise<boolean> · 修改密码后清理当前会话，跳转登录页',
          onLogout: '() => void · 交给当前系统处理退出前检查和会话清理'
        }
      },
      {
        label: '业务内容',
        params: {
          children: 'ReactNode · 页面内容。主从表、编辑层和路由由业务系统提供。',
          contentRef: 'Ref<HTMLElement> · 定位工作区滚动容器',
          onScroll: 'UIEventHandler<HTMLElement> · 记录当前页面的滚动位置'
        }
      }
    ],
    `import { Outlet } from 'react-router-dom'
import useSidebar from '@shared/layouts/useSidebar'

function AppLayout() {
  const sidebar = useSidebar({
    account: user.userName, menus, location, isMobile, iconFor,
    onNavigate: (path) => navigate(path)
  })
  return (
    <Workspace appTitle={title} brand={brand} name={name}
      onChangePassword={changePassword} onLogout={logout}
      sidebar={sidebar} menuStatus={menuStatus} onRetryMenus={reloadMenus}
      trail={sidebar.chain.map(menuLabel)}>
      <Outlet />
    </Workspace>
  )
}`
  ),
  layout(
    'HeaderBar',
    '工作区顶栏',
    '工作区已经包含顶栏。单独接入时，点击示意图查看导航、面包屑和账号操作的参数。示意图不调用真实账号服务。',
    [
      {
        label: '导航',
        params: {
          mobile: 'boolean · 小于 768px 时使用抽屉',
          collapsed: 'boolean · 桌面侧栏是否已折叠',
          onToggleCollapsed: '() => void · 展开或折叠桌面侧栏',
          navigationOpen: 'boolean · 手机导航抽屉是否打开',
          onOpenNavigation: '() => void · 打开手机导航抽屉',
          menuTools: 'ReactNode · 桌面端并排在收起按钮旁的菜单搜索与布局工具，以细竖线与面包屑分隔'
        }
      },
      {
        label: '当前位置',
        params: {
          brand: 'ReactNode · 手机端显示的首页链接',
          trail: 'string[] · 最后一项为当前页标题。窄屏优先保留当前页。'
        }
      },
      {
        label: '账号',
        params: {
          name: 'string · 显示名称，首字生成头像',
          onChangePassword:
            '(values: PasswordChange) => Promise<boolean> · 仅提交原密码和新密码。成功返回 true，取消返回 false，失败抛出异常。',
          onLogout: '() => void · 由当前系统执行退出流程'
        }
      }
    ],
    `
<HeaderBar {...sidebar.headerProps} brand={brand}
  trail={['系统管理', '用户管理']} name={name}
  onChangePassword={changePassword} onLogout={logout} />`
  ),
  layout(
    'LoginLayout',
    '登录页布局',
    '宽度达到 768px 时使用桌面照片布局，更窄时使用手机渐变布局。两端共用表单，切换时保留输入。账号验证和密码记忆由各应用负责。点击示意图查看可配置区域，示例不收集或提交账号信息。',
    [
      {
        label: '品牌和标题',
        params: {
          appTitle: 'string · 当前语言的系统名',
          logo: 'string · 与工作台共用的品牌图标地址',
          caption: 'string · 背景图说明，默认使用系统名'
        }
      },
      {
        label: '登录表单',
        params: {
          initial: '{ userName, password } | null · 用户选择记住的初始值，无记录时传 null',
          onSubmit: '({ userName, password }) => void · 调用当前应用的登录处理函数',
          loading: 'boolean · 登录中阻止重复提交',
          remember: 'boolean · 是否勾选记住密码',
          onRemember: '(checked) => void · 交给当前系统处理勾选和清除',
          clearing: 'boolean · 清除记录期间禁用复选框',
          warning: '提示键或 null · 保留输入并提示记录异常',
          storageError: 'boolean · 浏览器禁止会话存储时显示提示',
          autoFocus: 'boolean · 仅在使用鼠标等精细指针的桌面端自动聚焦用户名'
        }
      },
      {
        label: '场景配图',
        params: {
          image: 'string · 仅桌面布局加载的全屏背景图片地址',
          centeredImage: 'boolean · 使用居中构图，适合货轮背景'
        }
      }
    ],
    `
<LoginLayout appTitle={title} logo={mark} caption={caption} image={cover} initial={null}
  loading={loading} remember={remember} clearing={clearing} warning={null}
  onRemember={setRemember} onSubmit={submitLogin} />`
  )
]

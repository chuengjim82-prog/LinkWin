# 界面与交互

[开发规范总览](README.md)

## 工作区导航

- 两个系统共用 Workspace 和 useSidebar，采用单页导航。桌面端从侧栏切换页面，手机端从导航抽屉切换。详情、新增页沿用所属菜单，业务页面内部的页签由页面管理。
- 菜单搜索与密度切换按钮并排放在桌面顶栏左侧，紧邻收起菜单按钮，以细竖线与面包屑分隔。手机端放在导航抽屉头部。桌面端可用 `⌘K / Ctrl K` 打开搜索。空搜索时依次展示「我的收藏」「最近访问」「全部菜单」，同一菜单只展示一次。星标与首页功能目录共用收藏记录。
- 传入当前账号名，收藏和最近访问按系统、账号隔离，名称及权限从当前菜单树解析。ListHistory 使用 location.key，浏览器返回时恢复列表状态，直接打开菜单按新查询处理。

## 查询与编辑

- 工作区用 / 聚焦标记了 aria-keyshortcuts 的关键字输入框。标准编辑器支持 Ctrl+S 或 ⌘S，走原有表单校验与保存按钮。Esc 沿用取消与未保存提醒。输入法组词期间不触发快捷键。
- 共享桌面表格仅复制渲染出的文本，保留浏览器原生选区复制。含交互控件的单元格跳过快捷复制，其他不适用的内容可在渲染节点标记 data-no-copy。
- 常规桌面列表沿用操作列中的列设置。拖动表头分隔线调整宽度，双击恢复该列。列设置中通过拖动或上下方向键调整顺序，恢复默认仅重置列配置。固定列、树形列表、手机卡片及导出顺序独立。
- 需要在浏览器返回时恢复查询的页面用 useListState 保存已提交的筛选条件和页码，输入框从已提交的条件初始化。历史记录仅在当前工作区内存中保留，不缓存行数据或登录凭据。相同条件下刷新保留现有行与滚动位置。
- 查询进行中也要保留最新输入，过期响应不能覆盖当前条件。基础数据加载失败时提供局部重试，保留已输入内容。路由页面复用共享 PageErrorBoundary 和 PageLoading。
- 编辑表单使用 useEditGuard 保护未保存的输入。取消或关闭时仅对已修改的表单提示放弃，保存成功或切换编辑对象后清除标记。提交期间防止重复保存，校验失败时定位首个错误字段。
- 标准关键字查询使用 DataList 的 `onSearch`，内置[共用查询栏](../web/shared/components/SearchBar.tsx)。组合查询用 `filters` 传入 SearchBar，附加条件作为 children，业务按钮放入 actions。业务页管理查询值和页码。受控模式同时传 value 和 onChange。重置时组件清空关键字，页面清理其他条件并查询第一页。查询框占满同行剩余宽度，手机端与查询、重置等按钮保持单行。停止输入 300ms 后自动查询，输入法组词时暂停，清空即查，回车或点击查询立即执行。重置和卸载取消待执行查询。复杂筛选表单复用 useAutoSearch。
- SearchBar 通过 `onReset` 启用重置，自定义工具栏复用 [ResetButton](../web/shared/components/ResetButton.tsx)。重置按钮采用默认描边，电脑端在文字前显示圆形箭头，手机端只显示图标并保留多语言操作名称。
- 新增和编辑复用同一个表单，按记录主键和打开次数初始化。打开新增时清除旧值，编辑时回填，校验失败聚焦错误字段。提交期间防重复，失败保留输入，成功只更新受影响区域并保留筛选、页签、滚动位置与父级详情。排序、汇总或分页边界不确定时后台核对当前页。

## 一级页签

- 基础、业务、财务三个前端的列表页只有一组一级页签时，统一使用 [PageTabs](../web/shared/components/PageTabs.md)。页签放在查询区上方，紧接页面顶部。状态筛选和独立列表切换均适用。
- 页签栏使用主题表面色，两端各留 `12px`，与查询区对齐，底部外边距为零。选中项使用主题主色和 `3px` 圆角下划线。页面不再重复设置页签间距、等宽分栏或分隔线。
- 设置、同步等整页操作放在 `tabBarExtraContent`，随阅读方向靠末端排列。窄屏优先缩短操作区并保留可访问名称，长页签由组件内部滚动，避免页面横向溢出。
- 多级联动页签、并列的多组筛选、流程进度条、抽屉和详情内部的页签沿用各自布局。

## 弹窗与抽屉

- 编辑抽屉优先复用 EditorDrawer，分组用 FormSection，连续新增用 ContinueAdding。新增成功且选择继续时重置表单。编辑成功关闭编辑层。关闭后恢复触发位置的焦点。参数与示例见 [EditorDrawer](../web/shared/components/EditorDrawer.md)。

管理工作台和业务系统的弹窗都停在浏览器内容区正中。`ThemeBoundary` 已设置 `modal={{ centered: true }}`，`<Modal>` 和 `Modal.confirm` 都会继承。

不要按物理屏幕重新计算位置。不要读取 `screenY`、`screen.height` 或浏览器工具栏高度来改弹窗 `top`，也不要给弹窗写 `style.top`。

```tsx
// 沿用主题边界的 centered 设置
<Modal open={open} title="新增用户" onCancel={close}>
  {form}
</Modal>

// 禁止按物理屏幕位置偏移
<Modal open={open} style={{ top: screenCenterShift(height) }} />
```

`Popconfirm` 贴着触发按钮，抽屉从侧边滑出。

## 后台页面布局

- 所有前端的后台页面（含首页与非列表页）复用 [BasicLayout](../web/shared/layouts/BasicLayout.module.css) 和 [HeaderBar](../web/shared/layouts/HeaderBar.module.css)。浅色桌面端（宽度 ≥ 768px）使用浅灰蓝侧栏（宽 `200px`、折叠 `52px`）、`44px` 精简顶栏（右侧工具入口图标+Tooltip 化）、白色工作区和中性浅灰表头。内容区四周 `0px`，页面直接铺到顶栏、侧栏与窗口边缘，无需添加列表标记。
- 常规表单输入框、下拉框、日期框和按钮在两种主题下均使用 `10px` 圆角，菜单使用主题圆角（浅色 `10px`、深色 `5px`），自定义控件可使用 `var(--app-radius)`。浅色主题下，当前目录的文字、图标和箭头随选中项变蓝，选中项使用浅蓝圆角底，左侧不加竖线。
- 三个前端统一使用标准桌面尺寸。正文与页签文字 `14px`，页签上下内边距 `12px`、间隔 `24px`。常规单行表单控件、查询框和按钮统一高 `40px`，由共享主题控制。表格行内小按钮高 `32px`，多行输入按内容调整高度。查询、重置和新增保留主题配色。查询区内边距 `12px`，控件间距 `8px`，工具栏内边距 `8px 12px`。通用表格行高 `46px`，多语言内容允许撑高，分页栏最小高度 `54px`。移动端（`< 768px`）保持 `44px` 触控尺寸与卡片布局。
- 页面的最外层不加留白、圆角、灰底或阴影。并排面板紧贴，用 1px 的 `var(--app-divider)` 分隔，改为上下排列时使用横向分隔线。LinkWinBase 与 LinkWinBzss 首页统一满铺布局。深色主题和手机端沿用各自布局。
- 两个前端的编辑抽屉在桌面和手机上均为一个字段一行，折叠分组内也保持单列，默认桌面宽度为 520px。普通弹窗在桌面端超过 6 个字段时启用双列紧凑网格（宽 680px），长文本、复选框组与折叠分组自动通栏。
- 普通桌面列表传入稳定 `resourceKey` 时，[DataList](../web/shared/components/DataList/index.tsx) 与 [useListPreferences](../web/shared/hooks/useListPreferences.ts) 自动持久化列显隐、列顺序、手动列宽与每页条数（`20 / 50 / 100`）。

- 所有复选框沿用 `web/shared/index.css` 的直角方形样式，页面和局部主题不单独设置复选框圆角。单选框和开关保留各自的样式。

## 公共列表组件

两端布局复用 [DataList](../web/shared/components/DataList/) 的公共能力。

- [index.tsx](../web/shared/components/DataList/index.tsx) 统一查询、分页、加载、错误重试、滚动条和布局切换。宽度达到 768 CSS 像素时显示表格，低于 768 时显示卡片，同一时间只挂载一种布局。
- [DesktopTable.tsx](../web/shared/components/DataList/DesktopTable.tsx) 处理列宽、长文本、右侧固定操作、可选固定表头及树形展开。
- [MobileCards.tsx](../web/shared/components/DataList/MobileCards.tsx) 按列生成卡片，支持标题、树形缩进和自定义内容。配色使用主题变量。
- [types.ts](../web/shared/components/DataList/types.ts) 定义组件参数。新增通用能力在公共组件内实现，避免复制到各前端。

## 业务接入

列表记录的 id 必须稳定且唯一。非树形桌面表格自动将 ID 固定在最左侧，已有 id 列会复用，无需重复配置。树形表格和手机卡片保留业务字段顺序。列的 render 接收整条记录。查询时重置页码，分页的 onChange 接收页码和每页数量。

```tsx
import DataList from '@shared/components/DataList'

;<DataList
  dataSource={rows}
  columns={[{ key: 'name', title: '名称', render: (row) => row.name }]}
  cardTitle="name"
  onSearch={search}
  onCreate={create}
  onEdit={edit}
  onDelete={remove}
  page={{ current, size, total, onChange: changePage }}
  loading={loading}
  error={error}
  retry={reload}
/>
```

- 标准查询使用 onSearch 和 onCreate，复杂查询传 filters。普通编辑删除同时传 onEdit 和 onDelete，特殊权限、二次确认或附加动作使用 actions 与 ListActions。cardContent 接收记录和操作区，负责卡片内部布局。
- 树形列表参考 [基础系统 CRUD](../web/LinkWinBase/src/pages/Crud/ResourceCrudPage.tsx)，子级数据使用 children。独立页签各自维护业务状态，展示结构相同的页面复用配置。
- 已有单布局列表在增加另一端或改造列表时统一接入。

## 主题与配色

所有现有及新增前端共用同一套主题实现。浅色主题使用蓝色，深色主题使用墨绿背景、浅绿色操作色和橙色菜单指示条。统一配置位于 [palette.ts](../web/shared/theme/palette.ts)、[config.ts](../web/shared/theme/config.ts)、[theme.ts](../web/shared/store/theme.ts) 和 [ThemeBoundary.tsx](../web/shared/components/ThemeBoundary.tsx)。

- 各前端入口直接引入 `@shared/index.css`，使用 `@shared/components/ThemeBoundary` 包裹根组件，并配置 `ConfigProvider.config({ holderRender: (children) => <ThemeBoundary>{children}</ThemeBoundary> })` 使静态消息与确认框继承主题。`index.html` 的首屏防闪烁底色与存储键（`linkwin-theme`）须与共享色板和主题状态保持一致，且 `<body>` 必须标注唯一 `data-app="<app-id>"` 以隔离各系统的最近访问与列表偏好存储。
- [ESLint](../web/scripts/eslint.mjs) 与 `npm run check:theme` 自动检查以下限制。
  - 禁止在单个前端内新建 `src/theme/`、`src/store/theme.ts` 或本地 `ThemeBoundary` 转发文件。
  - 禁止在业务前端代码中覆写 `<ConfigProvider theme={...}>` 或 `ConfigProvider.config({ theme })`（仅 `web/shared/` 维护全局主题，`<ConfigProvider componentDisabled>` 等非主题属性不受限）。
  - 禁止在 CSS 或 JS `setProperty` 中覆写 `--app-*`、`--ant-*`、`--login-*` 全局主题变量。
  - 禁止在业务及公共组件 CSS / TS / TSX 中硬编码颜色（十六进制、`rgb()` / `rgba()` / `hsl()`、样式对象与颜色属性中的具名色值，以及 `var(--xxx, #fallback)` 中的硬编码回退色）。[theme-baseline.json](../web/scripts/theme-baseline.json) 存量已清零，禁止新增。
- 按以下顺序选用配色。
  1. CSS Modules 优先使用下表中的 `--app-*` 变量（半透明层次可用 `color-mix(in srgb, var(--app-accent) 16%, transparent)`）。
  2. TS / TSX 需要动态读取主题色时使用 Ant Design 的 `theme.useToken()`。
  3. `<Tag>` 等状态标签优先使用 Ant Design 预设语义或色阶名（`success`、`warning`、`error`、`processing`、`default` 或 `blue`、`green`、`orange`、`red`、`cyan`），禁止传入硬编码十六进制色值。

| 用途                 | 可用 CSS 变量（由 `shared/theme/palette.ts` 统一注入）                                                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 页面与表面           | `--app-bg`、`--app-surface`、`--app-elevated`、`--app-sidebar`、`--app-loading-mask`                                                                                                        |
| 文字与标题           | `--app-heading`、`--app-text-strong`、`--app-text`、`--app-text-secondary`、`--app-text-placeholder`                                                                                        |
| 边框与分隔           | `--app-border`、`--app-divider`                                                                                                                                                             |
| 品牌与交互           | `--app-accent`、`--app-primary`、`--app-accent-bg`、`--app-button`、`--app-button-hover`、`--app-on-button`、`--app-nav-hover`、`--app-nav-selected`、`--app-menu-indicator`、`--app-focus` |
| 退出、授权与新增子级 | `--app-logout`、`--app-grant`、`--app-grant-hover`、`--app-grant-bg`、`--app-add-child`、`--app-add-child-hover`、`--app-add-child-bg`                                                      |
| 表格、警示与滚动条   | `--app-table-header`、`--app-table-heading`、`--app-row-hover`、`--app-warning`、`--app-scroll-track`、`--app-scroll-thumb`、`--app-scroll-thumb-hover`                                     |

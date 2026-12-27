# LinkWin 前端开发规范

适用于 web 下所有现有及新增的前端。新项目在开发说明中链接本文件，将 `@shared` 指向 web/shared，沿用现有应用的 TypeScript 路径映射和 Vite 依赖去重配置。

LinkWinBase 和 LinkWinBzss 均使用 React、TypeScript、Ant Design 和 Vite，`@/` 指向项目的 `src/`。在目标前端目录执行 `npm ci` 安装依赖，执行 `npm run dev` 启动开发服务。页面和组件使用相邻的 `*.module.css`。

## 代码与目录

- 所有复选框沿用 `web/shared/index.css` 的直角方形样式，页面和局部主题不单独设置复选框圆角。单选框和开关保留各自的样式。

- 使用两个项目相同的 Prettier 设置。2 空格缩进、LF 换行、普通字符串单引号、JSX 属性双引号、不加分号和尾逗号，建议行宽 100。仅格式化本次修改的文件。
- 组件、类型、接口用 PascalCase，函数、变量与 CSS Modules 类名用 camelCase。事件属性用 `onSave`，处理函数用 `handleSave`，布尔状态用 `isOpen`、`hasPermission` 等能够表达含义的名称。组件文件与主组件同名，页面入口为 `index.tsx`，自定义 Hook 使用 `useXxx.ts`。路由各段用小写短横线，例如 `/base/supplier-types`。
- `@/` 只引用当前项目，跨项目复用代码放在 `@shared/`。普通业务类型用 .ts，环境声明用 .d.ts，纯类型用 `import type`。不使用显式 any、非空断言或强制类型断言绕开检查。外部未知数据按 unknown 接收并校验。不要用宽泛索引签名代替业务字段。
- 两个项目的应用源码使用[同一套 ESLint 规则](./scripts/eslint.mjs)。独立业务页目录 `src/pages/<Module>/<Entity>Page/` 下每个 TS/TSX 文件上限 600 行、每个函数 350 行（均不计空行和纯注释行），函数圈复杂度上限 40（modified 模式）。优先按职责拆分表单、请求、列定义与状态，不通过压缩行数或禁用规则过检。
- Hook 只在组件或自定义 Hook 顶层调用。依赖数组包含实际使用的响应式数据，派生值直接计算。订阅、计时器和异步请求处理清理，避免旧结果覆盖新查询。只在确有需要时缓存计算或回调。

## 接口、错误与日志

- 业务接口放在 `src/api/<Module>/<Entity>.ts`，传输类型放在 `src/types/<Module>/<Entity>.ts`，模块与实体采用 PascalCase，跟随对应控制器。城市示例见 [Basc/City API](./LinkWinBase/src/api/Basc/City.ts) 和 [City DTO](./LinkWinBase/src/types/Basc/City.ts)。通用协议与工具归入 `Common`。通过当前应用已有的请求层处理鉴权、响应解包和 401，业务函数暴露具体参数、返回值和必要的取消信号。页面和展示组件调用业务 API，避免直接拼接接口地址、读取令牌或重复封装请求。接口层和传输类型不能反向依赖页面、展示组件或表单。
- 和后端核对字段名、主键、可空值、分页及排序。区分空值、0 和 false。表单模型与 DTO 分开，集中维护转换与校验。前端权限控制操作入口，服务端仍需鉴权。
- 区分空数据与请求失败。加载失败保留条件并提供重试，取消或过期请求不弹错，同一次失败只提示一次。用户提示说明可采取的操作。需要排查时仅记录模块、动作、错误码、请求标识等必要信息。禁止将密码、令牌、原始请求响应、个人资料写入日志或提交到仓库。

## 时区与日期

- Base、Bzss 共用顶栏的 TimeZoneSwitcher 和 [timeZone.ts](./shared/timeZone.ts)。用户偏好来自登录会话，空值表示跟随浏览器。用 `useLanguage().timeZone` 订阅当前 IANA 时区，切换后重新计算展示和统计，不刷新整页。
- UTC 时间点用 `formatInstant` 显示。后端返回的无偏移 SQL 时间按 UTC 解析，有 Z 或偏移的时间按其实际时刻解析。列表、卡片、详情和 CSV 导出使用相同规则。禁止截取原始时间伪装为当地时间或写死小时差。
- 日期时间输入用 `wallToUtc` 转换再提交。统计区间使用当地起点和下一个当地起点，分别换算为 UTC，左闭右开。按日、月和星期分组时同时提交 `timeZone`，将其纳入缓存与请求依赖。生日、业务日期、有效日期等日历字段只传 `YYYY-MM-DD`，不换算时区。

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

- 标准关键字查询使用 DataList 的 `onSearch`，内置[共用查询栏](./shared/components/SearchBar.tsx)。组合查询用 `filters` 传入 SearchBar，附加条件作为 children，业务按钮放入 actions。业务页管理查询值和页码。受控模式同时传 value 和 onChange。重置时组件清空关键字，页面清理其他条件并查询第一页。查询框占满同行剩余宽度，手机端与查询、重置等按钮保持单行。停止输入 300ms 后自动查询，输入法组词时暂停，清空即查，回车或点击查询立即执行。重置和卸载取消待执行查询。复杂筛选表单复用 useAutoSearch。
- 新增和编辑复用同一个表单，按记录主键和打开次数初始化。打开新增时清除旧值，编辑时回填，校验失败聚焦错误字段。提交期间防重复，失败保留输入，成功只更新受影响区域并保留筛选、页签、滚动位置与父级详情。排序、汇总或分页边界不确定时后台核对当前页。
- 普通对话框沿用 ThemeBoundary 的 centered，不按物理屏幕计算 top。编辑抽屉优先复用 EditorDrawer，分组用 FormSection，连续新增用 ContinueAdding。新增成功且选择继续时重置表单；编辑成功关闭编辑层。关闭后恢复触发位置的焦点。
- 通用文字从 `@shared/i18n/useLanguage` 获取，优先复用已有键，新增公共键提供中文、英文、阿拉伯文回退。多语言业务字段复用 MultiLangInput 和 MultiLangText，保留其他语言的值。布局优先使用逻辑方向属性，检查长文案和从右向左布局。
- 新增或修改可复用组件时同步维护管理工作台的组件目录、交互预览、手册、源码映射与测试。演示用本地数据，不写入真实业务系统。

## 提交与审查

- 每次提交聚焦一件事，提交说明写清模块、动作和目的，例如“查询栏：统一供应商筛选和重置”。提交前核对暂存差异，不混入其他任务、凭据、业务数据、构建产物或临时测试文件。
- 评审说明列出影响页面、接口和权限变化、已跑测试、未覆盖风险。改动界面提供关键尺寸截图。检查错误恢复、重复提交、未保存输入、窄屏和明暗主题。修改共用能力时核对两个前端。
- 在目标项目执行 `npm run check`。修改页面生成器时，两个项目均安装依赖后从任一项目执行 `npm run test:pages`；修改主题检查脚本时执行 `npm run test:theme`。浏览器回归单独执行 `npm run test:e2e`，模拟接口不能代替真实联调。
- ESLint 零警告。两个项目都执行 `npm run lint:strict`，禁止添加错误豁免或按文件增加配额。布局、交互、翻译、日志和评审规范仍要结合测试与人工审查。

## 主题与配色

所有现有及新增前端共用同一套主题实现。浅色主题使用蓝色，深色主题使用墨绿背景、浅绿色操作色和橙色菜单指示条。统一配置位于 [palette.ts](./shared/theme/palette.ts)、[config.ts](./shared/theme/config.ts)、[theme.ts](./shared/store/theme.ts) 和 [ThemeBoundary.tsx](./shared/components/ThemeBoundary.tsx)。

- **入口接入**：各前端入口直接引入 `@shared/index.css`，使用 `@shared/components/ThemeBoundary` 包裹根组件，并配置 `ConfigProvider.config({ holderRender: (children) => <ThemeBoundary>{children}</ThemeBoundary> })` 使静态消息与确认框继承主题；`index.html` 的首屏防闪烁底色与存储键（`linkwin-theme`）须与共享色板和主题状态保持一致，且 `<body>` 必须标注唯一 `data-app="<app-id>"` 以隔离各系统的最近访问与列表偏好存储。
- **严禁事项**（由 [ESLint](./scripts/eslint.mjs) 与 `npm run check:theme` 自动拦截）：
  - 禁止在单个前端内新建 `src/theme/`、`src/store/theme.ts` 或本地 `ThemeBoundary` 转发文件。
  - 禁止在业务前端代码中覆写 `<ConfigProvider theme={...}>` 或 `ConfigProvider.config({ theme })`（仅 `web/shared/` 维护全局主题；`<ConfigProvider componentDisabled>` 等非主题属性不受限）。
  - 禁止在 CSS 或 JS `setProperty` 中覆写 `--app-*`、`--ant-*`、`--login-*` 全局主题变量。
  - 禁止在业务及公共组件 CSS / TS / TSX 中硬编码颜色（十六进制、`rgb()` / `rgba()` / `hsl()`、样式对象与颜色属性中的具名色值，以及 `var(--xxx, #fallback)` 中的硬编码回退色）。[theme-baseline.json](./scripts/theme-baseline.json) 存量已清零，禁止新增。
- **配色选用顺序**：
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

## 后台页面布局（方案三）

- 所有前端的后台页面（含首页与非列表页）复用 [BasicLayout](./shared/layouts/BasicLayout.module.css) 和 [HeaderBar](./shared/layouts/HeaderBar.module.css)。浅色桌面端（宽度 ≥ 768px）使用浅灰蓝侧栏（宽 `200px`、折叠 `52px`）、`44px` 精简顶栏（右侧工具入口图标+Tooltip 化）、白色工作区和中性浅灰表头。内容区四周 `0px`，页面直接铺到顶栏、侧栏与窗口边缘，无需添加列表标记。
- 常规表单输入框、下拉框、日期框和按钮在两种主题下均使用 `10px` 圆角，菜单使用主题圆角（浅色 `10px`、深色 `5px`），自定义控件可使用 `var(--app-radius)`。浅色主题下，当前目录的文字、图标和箭头随选中项变蓝，选中项使用浅蓝圆角底，左侧不加竖线。
- 两个前端统一使用标准桌面尺寸。正文与页签文字 `14px`，页签上下内边距 `12px`、间隔 `24px`。常规单行表单控件、查询框和按钮统一高 `40px`，由共享主题控制。表格行内小按钮高 `32px`，多行输入按内容调整高度。查询、重置和新增保留主题配色。查询区内边距 `12px`，控件间距 `8px`，工具栏内边距 `8px 12px`。通用表格行高 `46px`，多语言内容允许撑高，分页栏最小高度 `54px`。移动端（`< 768px`）保持 `44px` 触控尺寸与卡片布局。
- 页面的最外层不加留白、圆角、灰底或阴影。并排面板紧贴，用 1px 的 `var(--app-divider)` 分隔，改为上下排列时使用横向分隔线。LinkWinBase 与 LinkWinBzss 首页统一满铺布局；深色主题和手机端沿用各自布局。
- 两个前端的编辑抽屉在桌面和手机上均为一个字段一行，折叠分组内也保持单列，默认桌面宽度为 520px。普通弹窗在桌面端超过 6 个字段时启用双列紧凑网格（宽 680px），长文本、复选框组与折叠分组自动通栏。
- 普通桌面列表传入稳定 `resourceKey` 时，[DataList](./shared/components/DataList/index.tsx) 与 [useListPreferences](./shared/hooks/useListPreferences.ts) 自动持久化列显隐、列顺序、手动列宽与每页条数（`20 / 50 / 100`）。

## 业务页面分层与路由

LinkWinBase 和 LinkWinBzss 的独立业务列表统一按后端控制器的模块和资源命名。以 `tb_Basc_City` 为例，`Controllers/Basc/CityController.cs` 对应 `src/pages/Basc/CityPage/`。目录使用 PascalCase，模块取实体前缀或控制器所属业务域，保留 `Basc`、`Base` 的区别。同名资源按模块区分，如 `FinsCg/BjInfoPage` 和 `FinsXs/BjInfoPage`。菜单分组、标题或翻译变化不影响目录和地址。

- `index.tsx` 为唯一页面主入口，默认导出页面，统一管理请求、筛选、页签、分页、权限、选中、展开和保存。可拆出同目录的编辑表单、类型、hooks 和测试。详情和编辑留在所属页面。
- `DesktopTable.tsx` 提供桌面表格或列定义，`MobileCards.tsx` 提供手机卡片或展示配置。两个文件均只负责展示与事件回调，不直接请求接口。入口或入口引用的业务面板实际使用两个布局，共用 `index.module.css`。
- 页面地址为 `/<小写模块>/<短横线资源名>`，如 `/basc/city`、`/base/serv4-item-attn`。使用后端资源原名，不额外复数化。菜单只存页面路径，不含域名、HashRouter 的 `#` 或网关前缀。
- API 使用 `/api/<小写模块>/<短横线资源名>`，按控制器声明追加 ID 或动作。请求时按服务选择网关前缀，如两个前端的城市接口均走 `/base/api/basc/city`。权限项保存 HTTP 方法和服务端模板，如 `GET /api/basc/city/{id}`。
- 新增时在目标前端运行 `npm run generate:page -- Basc/Region /basc/region 区域信息`，后两个参数可省略。生成器登记 `src/businessPages.json`，清单名称使用 `Basc/RegionPage`。执行 `npm run check:pages` 校验目录、路由、布局引用、接口与类型位置。独立业务页面之间禁止直接导入，多个页面复用的组件与样式移至 `src/components/<功能名>/`，保留每个页面的入口、电脑布局、手机布局和样式文件。参考 [单据编码](./LinkWinBase/src/pages/Basc/CodexPage/) 和 [选项管理](./LinkWinBase/src/pages/Basc/OptionPage/)。
- 同步路由、详情跳转、API 调用、测试和种子数据。按应用核对 `tb_Auth_AppsMenu.RoutePath`、`Redirect`、功能绑定及 `tb_Auth_CrudItem.Method`、`ApiPath`。只改路径时保留菜单、功能和授权关联 ID，先预检冲突，停旧服务后在事务中迁移，再发布对应版本。参见 [模块路由迁移](../doc/sql/ModuleRoutes.sql)。
- 登录、首页、组件展示和共用渲染器沿用专用目录。已有通用资源注册表仅供维护，禁止为新增业务列表扩大豁免或新增单文件入口。

## 公共列表组件

两端布局复用 [DataList](./shared/components/DataList/) 的公共能力。

- [index.tsx](./shared/components/DataList/index.tsx) 统一查询、分页、加载、错误重试、滚动条和布局切换。宽度达到 768 CSS 像素时显示表格，低于 768 时显示卡片，同一时间只挂载一种布局。
- [DesktopTable.tsx](./shared/components/DataList/DesktopTable.tsx) 处理列宽、长文本、右侧固定操作、可选固定表头及树形展开。
- [MobileCards.tsx](./shared/components/DataList/MobileCards.tsx) 按列生成卡片，支持标题、树形缩进和自定义内容。配色使用主题变量。
- [types.ts](./shared/components/DataList/types.ts) 定义组件参数。新增通用能力在公共组件内实现，避免复制到各前端。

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
- 树形列表参考 [基础系统 CRUD](./LinkWinBase/src/pages/Crud/ResourceCrudPage.tsx)，子级数据使用 children。独立页签各自维护业务状态，展示结构相同的页面复用配置。
- 已有单布局列表在增加另一端或改造列表时统一接入。

## 验证

交付前运行 `npm run build`，依次执行页面结构检查、主题一致性检查、TypeScript 检查和 Vite 构建。单独检查目录、文件、路由和布局引用可运行 `npm run check:pages`，单独检查主题接入与硬编码颜色可运行 `npm run check:theme`。新增页面检查浅色桌面首屏，确保页面外距不随嵌入组件变化。

覆盖 767 与 768 像素边界、窄屏、深浅主题、空态、查询、分页和操作入口。切换布局时保留查询、页码、页签和未提交的表单，避免重复请求。树形列表检查展开、收起和父子级操作。按项目约定局部更新，失败时保留输入。修改公共组件时验证所有接入前端的类型、构建和相关回归用例。

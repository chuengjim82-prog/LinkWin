# LinkWin 前端页面开发规范

适用于 web 下所有现有及新增的前端。新项目在开发说明中链接本文件，将 `@shared` 指向 web/shared，沿用现有应用的 TypeScript 路径映射和 Vite 依赖去重配置。

LinkWinBase 和 LinkWinBzss 均使用 React、TypeScript、Ant Design 和 Vite，`@/` 指向项目的 `src/`。在目标前端目录执行 `npm ci` 安装依赖，执行 `npm run dev` 启动开发服务。页面和组件使用相邻的 `*.module.css`。

## 后台页面布局（方案三）

- 所有前端的后台页面（含非列表页）复用 [BasicLayout](./shared/layouts/BasicLayout.module.css) 和 [HeaderBar](./shared/layouts/HeaderBar.module.css)。浅色桌面端（宽度 ≥ 768px）使用浅灰蓝侧栏、白色工作区和中性浅灰表头。内容区四周 0px，页面直接铺到顶栏、侧栏与窗口边缘，无需添加列表标记。
- 页面的最外层不加留白、圆角、灰底或阴影。并排面板紧贴，用 1px 的 `var(--app-divider)` 分隔，改为上下排列时使用横向分隔线。保留控件和文字需要的内部间距，查询区内边距 12px，表格贴边。内部预览框、按钮和输入框可保留圆角。
- 现有首页仪表盘由布局层用 `data-dashboard` 保留留白。深色主题和手机端沿用各自布局。

## 新增业务列表

新增业务列表必须使用独立目录，参考 [单据编码](./LinkWinBase/src/pages/CodexPage/)。在目标前端目录运行 `npm run generate:page -- Supplier /supplier 供应商`。省略后两个参数时默认使用短横线路径和英文标题。生成器自动登记 `src/businessPages.json`，业务接口、菜单与授权需按需求配置。

- `src/pages/XxxPage/index.tsx` 统一管理请求、筛选、页签、页码、权限、选中、展开、表单及保存，引用两个布局和 `index.module.css`。可在同目录扩展表单、类型、hooks 和测试。
- `DesktopTable.tsx` 提供桌面列或表格，`MobileCards.tsx` 提供手机卡片。两者只处理展示和事件回调，不直接调用接口。
- 旧目录和旧资源注册表仅供维护，禁止为新页面扩大豁免名单或新增单文件入口。登录、仪表盘、单据详情等非列表页面按实际业务组织。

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

<DataList
  dataSource={rows}
  columns={[{ key: 'name', title: '名称', render: row => row.name }]}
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
- 树形列表参考 [基础系统 CRUD](./LinkWinBase/src/pages/Crud/ResourceCrudPage.tsx)，子级数据使用 children。多级选项参考 [选项管理](./LinkWinBzss/src/pages/OptionsPage.tsx)。独立页签各自维护业务状态，展示结构相同的页面复用配置。
- 已有单布局列表在增加另一端或改造列表时统一接入。

## 验证

交付前运行 `npm run build`，依次执行页面结构检查、TypeScript 检查和 Vite 构建。单独检查目录、文件、路由和布局引用可运行 `npm run check:pages`。新增页面检查浅色桌面首屏，确保页面外距不随嵌入组件变化。

覆盖 767 与 768 像素边界、窄屏、深浅主题、空态、查询、分页和操作入口。切换布局时保留查询、页码、页签和未提交的表单，避免重复请求。树形列表检查展开、收起和父子级操作。按项目约定局部更新，失败时保留输入。修改公共组件时验证所有接入前端的类型、构建和相关回归用例。

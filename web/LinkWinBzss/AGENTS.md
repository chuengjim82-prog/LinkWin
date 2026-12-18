# LinkWinBzss 前端开发约定

列表页面遵循[前端统一开发规范](../AGENTS.md)。通用列表参考 [ResourcePage](./src/pages/ResourcePage.tsx) 和[布局目录](./src/pages/ResourcePage/)。

本文件适用于 `web/LinkWinBzss/`。业务系统前端使用 React、TypeScript、Ant Design 和 Vite，`@/` 指向本目录的 `src/`。以下命令均在本目录执行。

## 开发与验证

- 首次安装依赖运行 `npm ci`。运行 `npm run dev` 后访问 `http://127.0.0.1:6680`。开发服务启用了 `strictPort`，端口被占用时启动会失败。
- 运行 `npm run build` 可依次执行 TypeScript 严格类型检查和 Vite 生产构建。运行 `npm run preview` 可预览构建产物。运行 `npm run check` 执行 ESLint、Prettier、Node 测试和构建，`npm run test:e2e` 使用 6518 端口和模拟接口执行 Playwright 测试。登录、会话失效与资源读写等行为需按改动范围另行验证。
- 联调前核对 `.env.development` 的 `VITE_API_BASE_URL`。登录请求走 `/base/api/auth/login`，业务请求走 `/bzss/api`。网关地址为空时，Vite 将 `/base/api` 和 `/bzss/api` 转发到本地网关 6600。

## 资源页面与接口

- [应用入口](./src/App.tsx) 使用 BrowserRouter。`/login` 是登录页，其余路径由 [Shell](./src/layouts/Shell.tsx) 按资源 `key` 匹配。无会话时进入登录页，已登录且路径未匹配时进入 `/countries`。
- 新增通用 CRUD 页面时，在 [资源表](./src/resources.ts) 登记 `key`、`title`、`path`、`columns` 和 `fields`。例如国家的 `key` 是 `countries`，页面地址为 `/countries`，其 `path` 是 `/base/countries`，最终请求 `/bzss/api/base/countries`。菜单随资源表生成，菜单图标在 Shell 的 `menuIcons` 中维护。
- [ResourcePage](./src/pages/ResourcePage.tsx) 复用 [DataListLayout](./src/components/DataListLayout.tsx) 展示列表，统一处理分页、增改删和表单值转换。分页请求使用 `page`、`size` 和可选的 `keyword`，读取 `items` 和 `total`。调整字段时，对照 [Bzss 控制器](../../src/LinkWin.Api.Bzss/Controllers/) 和 [Bzss DTO](../../src/LinkWin.Dtos.Bzss/) 核对字段名、类型和空值语义。
- 接口请求复用 [api.ts](./src/api.ts) 的 `api<T>`，由它拼接网关地址、附加 Bearer 令牌并解包 `code/message/data`。成功业务码为 `0`。HTTP 状态或业务码为 `401` 时，请求层清除会话并抛出 `ApiError`，页面负责导航和提示。登录、退出和会话读取复用 [session.ts](./src/session.ts)，会话保存在当前标签页的 `sessionStorage`。

## 新增和修改后的局部更新

- 本项目所有页面（含新开发功能）保存成功后只更新受影响的记录或区域。保留原列表、筛选、页签、页码、滚动位置及父级详情。关闭当前编辑层，按原业务流程返回或进入新建单据详情。保存失败时保留已填写的内容。
- 通用列表默认使用 `ResourcePage` 和 `usePagedList.saveRow`。先确认服务端排序和返回的主键。排序、筛选、分页边界、关联名称或统计值无法本地确定时，使用 `syncPage()` 或对应的局部后台请求核对当前页，保留原数据，避免整页重载、全屏遮罩和滚回顶部。手动查询、重置和翻页仍按用户操作执行。
- 验证新增与修改时覆盖桌面和手机，检查保存后显示内容、请求范围以及筛选和滚动位置。

## 样式与主题

- 页面和组件使用相邻的 `*.module.css`，全局样式在 [styles.css](./src/styles.css)。Ant Design 的桌面端、移动端和明暗主题由 [ThemeBoundary](./src/components/ThemeBoundary.tsx) 统一应用，配色和组件配置集中在 `src/theme/`。
- 修改主题存储键或系统主题解析规则时，同步核对 [主题状态](./src/store/theme.ts) 和 [首屏脚本](./index.html)，确保刷新页面时首屏底色与应用主题一致。

# LinkWinBzss 前端开发约定

本项目遵循[LinkWin 前端开发规范](../AGENTS.md)。下文仅补充 LinkWinBzss 的开发约定。

## 开发与验证

- 开发服务地址为 `http://127.0.0.1:6680`。开发服务启用了 `strictPort`，端口被占用时启动会失败。
- 运行 `npm run preview` 可预览构建产物。运行 `npm run check` 执行 ESLint、Prettier、Node 测试和构建，`npm run test:e2e` 使用 6518 端口和模拟接口执行 Playwright 测试。登录、会话失效与资源读写等行为需按改动范围另行验证。
- 联调前核对 `.env.development` 的 `VITE_API_BASE_URL`。登录请求走 `/base/api/auth/login`，业务请求走 `/bzss/api`。网关地址为空时，Vite 将 `/base/api` 和 `/bzss/api` 转发到本地网关 6600。

## 页面目录

按[两个前端共用的分层与路由规范](../AGENTS.md#业务页面分层与路由)生成、登记和检查页面。

| 模块                                                          | 业务范围                                                          |
| ------------------------------------------------------------- | ----------------------------------------------------------------- |
| [Basc](./src/pages/Basc/)                                     | 币种、公司、国家、城市，调用 Base 服务                            |
| [Base](./src/pages/Base/)                                     | 客户、收货地址、供应商、提单收件人、清关授权码、产品服务与状态    |
| [Finis](./src/pages/Finis/)                                   | 费用项目与费用单位共用 FeeItemPage，业务收支项目使用 FeeItemXPage |
| [FinsCg](./src/pages/FinsCg/) · [FinsXs](./src/pages/FinsXs/) | 采购与销售报价，各自包含 BjInfoPage 和 BjTplInfoPage              |
| [Order](./src/pages/Order/)                                   | 海运订单列表、编辑、附件和详情归入 SeaOrderPage                   |

## 资源页面与接口

- [应用入口](./src/App.tsx) 使用 `createBrowserRouter`。`/login` 是登录页，其余路径由 [Shell](./src/layouts/Shell.tsx) 分发。业务页面按[业务页面清单](./src/businessPages.json)匹配，报价详情和订单新增沿用所属列表的入口与菜单高亮。无会话时进入登录页，已登录且路径未匹配时进入 `/home`。
- [ResourcePage](./src/components/Resource/ResourcePage.tsx) 复用 [DataList](../shared/components/DataList/index.tsx) 展示列表，统一处理分页、增改删和表单值转换。分页请求使用 `page`、`size` 和可选的 `keyword`，读取 `items` 和 `total`。调整字段时，对照 [Bzss 控制器](../../src/LinkWin.Api.Bzss/Controllers/) 和 [Bzss DTO](../../src/LinkWin.Dtos.Bzss/) 核对字段名、类型和空值语义。
- 接口请求复用 [api.ts](./src/api.ts) 的 `api<T>`，由它拼接网关地址、附加 Bearer 令牌并解包 `code/message/data`。成功业务码为 `0`。HTTP 状态或业务码为 `401` 时，请求层清除会话并抛出 `ApiError`，页面负责导航和提示。登录、退出和会话读取复用 [session.ts](./src/session.ts)，会话保存在当前标签页的 `sessionStorage`。

## 新增和修改后的局部更新

- 本项目所有页面（含新开发功能）保存成功后只更新受影响的记录或区域。保留原列表、筛选、页签、页码、滚动位置及父级详情。关闭当前编辑层，按原业务流程返回或进入新建单据详情。保存失败时保留已填写的内容。
- 已有 `ResourcePage` 列表使用 `usePagedList.saveRow`。先确认服务端排序和返回的主键。排序、筛选、分页边界、关联名称或统计值无法本地确定时，使用 `syncPage()` 或对应的局部后台请求核对当前页，保留原数据，避免整页重载、全屏遮罩和滚回顶部。手动查询、重置和翻页仍按用户操作执行。
- 验证新增与修改时覆盖桌面和手机，检查保存后显示内容、请求范围以及筛选和滚动位置。

## 样式与主题

- 共用全局样式在 [shared/index.css](../shared/index.css)。Ant Design 的桌面端、移动端和明暗主题由 [ThemeBoundary](../shared/components/ThemeBoundary.tsx) 统一应用，配色和组件配置集中在 [shared/theme/](../shared/theme/)。
- 修改主题存储键或系统主题解析规则时，同步核对 [主题状态](../shared/store/theme.ts) 和 [首屏脚本](./index.html)，确保刷新页面时首屏底色与应用主题一致，并通过 `npm run check:theme` 校验。

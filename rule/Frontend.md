# 前端开发

[开发规范总览](README.md)

适用于 web 下所有现有及新增的前端。新项目在开发说明中链接本文件，将 `@shared` 指向 `web/shared`，沿用现有应用的 TypeScript 路径映射和 Vite 依赖去重配置。

LinkWinBase 和 LinkWinBzss 均使用 React、TypeScript、Ant Design 和 Vite，`@/` 指向项目的 `src/`。在目标前端目录执行 `npm ci` 安装依赖，执行 `npm run dev` 启动开发服务。页面和组件使用相邻的 `*.module.css`。

## 代码与目录

- 使用两个项目相同的 Prettier 设置。2 空格缩进、LF 换行、普通字符串单引号、JSX 属性双引号、不加分号和尾逗号，建议行宽 100。仅格式化本次修改的文件。
- 组件、类型、接口用 PascalCase，函数、变量与 CSS Modules 类名用 camelCase。事件属性用 `onSave`，处理函数用 `handleSave`，布尔状态用 `isOpen`、`hasPermission` 等能够表达含义的名称。组件文件与主组件同名，页面入口为 `index.tsx`，自定义 Hook 使用 `useXxx.ts`。路由各段用小写短横线，例如 `/base/serv4-item-attn`。
- `@/` 只引用当前项目，跨项目复用代码放在 `@shared/`。普通业务类型用 .ts，环境声明用 .d.ts，纯类型用 `import type`。不使用显式 any、非空断言或强制类型断言绕开检查。外部未知数据按 unknown 接收并校验。不要用宽泛索引签名代替业务字段。
- 两个项目的应用源码使用[同一套 ESLint 规则](../web/scripts/eslint.mjs)。独立业务页目录 `src/pages/<Module>/<Entity>Page/` 下每个 TS/TSX 文件上限 600 行、每个函数 350 行（均不计空行和纯注释行），函数圈复杂度上限 40（modified 模式）。优先按职责拆分表单、请求、列定义与状态，不通过压缩行数或禁用规则过检。
- Hook 只在组件或自定义 Hook 顶层调用。依赖数组包含实际使用的响应式数据，派生值直接计算。订阅、计时器和异步请求处理清理，避免旧结果覆盖新查询。只在确有需要时缓存计算或回调。

## 接口、错误与日志

- 业务接口放在 `src/api/<Module>/<Entity>.ts`，传输类型放在 `src/types/<Module>/<Entity>.ts`，模块与实体采用 PascalCase，跟随对应控制器。城市示例见 [Basc/City API](../web/LinkWinBase/src/api/Basc/City.ts) 和 [City DTO](../web/LinkWinBase/src/types/Basc/City.ts)。通用协议与工具归入 `Common`。通过当前应用已有的请求层处理鉴权、响应解包和 401，业务函数暴露具体参数、返回值和必要的取消信号。页面和展示组件调用业务 API，避免直接拼接接口地址、读取令牌或重复封装请求。接口层和传输类型不能反向依赖页面、展示组件或表单。
- 和后端核对字段名、主键、可空值、分页及排序。区分空值、0 和 false。表单模型与 DTO 分开，集中维护转换与校验。前端权限控制操作入口，服务端仍需鉴权。
- 区分空数据与请求失败。加载失败保留条件并提供重试，取消或过期请求不弹错，同一次失败只提示一次。用户提示说明可采取的操作。需要排查时仅记录模块、动作、错误码、请求标识等必要信息。禁止将密码、令牌、原始请求响应、个人资料写入日志或提交到仓库。

## 业务页面分层与路由

LinkWinBase 和 LinkWinBzss 的独立业务列表统一按后端控制器的模块和资源命名。以 `tb_Basc_City` 为例，`Controllers/Basc/CityController.cs` 对应 `src/pages/Basc/CityPage/`。目录使用 PascalCase，模块取实体前缀或控制器所属业务域，保留 `Basc`、`Base` 的区别。同名资源按模块区分，如 `FinsCg/BjInfoPage` 和 `FinsXs/BjInfoPage`。菜单分组、标题或翻译变化不影响目录和地址。

- `index.tsx` 为唯一页面主入口，默认导出页面，统一管理请求、筛选、页签、分页、权限、选中、展开和保存。可拆出同目录的编辑表单、类型、hooks 和测试。详情和编辑留在所属页面。
- `DesktopTable.tsx` 提供桌面表格或列定义，`MobileCards.tsx` 提供手机卡片或展示配置。两个文件均只负责展示与事件回调，不直接请求接口。入口或入口引用的业务面板实际使用两个布局，共用 `index.module.css`。
- 页面地址为 `/<小写模块>/<短横线资源名>`，如 `/basc/city`、`/base/serv4-item-attn`。使用后端资源原名，不额外复数化。菜单只存页面路径，不含域名、HashRouter 的 `#` 或网关前缀。
- 服务端路径、网关前缀与权限模板按 [API 命名与路由](API.md#接口地址与权限同步)区分。
- 新增时在目标前端运行 `npm run generate:page -- Basc/Region /basc/region 区域信息`，后两个参数可省略。生成器登记 `src/businessPages.json`，清单名称使用 `Basc/RegionPage`。执行 `npm run check:pages` 校验目录、路由、布局引用、接口与类型位置。独立业务页面之间禁止直接导入，多个页面复用的组件与样式移至 `src/components/<功能名>/`，保留每个页面的入口、电脑布局、手机布局和样式文件。参考 [单据编码](../web/LinkWinBase/src/pages/Basc/CodexPage/) 和 [选项管理](../web/LinkWinBase/src/pages/Basc/OptionPage/)。
- 同步路由、详情跳转、API 调用、测试和种子数据。按应用核对 `tb_Auth_AppsMenu.RoutePath`、`Redirect`、功能绑定及 `tb_Auth_CrudItem.Method`、`ApiPath`。只改路径时保留菜单、功能和授权关联 ID，先预检冲突，停旧服务后在事务中迁移，再发布对应版本。参见 [模块路由迁移](../doc/sql/ModuleRoutes.sql)。
- 登录、首页、组件展示和共用渲染器沿用专用目录。已有通用资源注册表仅供维护，禁止为新增业务列表扩大豁免或新增单文件入口。

## 共享组件

- 三个前端的单层列表页签统一从 `@shared/components/PageTabs` 导入，遵循[一级页签规范](UI.md#一级页签)。共用列表用 `activeKey` 和 `onChange` 切换筛选，独立列表使用 `items[].children`。页面负责权限、翻译、请求和分页，使用稳定业务编码作为 key。详见 [PageTabs 手册](../web/shared/components/PageTabs.md)。

- 新增或修改可复用组件时同步维护管理工作台的组件目录、交互预览、手册、源码映射与测试。演示用本地数据，不写入真实业务系统。

列表、表单、主题和窄屏适配见 [UI 规范](UI.md)。固定文案和业务名称见[多语言接入](Language.md)，日期输入与显示见[日期与时区](DateTime.md)。修改共用代码后按[前端验证](Testing.md#前端验证)检查所有受影响的应用。

## LinkWinBase 管理端

### 管理端本地开发

- 使用 Node.js 22.13+（22.x）或 24+。开发服务默认地址为 `http://127.0.0.1:6670`。
- 联调先核对 `.env.development` 的 `VITE_API_BASE_URL`。当前默认连接 `http://localhost:6600`，业务请求使用 `/base/api`，文件请求使用 `/file`。使用相对地址 `/api` 时，[Vite 开发代理](../web/LinkWinBase/vite.config.ts) 将 `/api` 转发到 6602，将 `/file` 转发到 6600。前端环境变量会进入客户端产物，密钥应保存在服务端。

### 页面与资源

- 目录和地址遵循[两个前端共用的分层与路由规范](#业务页面分层与路由)。项目使用 HashRouter。[路由表](../web/LinkWinBase/src/router/index.tsx) 从[业务页面清单](../web/LinkWinBase/src/businessPages.json)加载全部业务列表，通配路由只负责未找到页面提示。配置菜单时，`routePath` 填页面路径，例如 `/auth/user`。接口地址在 API 层单独维护。
- 页面和组件调用已绑定具体类型的业务 API。`src/api/Common/Request.ts` 统一处理业务与文件请求的鉴权、响应包装和错误提示。修改登录或 401 处理时，保留请求发出时的会话校验，防止旧请求清除新的登录状态。
- 共用全局样式集中在 [shared/index.css](../web/shared/index.css)。格式化和自动修复仅针对本次修改的文件。

### 组件展示

- 开发和发布环境均使用数据库菜单「开发管理 → 组件展示 / 组件手册」，初始化脚本见 [DeveloperMenus.sql](../doc/sql/DeveloperMenus.sql)。两个页面沿用基础系统登录要求，暂不另设权限。仅开发环境加载原始组件源码。
- 新增或修改可复用组件时，同步更新 [组件目录](../web/LinkWinBase/src/pages/Showcase/catalog.ts) 的适用系统、用法和常用参数，在 [预览](../web/LinkWinBase/src/pages/Showcase/Preview.tsx) 中补充交互示例。预览不得提交业务数据。跨系统模拟示例需标注模拟范围。
- [源码映射](../web/LinkWinBase/src/pages/Showcase/index.tsx) 通过 Vite 读取组件源码。业务系统组件按文件名显式加入，避免导入业务系统运行时。组件目录变化时更新 [展示页测试](../web/LinkWinBase/e2e/showcase.spec.mjs)，运行 `npx playwright test e2e/showcase.spec.mjs` 核对权限、示例、窄屏和深色模式。

### 类型与契约

- `src/types/Common/Api.ts` 维护响应包装与分页协议，业务 DTO 遵循[公共分层规范](#代码与目录)。传输契约独立于组件、表单和 UI 库。内部从具体文件导入，纯类型使用 `import type`。`src/types/index.ts` 仅作类型转导出。
- 表单模型与 `toForm`、`toCreate`、`toUpdate` 放在同一领域表单文件，分别处理编辑值、新增载荷和更新载荷。CRUD 配置类型放在 `src/resources/types.ts`，字段工厂放在 `src/resources/fields.ts`。组件 Props、树节点及选择器展示类型由所属模块维护。

## LinkWinBzss 业务端

### 业务端本地开发

- 开发服务地址为 `http://127.0.0.1:6680`。开发服务启用了 `strictPort`，端口被占用时启动会失败。
- 联调前核对 `.env.development` 的 `VITE_API_BASE_URL`。登录请求走 `/base/api/auth/login`，业务请求走 `/bzss/api`。网关地址为空时，Vite 将 `/base/api` 和 `/bzss/api` 转发到本地网关 6600。

### 页面目录

按[两个前端共用的分层与路由规范](#业务页面分层与路由)生成、登记和检查页面。

| 模块                                                          | 业务范围                                                          |
| ------------------------------------------------------------- | ----------------------------------------------------------------- |
| [Basc](../web/LinkWinBzss/src/pages/Basc/)                                     | 币种、公司、国家、城市，调用 Base 服务                            |
| [Base](../web/LinkWinBzss/src/pages/Base/)                                     | 客户、收货地址、供应商、提单收件人、清关授权码、产品服务与状态    |
| [Finis](../web/LinkWinBzss/src/pages/Finis/)                                   | 费用项目与费用单位共用 FeeItemPage，业务收支定义使用 FeeItemXPage |
| [FinsCg](../web/LinkWinBzss/src/pages/FinsCg/) · [FinsXs](../web/LinkWinBzss/src/pages/FinsXs/) | 采购与销售报价，各自包含 BjInfoPage 和 BjTplInfoPage              |
| [Order](../web/LinkWinBzss/src/pages/Order/)                                   | 海运订单列表、编辑、附件和详情归入 SeaOrderPage                   |

### 资源页面与接口

- [应用入口](../web/LinkWinBzss/src/App.tsx) 使用 `createBrowserRouter`。`/login` 是登录页，其余路径由 [Shell](../web/LinkWinBzss/src/layouts/Shell.tsx) 分发。业务页面按[业务页面清单](../web/LinkWinBzss/src/businessPages.json)匹配，报价详情和订单新增沿用所属列表的入口与菜单高亮。无会话时进入登录页，已登录且路径未匹配时进入 `/home`。
- [ResourcePage](../web/LinkWinBzss/src/components/Resource/ResourcePage.tsx) 复用 [DataList](../web/shared/components/DataList/index.tsx) 展示列表，统一处理分页、增改删和表单值转换。分页请求使用 `page`、`size` 和可选的 `keyword`，读取 `items` 和 `total`。调整字段时，对照 [Bzss 控制器](../src/LinkWin.Api.Bzss/Controllers/) 和 [Bzss DTO](../src/LinkWin.Dtos.Bzss/) 核对字段名、类型和空值语义。
- 接口请求复用 [api.ts](../web/LinkWinBzss/src/api.ts) 的 `api<T>`，由它拼接网关地址、附加 Bearer 令牌并解包 `code/message/data`。成功业务码为 `0`。HTTP 状态或业务码为 `401` 时，请求层清除会话并抛出 `ApiError`，页面负责导航和提示。登录、退出和会话读取复用 [session.ts](../web/LinkWinBzss/src/session.ts)，会话保存在当前标签页的 `sessionStorage`。

### 新增和修改后的局部更新

- 本项目所有页面（含新开发功能）保存成功后只更新受影响的记录或区域。保留原列表、筛选、页签、页码、滚动位置及父级详情。关闭当前编辑层，按原业务流程返回或进入新建单据详情。保存失败时保留已填写的内容。
- 已有 `ResourcePage` 列表使用 `usePagedList.saveRow`。先确认服务端排序和返回的主键。排序、筛选、分页边界、关联名称或统计值无法本地确定时，使用 `syncPage()` 或对应的局部后台请求核对当前页，保留原数据，避免整页重载、全屏遮罩和滚回顶部。手动查询、重置和翻页仍按用户操作执行。

### 样式与主题

- 共用全局样式在 [shared/index.css](../web/shared/index.css)。Ant Design 的桌面端、移动端和明暗主题由 [ThemeBoundary](../web/shared/components/ThemeBoundary.tsx) 统一应用，配色和组件配置集中在 [shared/theme/](../web/shared/theme/)。
- 修改主题存储键或系统主题解析规则时，同步核对 [主题状态](../web/shared/store/theme.ts) 和 [首屏脚本](../web/LinkWinBzss/index.html)，确保刷新页面时首屏底色与应用主题一致，并通过 `npm run check:theme` 校验。

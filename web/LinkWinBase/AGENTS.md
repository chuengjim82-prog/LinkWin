# LinkWinBase 前端开发约定

本项目遵循[LinkWin 前端开发规范](../AGENTS.md)。下文仅补充 LinkWinBase 的开发约定。

## 本地开发

- 使用 Node.js 22.13+（22.x）或 24+。开发服务默认地址为 `http://127.0.0.1:6670`。
- 联调先核对 `.env.development` 的 `VITE_API_BASE_URL`。当前默认连接 `http://localhost:6600`，业务请求使用 `/base/api`，文件请求使用 `/file`。使用相对地址 `/api` 时，[Vite 开发代理](./vite.config.ts) 将 `/api` 转发到 6602，将 `/file` 转发到 6600。前端环境变量会进入客户端产物，密钥应保存在服务端。

## 页面与资源

- 目录和地址遵循[两个前端共用的分层与路由规范](../AGENTS.md#业务页面分层与路由)。项目使用 HashRouter。[路由表](./src/router/index.tsx) 从[业务页面清单](./src/businessPages.json)加载全部业务列表，通配路由只负责未找到页面提示。配置菜单时，`routePath` 填页面路径，例如 `/auth/user`；接口地址在 API 层单独维护。
- 页面和组件调用已绑定具体类型的业务 API。`src/api/Common/Request.ts` 统一处理业务与文件请求的鉴权、响应包装和错误提示。修改登录或 401 处理时，保留请求发出时的会话校验，防止旧请求清除新的登录状态。
- 共用全局样式集中在 [shared/index.css](../shared/index.css)。格式化和自动修复仅针对本次修改的文件。

## 组件展示

- 开发和发布环境均使用数据库菜单「开发管理 → 组件展示 / 组件手册」，初始化脚本见 [DeveloperMenus.sql](../../doc/sql/DeveloperMenus.sql)。两个页面沿用基础系统登录要求，暂不另设权限。仅开发环境加载原始组件源码。
- 新增或修改可复用组件时，同步更新 [组件目录](./src/pages/Showcase/catalog.ts) 的适用系统、用法和常用参数，在 [预览](./src/pages/Showcase/Preview.tsx) 中补充交互示例。预览不得提交业务数据。跨系统模拟示例需标注模拟范围。
- [源码映射](./src/pages/Showcase/index.tsx) 通过 Vite 读取组件源码。业务系统组件按文件名显式加入，避免导入业务系统运行时。组件目录变化时更新 [展示页测试](./e2e/showcase.spec.mjs)，运行 `npx playwright test e2e/showcase.spec.mjs` 核对权限、示例、窄屏和深色模式。

## 类型与契约

- `src/types/Common/Api.ts` 维护响应包装与分页协议，业务 DTO 遵循[公共分层规范](../AGENTS.md)。传输契约独立于组件、表单和 UI 库。内部从具体文件导入，纯类型使用 `import type`；`src/types/index.ts` 仅作类型转导出。
- 表单模型与 `toForm`、`toCreate`、`toUpdate` 放在同一领域表单文件，分别处理编辑值、新增载荷和更新载荷。CRUD 配置类型放在 `src/resources/types.ts`，字段工厂放在 `src/resources/fields.ts`。组件 Props、树节点及选择器展示类型由所属模块维护。
- 普通业务类型使用 `.ts`，环境和第三方模块声明扩展使用 `.d.ts`。为业务对象声明具体字段，对未知外部输入使用 `unknown` 并收窄。遵守 ESLint 对 `any`、类型断言、非空断言及宽泛索引签名的限制。

## 验证

- `npm run check` 依次执行 ESLint、Prettier、编译期契约检查、Node 测试和生产构建（含页面结构与主题一致性检查）。单独验证主题接入与硬编码颜色可运行 `npm run check:theme`，单独验证字段或 DTO 约束可运行 `npm run check:types`；表单转换、树结构、会话及登录恢复逻辑可运行 `npm test`。
- 浏览器回归单独运行。登录流程用 `npm run test:login`，完整用例用 `npm run test:e2e`。Playwright 需要可用的 Chromium，并会在 `127.0.0.1:6517` 启动独立的 Vite 测试服务。用例模拟接口响应，真实后端联调需单独验证。

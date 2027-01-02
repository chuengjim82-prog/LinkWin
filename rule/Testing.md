# 测试与交付

[开发规范总览](README.md)

## 后端测试

在仓库根目录运行 `dotnet test src/LinkWin.sln`。默认跳过 SQL Server 用例。测试项目、环境和隔离库清理见[后端测试说明](../tests/README.md)。

- 修改控制器、DTO 或生成模板时，按改动范围运行 `ControllerNamingTests` 和 `LayerConventionTests`。控制器命名测试无需连接数据库。

```powershell
dotnet test tests/LinkWin.IntegrationTests --filter "FullyQualifiedName~ControllerNamingTests|FullyQualifiedName~LayerConventionTests"
```

## 数据库验证

- 按[建表与字段变更](Database.md#变更验收)检查迁移前后的字段、索引、引用和数据。验证无效引用、跨归属、软删除与回填，检查有无新增物理外键。
- 在允许创建临时数据库的隔离环境中[启用 SQL 测试](../tests/README.md#包含-sql-server-的完整验证)。区分通过、失败和跳过的用例。
- 新增用例时避免假设运行顺序或固定自增编号。SQL 用例使用 `[SqlFact]` 并加入 `[Collection(nameof(TestDatabase))]`，复用测试库和清理逻辑。

## 前端验证

在任一前端运行 `npm run check:i18n` 可扫描管理端、业务端与共享代码的中文文案。使用 `npm run check:i18n -- --report` 更新[扫描报告](../doc/md/FrontendI18n.md)和逐项 CSV。检查只提供复核线索，不能代替切换语言后的页面验证。修改扫描规则后运行 `node --test web/scripts/i18n.test.mjs`（仓库根目录）。

- 在目标项目执行 `npm run check`。修改页面生成器时，两个项目均安装依赖后从任一项目执行 `npm run test:pages`。修改主题检查脚本时执行 `npm run test:theme`。浏览器回归单独执行 `npm run test:e2e`，模拟接口不能代替真实联调。
- ESLint 零警告。两个项目都执行 `npm run lint:strict`，禁止添加错误豁免或按文件增加配额。布局、交互、翻译、日志和评审规范仍要结合测试与人工审查。

交付前运行 `npm run build`，依次执行页面结构检查、主题一致性检查、TypeScript 检查和 Vite 构建。单独检查目录、文件、路由和布局引用可运行 `npm run check:pages`，单独检查主题接入与硬编码颜色可运行 `npm run check:theme`。新增页面检查浅色桌面首屏，确保页面外距不随嵌入组件变化。

覆盖 767 与 768 像素边界、窄屏、深浅主题、空态、查询、分页和操作入口。切换布局时保留查询、页码、页签和未提交的表单，避免重复请求。树形列表检查展开、收起和父子级操作。按项目约定局部更新，失败时保留输入。修改公共组件时验证所有接入前端的类型、构建和相关回归用例。

### LinkWinBase

- `npm run check` 依次执行 ESLint、Prettier、编译期契约检查、Node 测试和生产构建（含页面结构与主题一致性检查）。单独验证主题接入与硬编码颜色可运行 `npm run check:theme`，单独验证字段或 DTO 约束可运行 `npm run check:types`。表单转换、树结构、会话及登录恢复逻辑可运行 `npm test`。
- 浏览器回归单独运行。登录流程用 `npm run test:login`，完整用例用 `npm run test:e2e`。Playwright 需要可用的 Chromium，并会在 `127.0.0.1:6517` 启动独立的 Vite 测试服务。用例模拟接口响应，真实后端联调需单独验证。

### LinkWinBzss

- 运行 `npm run preview` 可预览构建产物。运行 `npm run check` 执行 ESLint、Prettier、Node 测试和构建，`npm run test:e2e` 使用 6518 端口和模拟接口执行 Playwright 测试。登录、会话失效与资源读写等行为需按改动范围另行验证。
- 验证新增与修改时覆盖桌面和手机，检查保存后显示内容、请求范围以及筛选和滚动位置。

## 提交与审查

- 每次提交聚焦一件事，提交说明写清模块、动作和目的，例如“统一供应商查询栏的筛选和重置逻辑”。提交前核对暂存差异，不混入其他任务、凭据、业务数据、构建产物或临时测试文件。
- 评审说明列出影响页面、接口和权限变化、已跑测试、未覆盖风险。改动界面提供关键尺寸截图。检查错误恢复、重复提交、未保存输入、窄屏和明暗主题。修改共用能力时核对所有接入前端。一级页签需覆盖筛选与独立列表切换、查询区对齐、窄屏长文本及末端操作，修改 PageTabs 时同步运行组件展示回归。

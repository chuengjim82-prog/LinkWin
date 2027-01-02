# LinkWin 开发规范总览

所有项目库**禁止新建物理外键**。建表、加字段、改表、生成 SQL 或配置 ORM 前，先读[数据库设计与变更](Database.md)。

## 按任务查规范

| 规范 | 适用任务 | 常用入口 |
| --- | --- | --- |
| [数据库](Database.md) | 表、字段、逻辑关联、索引与迁移 | [字段变更清单](Database.md#改一个字段时检查哪些地方) · [验收 SQL](Database.md#变更验收) |
| [后端](Backend.md) | 项目分组、分层依赖、后台任务和业务开发 | [项目命名](Backend.md#解决方案分组与项目命名) · [后台任务](Backend.md#后台任务) · [DTO 命名空间](Backend.md#dto-目录与命名空间) · [生成器](Backend.md#使用代码生成器) |
| [API](API.md) | 控制器、路由、网关与菜单地址 | [从表到页面](API.md#从数据表到页面) · [改名与权限同步](API.md#接口地址与权限同步) |
| [前端](Frontend.md) | 类型、请求、页面分层与应用配置 | [管理端](Frontend.md#linkwinbase-管理端) · [业务端](Frontend.md#linkwinbzss-业务端) |
| [界面与交互](UI.md) | 工作区、列表、表单、桌面与手机布局 | [弹窗与抽屉](UI.md#弹窗与抽屉) · [主题](UI.md#主题与配色) |
| [多语言](Language.md) | 中文原文、前后端资源、业务名称与回退 | [接入清单](Language.md#新模块接入清单) · [语言维护](../doc/md/LanguageAdmin.md) |
| [权限](Permission.md) | 账号、应用、角色、接口授权与数据范围 | [功能权限](../doc/md/FunctionPermissions.md) · [数据权限](../doc/md/DataPermissions.md) |
| [文件存储](FileStorage.md) | 路径、存储桶、分片与清理 | [文件维护](../doc/md/FileMaintenance.md) · [识别服务](../doc/md/DocsApi.md) |
| [日期与时区](DateTime.md) | UTC 时间点、日历日期、统计与导出 | [前端输入与展示](DateTime.md#前端输入与展示) |
| [测试与交付](Testing.md) | 后端、隔离库、两个前端、提交与审查 | [后端测试](Testing.md#后端测试) · [前端验证](Testing.md#前端验证) |

## 常见变更

- **新增或移动后端项目**　按[解决方案分组与项目命名](Backend.md#解决方案分组与项目命名)选择位置，核对[依赖方向](Backend.md#分层与依赖方向)。涉及任务宿主时，检查 Worker 和控制台的共享代码与独立配置。
- **修改一个字段**　从[数据库清单](Database.md#改一个字段时检查哪些地方)开始，沿实体、DTO、接口和前端表单核对类型、可空性和历史数据。涉及展示名称时再检查语言资源。
- **新增一个页面**　先核对[控制器和路径](API.md#api-控制器命名)，再按[页面分层与路由](Frontend.md#业务页面分层与路由)生成页面，接入[共享列表](UI.md#公共列表组件)、菜单和权限，最后验证两端布局。
- **排查请求问题**　查看[接口、错误与日志](Frontend.md#接口错误与日志)及[系统日志](../doc/md/Logs.md)，用请求标识追踪相关事件。

## 海运订单与产品服务

- [订单表结构](../doc/md/OrderStructure.md)记录字段、索引和逻辑归属。商品、费用等引用货柜或发票时，应检查是否属于同一订单。
- [海运状态配置](../doc/md/SeaOrderConfiguredFlow.md)说明两级状态、产品适用范围和 Y/N 流转。待申报及之前按订单操作，从清关中开始按柜操作，提单显示全部有效柜共同达到的进度。
- [业务附件定义与上传规则](../doc/md/Serv5Attn.md)说明通用、子类、基础服务和上传阶段的匹配方式。[海运订单管理](../doc/md/SeaOrders.md)说明页面启用与操作。
- [早期订单设计](../doc/md/OrderDesign.md)、[ID 评估](../doc/md/IdReview.md)和[混合 ID 迁移](../doc/md/MixedIds.md)用于追溯历史。变更前核对目标库和现行代码，旧脚本中的外键不能作为新表模板。

## 维护方式

通用开发规范统一在 `rule/` 维护。每项规则只在所属专题保留一份正文，新专题在本页登记。各级 `AGENTS.md` 和 [Cursor 规则目录](../.cursor/rules/)按工作范围引用专题，变更路径或标题时同步更新链接。

[业务设计与部署文档](../doc/md/)保留具体流程、版本和历史记录，[SQL 脚本](../doc/sql/)保留在原目录。

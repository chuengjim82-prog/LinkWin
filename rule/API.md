# API 命名与路由

[开发规范总览](README.md)

## API 控制器命名

### 单实体控制器

- 以 C# 实体的 PascalCase 名称为准。类名为 `<实体名>Controller`，主文件名为 `<实体名>Controller.cs`，构造函数与类同名。保留实体原有的数字和结尾，不自动添加或删除 `s`、`es`，也不把 `y` 替换成 `ies`。
- 常规 CRUD 文件放在 `src/LinkWin.Api.<项目>/Controllers/<模块>/`，命名空间与目录一致。采购、销售等不同模块允许有同名控制器，依靠模块区分。分部文件使用 `<控制器类名>.<职责>.cs`，例如 `BjInfoController.Extensions.cs`，各分部使用相同的命名空间和类名。
- 显式声明路由。常规资源前缀为 `api/<小写模块>/<小写连字符实体名>`。模块整体转小写，实体名按 PascalCase 单词分隔，数字跟随前一个单词。路由不含 `Controller`、表前缀或网关前缀。操作名和主键参数放在资源路径之后。

| 数据表 | 控制器相对路径（从 Controllers 起） | 服务端路由 |
| --- | --- | --- |
| `tb_Basc_City` | `Basc/CityController.cs` | `/api/basc/city` |
| `tb_Auth_AppsInfo` | `Auth/AppsInfoController.cs` | `/api/auth/apps-info` |
| `tb_FinsCg_BjTplInfo` | `FinsCg/BjTplInfoController.cs` | `/api/finscg/bj-tpl-info` |
| `tb_Base_Serv4ItemAttn` | `Base/Serv4ItemAttnController.cs` | `/api/base/serv4-item-attn` |
| `tb_Base_Serv5Attn` | `Base/Serv5AttnController.cs` | `/api/base/serv5-attn` |
| `tb_Base_Services` | `Base/ServicesController.cs` | `/api/base/services` |
| `tb_Finis_FeeItem` | `Finis/FeeItemController.cs` | `/api/finis/fee-item` |
| `tb_Finis_FeeUnit` | `Finis/FeeUnitController.cs` | `/api/finis/fee-unit` |
| `tb_Finis_FeeItemX` | `Finis/FeeItemXController.cs` | `/api/finis/fee-item-x` |
| `vw_Finis_FeeItemX` | `Finis/FeeItemXViewController.cs` | `/api/finis/fee-item-x-view` |

### 专用控制器和生成规则

- 视图查询使用对应的投影类名，如 `FeeItemXViewController`。跨表业务、认证和文件接口按职责命名，如 `SeaOrderController`、`LanguageAdminController`、`UploadController`。保留各自明确声明的路由，如 `/api/order/sea-order`、`/api/file/upload`。
- [SchemaReader.ParseModule](../src/LinkWin.CodeGen/Schema/SchemaReader.cs) 取 `tb_<模块>_<实体>` 的模块名作为控制器目录、命名空间和路由的依据。视图控制器跟随对应表的模块。Bzss 的费用接口归入 `Finis`，已有费用实体、DTO、仓储和服务继续使用 `Base` 命名空间，依赖映射见 [TableInfo](../src/LinkWin.CodeGen/Schema/TableInfo.cs)。
- [Naming](../src/LinkWin.CodeGen/Naming.cs) 统一推导类名和资源名，[ControllerGenerator](../src/LinkWin.CodeGen/Generators/ControllerGenerator.cs) 复用推导结果生成文件名、类名、构造函数和路由。变更规则时同步更新 [ControllerNamingTests](../tests/LinkWin.IntegrationTests/ControllerNamingTests.cs)。
- 已发布接口改名时，检查分部类、类型引用、授权检查、测试、两个前端的调用和菜单、数据库权限与初始化脚本。地址切换按下文的同步流程执行，不保留旧地址别名。

## 从数据表到页面

同一资源在各层的名称可对照下表。权限记录使用 HTTP 方法和服务端路由模板。

| 层次 | 产品服务附件示例 |
| --- | --- |
| 表与实体 | `tb_Base_Serv4ItemAttn` → [Serv4ItemAttn](../src/LinkWin.Ent.Bzss/Base/Serv4ItemAttn.cs) |
| 控制器与服务端路由 | [Serv4ItemAttnController](../src/LinkWin.Api.Bzss/Controllers/Base/Serv4ItemAttnController.cs) → `/api/base/serv4-item-attn` |
| 网关请求 | `/bzss/api/base/serv4-item-attn` |
| 页面目录与菜单地址 | [Base/Serv4ItemAttnPage](../web/LinkWinBzss/src/pages/Base/Serv4ItemAttnPage/) → `/base/serv4-item-attn` |

页面注册与 API 文件组织见[前端分层](Frontend.md#业务页面分层与路由)。新增接口或调整地址时同步核对[权限映射](Permission.md#功能与接口)。

## 接口地址与权限同步

以城市为例，服务端路由为 `/api/basc/city`，经过网关时使用 `/base/api/basc/city`。权限表 `tb_Auth_CrudItem.ApiPath` 保存服务端模板，详情使用 `/api/basc/city/{id}`。两个前端的页面地址均为 `/basc/city`。

1. 对照控制器声明核对请求方法和路由模板。检查两个前端的业务 API、页面清单、菜单、重定向及功能绑定。多应用共用的资源按应用分别检查。
2. 改名前预检冲突与受影响的记录数。仅切换路径时保留菜单、功能和角色授权的 ID。停用受影响的旧服务后，在同一事务中更新权限和菜单，再启用配套版本。旧服务仍接受请求时单独切换权限路径，可能导致普通接口匹配不到原权限。
3. 用新版 Swagger 核对方法和路由模板，使用普通账号验证授权与拒绝场景。复核菜单入口、详情跳转和旧书签，确认初始化或升级脚本再次预检时没有待改记录。

已有环境按[存量环境升级](../doc/md/SingularRoutes.md#存量环境升级)核对所在阶段。验证方法见[测试与交付](Testing.md)。

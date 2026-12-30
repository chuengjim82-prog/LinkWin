# LinkWin 控制器与地址变更清单

本文记录第一阶段迁移，当前地址还需依次应用 [费用接口迁移](../sql/FinisFeeRoutes.sql) 和 [模块路由迁移](../sql/ModuleRoutes.sql)。

本次涉及 31 个控制器、169 个请求方法与路径组合。路由表中的地址为服务端模板前缀。网关访问 Base、Bzss、File 时分别加上 `/base`、`/bzss`、`/file`。请求方法和后续路径不变。旧地址无别名或跳转。

城市详情使用 `GET /base/api/basc/city/1`，对应权限为 `GET /api/basc/city/{id}`。两个系统共用的基础资料权限按应用分别保存。迁移保留功能和角色关联。原本未登记权限的接口沿用既有策略，详见[权限检查](../../src/LinkWin.Api.Base/Infrastructure/PermissionCheck.cs)。

## LinkWin.Api.Base

| 新控制器 | 迁移前 | 迁移后 |
| --- | --- | --- |
| [AppsInfoController](../../src/LinkWin.Api.Base/Controllers/Auth/AppsInfoController.cs) | `/api/auth/apps-infos` | `/api/auth/apps-info` |
| [AppsMenuController](../../src/LinkWin.Api.Base/Controllers/Auth/AppsMenuController.cs) | `/api/auth/apps-menus` | `/api/auth/apps-menu` |
| [CrudInfoController](../../src/LinkWin.Api.Base/Controllers/Auth/CrudInfoController.cs) | `/api/auth/crud-infos` | `/api/auth/crud-info` |
| [CrudItemController](../../src/LinkWin.Api.Base/Controllers/Auth/CrudItemController.cs) | `/api/auth/crud-items` | `/api/auth/crud-item` |
| [CrudRoleController](../../src/LinkWin.Api.Base/Controllers/Auth/CrudRoleController.cs) | `/api/auth/crud-roles` | `/api/auth/crud-role` |
| [DataInfoController](../../src/LinkWin.Api.Base/Controllers/Auth/DataInfoController.cs) | `/api/auth/data-infos` | `/api/auth/data-info` |
| [DataRoleController](../../src/LinkWin.Api.Base/Controllers/Auth/DataRoleController.cs) | `/api/auth/data-roles` | `/api/auth/data-role` |
| [UserController](../../src/LinkWin.Api.Base/Controllers/Auth/UserController.cs) | `/api/auth/users` | `/api/auth/user` |
| [CityController](../../src/LinkWin.Api.Base/Controllers/Basc/CityController.cs) | `/api/basc/cities` | `/api/basc/city` |
| [CodexController](../../src/LinkWin.Api.Base/Controllers/Basc/CodexController.cs) | `/api/basc/codexs` | `/api/basc/codex` |
| [CompanyController](../../src/LinkWin.Api.Base/Controllers/Basc/CompanyController.cs) | `/api/basc/companies` | `/api/basc/company` |
| [CountryController](../../src/LinkWin.Api.Base/Controllers/Basc/CountryController.cs) | `/api/basc/countries` | `/api/basc/country` |
| [CurrencyController](../../src/LinkWin.Api.Base/Controllers/Basc/CurrencyController.cs) | `/api/basc/currencies` | `/api/basc/currency` |
| [OptionItemController](../../src/LinkWin.Api.Base/Controllers/Basc/OptionItemController.cs) | `/api/basc/option-items` | `/api/basc/option-item` |
| [OptionKindController](../../src/LinkWin.Api.Base/Controllers/Basc/OptionKindController.cs) | `/api/basc/option-kinds` | `/api/basc/option-kind` |
| [OptionController](../../src/LinkWin.Api.Base/Controllers/Basc/OptionController.cs) | `/api/basc/options` | `/api/basc/option` |
| [ParameterValueController](../../src/LinkWin.Api.Base/Controllers/Basc/ParameterValueController.cs) | `/api/basc/parameters/value` | `/api/basc/parameter/value` |
| [ParameterController](../../src/LinkWin.Api.Base/Controllers/Basc/ParameterController.cs) | `/api/basc/parameters` | `/api/basc/parameter` |

## LinkWin.Api.Bzss

| 新控制器 | 迁移前 | 迁移后 |
| --- | --- | --- |
| [BjInfoController](../../src/LinkWin.Api.Bzss/Controllers/FinsCg/BjInfoController.cs) | `/api/finscg/bj-infos` | `/api/finscg/bj-info` |
| [BjItemController](../../src/LinkWin.Api.Bzss/Controllers/FinsCg/BjItemController.cs) | `/api/finscg/bj-items` | `/api/finscg/bj-item` |
| [BjTplInfoController](../../src/LinkWin.Api.Bzss/Controllers/FinsCg/BjTplInfoController.cs) | `/api/finscg/bj-tpl-infos` | `/api/finscg/bj-tpl-info` |
| [BjTplItemController](../../src/LinkWin.Api.Bzss/Controllers/FinsCg/BjTplItemController.cs) | `/api/finscg/bj-tpl-items` | `/api/finscg/bj-tpl-item` |
| [BjInfoController](../../src/LinkWin.Api.Bzss/Controllers/FinsXs/BjInfoController.cs) | `/api/finsxs/bj-infos` | `/api/finsxs/bj-info` |
| [BjItemController](../../src/LinkWin.Api.Bzss/Controllers/FinsXs/BjItemController.cs) | `/api/finsxs/bj-items` | `/api/finsxs/bj-item` |
| [BjTplInfoController](../../src/LinkWin.Api.Bzss/Controllers/FinsXs/BjTplInfoController.cs) | `/api/finsxs/bj-tpl-infos` | `/api/finsxs/bj-tpl-info` |
| [BjTplItemController](../../src/LinkWin.Api.Bzss/Controllers/FinsXs/BjTplItemController.cs) | `/api/finsxs/bj-tpl-items` | `/api/finsxs/bj-tpl-item` |
| [SeaOrderController](../../src/LinkWin.Api.Bzss/Controllers/Order/SeaOrderController.cs) | `/api/sea-orders` | `/api/sea-order` |

## LinkWin.Api.File

| 新控制器 | 迁移前 | 迁移后 |
| --- | --- | --- |
| [BucketController](../../src/LinkWin.Api.File/Controllers/BucketController.cs) | `/api/file/buckets` | `/api/file/bucket` |
| [FileAreaController](../../src/LinkWin.Api.File/Controllers/FileAreaController.cs) | `/api/file/areas` | `/api/file/area` |
| [FileController](../../src/LinkWin.Api.File/Controllers/FileController.cs) | `/api/file/files` | `/api/file/file` |
| [UploadController](../../src/LinkWin.Api.File/Controllers/UploadController.cs) | `/api/file/uploads` | `/api/file/upload` |

## 菜单页面

菜单路径用于 `tb_Auth_AppsMenu.RoutePath`。管理后台采用哈希路由，浏览器地址中的路径位于 `#` 后。业务系统采用浏览器路径路由。报价单、报价模板的详情页以及海运订单新增页使用新前缀。

| 前端 | 迁移前 | 迁移后 |
| --- | --- | --- |
| LinkWinBase | `/auth/apps-infos` | `/auth/apps-info` |
| LinkWinBase | `/auth/apps-menus` | `/auth/apps-menu` |
| LinkWinBase | `/auth/crud-infos` | `/auth/crud-info` |
| LinkWinBase | `/auth/crud-roles` | `/auth/crud-role` |
| LinkWinBase | `/auth/data-infos` | `/auth/data-info` |
| LinkWinBase | `/auth/data-roles` | `/auth/data-role` |
| LinkWinBase | `/auth/users` | `/auth/user` |
| LinkWinBase | `/basc/cities` | `/basc/city` |
| LinkWinBase | `/basc/companies` | `/basc/company` |
| LinkWinBase | `/basc/countries` | `/basc/country` |
| LinkWinBase | `/basc/currencies` | `/basc/currency` |
| LinkWinBase | `/basc/options` | `/basc/option` |
| LinkWinBase | `/basc/parameters` | `/basc/parameter` |
| LinkWinBase | `/file/areas` | `/file/area` |
| LinkWinBase | `/file/buckets` | `/file/bucket` |
| LinkWinBase | `/file/files` | `/file/file` |
| LinkWinBzss | `/bj-quotes` | `/bj-quote` |
| LinkWinBzss | `/bj-templates` | `/bj-template` |
| LinkWinBzss | `/cg-bj-quotes` | `/cg-bj-quote` |
| LinkWinBzss | `/cg-bj-templates` | `/cg-bj-template` |
| LinkWinBzss | `/cities` | `/city` |
| LinkWinBzss | `/companies` | `/company` |
| LinkWinBzss | `/countries` | `/country` |
| LinkWinBzss | `/currencies` | `/currency` |
| LinkWinBzss | `/sea-orders` | `/sea-order` |

## 存量环境升级

下列步骤对应已发布的三次路径迁移，仅执行目标环境尚未完成的阶段。后续开发遵循[接口地址与权限同步](../../rule/API.md#接口地址与权限同步)。

第一阶段升级时，先运行 [SingularRoutes.sql](../sql/SingularRoutes.sql) 预检权限与菜单数量。停用旧版 Base、Bzss 和 File 后，把脚本的 `@Apply` 设为 1 并在 LinkWinBase 执行，随后启动新版服务并发布两个前端。新旧路由不并行，旧前端和旧书签需要切换。不要在旧服务仍接受请求时单独更新权限路径，未匹配的普通接口会跳过功能权限检查。

上线后按请求方法和路由模板比对三个服务的 Swagger 清单和两个应用的权限记录，确认菜单、功能和角色关联 ID 保持不变。已迁移的环境再次预检应显示零条待改路径。

费用接口从 `/api/base/` 迁移到 `/api/finis/` 时，先在 LinkWinBase 运行 [FinisFeeRoutes.sql](../sql/FinisFeeRoutes.sql) 预检。停止旧版 Bzss 后将脚本的 `@Apply` 设为 1 执行，启动新版 Bzss 并同步更新业务前端。再次预检应显示零条待改路径。菜单和角色关联保持不变。

完成上述历史升级后，在 LinkWinBase 预检 [ModuleRoutes.sql](../sql/ModuleRoutes.sql)。停止旧版 Base 和 Bzss 后设置 `@Apply=1`，在同一事务中切换菜单和接口权限路径。再次预检待改数量应为零，再启动新版 API 并发布两个前端。若需回退，先停新版，在同一脚本中设置 `@Reverse=1` 预检并按原步骤切回。

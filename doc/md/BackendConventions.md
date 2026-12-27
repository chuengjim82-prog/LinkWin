# LinkWin 后端代码约定

## 文件格式

- 后端源码、项目文件、配置文件和 SQL 脚本统一使用 LF（`\n`）换行。新增、修改和生成文件时均遵循此约定，避免混入 CRLF（`\r\n`）。

## 新增业务功能

- 实体、DTO、仓储接口、仓储实现、服务接口、服务实现和控制器各自使用同名文件。分部类使用 `类型名.职责.cs`，例如 `SeaOrderService.Commands.cs`。
- 常规仓储按模块和实体分目录，例如 `LinkWin.Repo.Base/Basc/Language/ILanguageRepository.cs`。服务按模块分目录，例如 `LinkWin.Serv.Base/Basc/ILanguageService.cs`。仓储与服务通过接口注入。
- SQL 和 FreeSql 查询放在仓储，业务校验和状态流转放在服务。海运订单的多步写入复用同一个作用域内的仓储和事务。收货人及附件、多语言数据也各自保留原来的跨表事务。
- 主键类型跟随表结构。有标准审计列的实体继承相应的泛型基类，复用主键映射。视图、投影和非自增主键保留专用映射。

## DTO 目录与命名空间

- 业务 DTO 使用 `src/LinkWin.Dtos.<项目>/<模块>/<实体名>/<类型名>.cs`。同一实体的查询、新增、修改、列表、批量写入和视图 DTO 放在同一目录。实体名沿用 PascalCase，保留数字和原有结尾。
- 以 [Auth/AppsInfo](../../src/LinkWin.Dtos.Base/Auth/AppsInfo/) 为例，目录内包含 `AppsInfoDto.cs`、`AppsInfoCreateDto.cs`、`AppsInfoUpdateDto.cs` 和 `AppsInfoQueryDto.cs`。命名空间保持 `LinkWin.Dtos.Base.Auth`，不追加实体目录名。采购和销售的同名 DTO 分别放在 `FinsCg/BjInfo/` 和 `FinsXs/BjInfo/`。
- 专用请求和返回类型按所属业务归组，例如 `Order/SeaOrder/`。跨实体共用类型放在所属模块或项目的 `Common/`。File、Logs 等没有模块层的项目直接按业务分目录，例如 `LinkWin.Dtos.File/Upload/` 和 `LinkWin.Dtos.Logs/LogDashboard/`。归组目录不改变命名空间。
- [DtoGenerator](../../src/LinkWin.CodeGen/Generators/DtoGenerator.cs) 使用 `TableInfo.Module` 和 `EntityName` 确定输出目录，命名空间只到模块。已有费用 DTO 继续归入 Bzss 的 `Base` 模块。修改模板或目录后运行 [ControllerNamingTests](../../tests/LinkWin.IntegrationTests/ControllerNamingTests.cs) 和 [LayerConventionTests](../../tests/LinkWin.IntegrationTests/LayerConventionTests.cs)。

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
| `tb_Base_Services` | `Base/ServicesController.cs` | `/api/base/services` |
| `tb_Finis_FeeItem` | `Finis/FeeItemController.cs` | `/api/finis/fee-item` |
| `tb_Finis_FeeUnit` | `Finis/FeeUnitController.cs` | `/api/finis/fee-unit` |
| `tb_Finis_FeeItemX` | `Finis/FeeItemXController.cs` | `/api/finis/fee-item-x` |
| `vw_Finis_FeeItemX` | `Finis/FeeItemXViewController.cs` | `/api/finis/fee-item-x-view` |

### 专用控制器和生成规则

- 视图查询使用对应的投影类名，如 `FeeItemXViewController`。跨表业务、认证和文件接口按职责命名，如 `SeaOrderController`、`LanguageAdminController`、`UploadController`。保留各自明确声明的路由，如 `/api/order/sea-order`、`/api/file/upload`。
- [SchemaReader.ParseModule](../../src/LinkWin.CodeGen/Schema/SchemaReader.cs) 取 `tb_<模块>_<实体>` 的模块名作为控制器目录、命名空间和路由的依据。视图控制器跟随对应表的模块。Bzss 的费用接口归入 `Finis`，已有费用实体、DTO、仓储和服务继续使用 `Base` 命名空间，依赖映射见 [TableInfo](../../src/LinkWin.CodeGen/Schema/TableInfo.cs)。
- [Naming](../../src/LinkWin.CodeGen/Naming.cs) 统一推导类名和资源名，[ControllerGenerator](../../src/LinkWin.CodeGen/Generators/ControllerGenerator.cs) 复用推导结果生成文件名、类名、构造函数和路由。变更规则时同步更新 [ControllerNamingTests](../../tests/LinkWin.IntegrationTests/ControllerNamingTests.cs)。
- 已发布接口改名时，检查分部类、类型引用、授权检查、测试、两个前端的调用和菜单、数据库权限与初始化脚本。地址切换按下文的同步流程执行，不保留旧地址别名。

## UTC 时间与用户时区

- 时间点按 UTC 写入，使用 `DateTime.UtcNow` 或 `DateTimeOffset.UtcDateTime`。接口接收带偏移的日期时间，统一转换到 UTC 后比较和存储。数据库读出的无 Kind 时间点按 UTC 解释，优先返回带 Z 的 ISO 8601。日历日期单独处理，生日、业务日期、有效期不换算。
- [系统时区迁移](../sql/SystemTimeZone.sql) 在 Base 服务升级前执行。公共选项 `TimeZone` 使用 IANA 编码，`tb_Auth_User.TimeZone` 为 NULL 时由客户端跟随浏览器。仅允许用户通过个人偏好接口修改自己的时区，普通资料编辑不得覆盖。偏好不参与授权和会话过期判断。
- 统计、查询和导出采用客户端的有效时区，通过 `DisplayTimeZone.Resolve` 校验，缺省保持 UTC。按当地日历独立计算起止边界，使用 `>= start AND < end` 过滤原始 UTC 列，分桶与下钻采用同一时区，覆盖夏令时变化及非整小时偏移。
- Base 的 Excel 服务默认使用账号时区，跟随系统时读取客户端的 `X-LinkWin-TimeZone`，离线导出显式将有效时区传给 `GenerateXlsx`。UTC DateTime 和 DateTimeOffset 自动转换，数据库返回的无 Kind 时间点需显式设置列属性 `IsUtcInstant`。纯日期列使用 DateOnly 或日历值。

## 文件服务

存储桶和文件区域使用 `int` 主键，文件、上传会话和分片使用 `long` 主键。存储桶的普通查询只返回 `IsDeleted` 为 0 或 NULL 的记录。更新时再检查删除标记和受影响行数，避免并发修改恢复已删除记录。

新上传按名称查找未删除的桶。已有文件和上传会话可以通过 `GetIncludingDeletedAsync` 定位原存储位置，供读取及清理使用。删除任务和分片操作共用并发限制，各自按文件编号或上传会话加锁。

## 使用代码生成器

从仓库根目录执行预览。命令读取生成器配置中的数据库元数据，在控制台列出新增文件和跳过原因。

```powershell
dotnet run --project src/LinkWin.CodeGen -- --preview Base Bzss
```

核对目标区域和输出路径后，去掉 `--preview` 即可为新表生成代码。可以只传一个区域。省略区域时处理配置中的全部目标。

- 同一张表的任一目标文件已经存在，就跳过该表的整组输出。已有表的字段变更需要同步维护实体、DTO、校验器和有关查询。
- 新校验器按表输出到 `Validators/Generated/模块名/`。已有的聚合校验器和手写文件会保留。
- 多语言四张表、Order 模块、收货人附件、用户会话及主键或审计字段不符合模板的表使用专用代码。

## 接口地址与权限同步

以城市为例，服务端路由为 `/api/basc/city`，经过网关时使用 `/base/api/basc/city`。权限表 `tb_Auth_CrudItem.ApiPath` 保存服务端模板，详情使用 `/api/basc/city/{id}`。两个前端的页面地址均为 `/basc/city`。

已有环境升级时，先运行 [SingularRoutes.sql](../sql/SingularRoutes.sql) 预检权限与菜单数量。停用旧版 Base、Bzss 和 File 后，把脚本的 `@Apply` 设为 1 并在 LinkWinBase 执行，随后启动新版服务并发布两个前端。新旧路由不并行，旧前端和旧书签需要切换。不要在旧服务仍接受请求时单独更新权限路径，未匹配的普通接口会跳过功能权限检查。

上线后按请求方法和路由模板比对三个服务的 Swagger 清单和两个应用的权限记录，确认菜单、功能和角色关联 ID 保持不变。已迁移的环境再次预检应显示零条待改路径。

费用接口从 `/api/base/` 迁移到 `/api/finis/` 时，先在 LinkWinBase 运行 [FinisFeeRoutes.sql](../sql/FinisFeeRoutes.sql) 预检。停止旧版 Bzss 后将脚本的 `@Apply` 设为 1 执行，启动新版 Bzss 并同步更新业务前端。再次预检应显示零条待改路径。菜单和角色关联保持不变。

完成上述历史升级后，在 LinkWinBase 预检 [ModuleRoutes.sql](../sql/ModuleRoutes.sql)。停止旧版 Base 和 Bzss 后设置 `@Apply=1`，在同一事务中切换菜单和接口权限路径。再次预检待改数量应为零，再启动新版 API 并发布两个前端。若需回退，先停新版，在同一脚本中设置 `@Reverse=1` 预检并按原步骤切回。

验证方法见[自动化测试说明](../../tests/README.md)。

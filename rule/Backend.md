# 后端开发

[开发规范总览](README.md)

## 文件格式

- 后端源码、项目文件、配置文件和 SQL 脚本统一使用 LF（`\n`）换行。新增、修改和生成文件时均遵循此约定，避免混入 CRLF（`\r\n`）。

## 解决方案分组与项目命名

新增项目时，将项目加入 [LinkWin.sln](../src/LinkWin.sln)，按下表放入对应的 Visual Studio 解决方案文件夹，保留已有编号和大小写。编号只用于显示排序，不写入磁盘路径、项目名或命名空间。

| 解决方案位置 | 项目命名与归属 | 职责 |
| --- | --- | --- |
| `_LinkWin1.Api` | `LinkWin.Api.<领域>`、`LinkWin.Api.Gateway`、`LinkWin.Api.Shared` | HTTP 接口、网关和公共 API 组件 |
| `_LinkWin2.Job` | `LinkWin.Job.Wkr`、`LinkWin.Job.Con` | Worker 和控制台任务宿主 |
| `_LinkWin3.Entity` | `LinkWin.Ent.<领域>`、`LinkWin.Entity` | 实体映射和实体基类 |
| `_LinkWin4.Dtos` | `LinkWin.Dtos.<领域>` | 请求、响应及业务数据契约 |
| `_LinkWin5.Repository` | `LinkWin.Repo.<领域>`、`LinkWin.Repository` | 数据访问和公共仓储能力 |
| `_LinkWin6.Service` | `LinkWin.Serv.<领域>`、`LinkWin.Service`、`LinkWin.Excel` | 业务服务、公共服务和 Excel 处理 |
| 解决方案根目录 | `LinkWin.Core`、`LinkWin.CodeGen` | 公共基础类型和代码生成工具 |
| `tests` | `LinkWin.<层名>.Tests`、`LinkWin.IntegrationTests` | 单元测试和集成测试 |

- 同一领域沿用一致的后缀，如 `Base`、`Bzss`、`Docs`、`File`、`Logs`。源码放在 `src/<项目名>/<项目名>.csproj`，测试项目放在仓库根目录的 `tests/<项目名>/`。
- 从仓库根目录添加已有项目时，可使用 `dotnet sln src/LinkWin.sln add src/LinkWin.Job.Wkr/LinkWin.Job.Wkr.csproj --solution-folder _LinkWin2.Job` 作为命令示例，按实际项目替换路径和分组。
- 仅调整解决方案分组时保留项目路径和项目 GUID。项目改名或移动目录时，同步核对解决方案、项目引用、链接源码、命名空间、启动配置、日志标识、生成器路径、测试及部署文档。

## 分层与依赖方向

- API 和 Job 宿主负责接收请求或调度任务、注册依赖并调用业务服务。人工操作和定时任务共用业务校验、事务及状态流转逻辑。
- 业务服务通过仓储接口读写数据。仓储使用实体映射，按需引用 DTO 完成查询投影。仓储不反向依赖业务服务，服务和仓储不依赖可执行宿主。
- 实体和 DTO 只依赖所需的基础类型。领域项目引用公共库时保持单向依赖，避免循环引用。代码生成器独立运行，业务项目不依赖生成器。

## 后台任务

- [Worker](../src/LinkWin.Job.Wkr/) 和 [控制台](../src/LinkWin.Job.Con/) 都能持续执行任务。两个入口共用 [JobHost](../src/LinkWin.Job.Wkr/JobHost.cs) 注册任务和服务。新增任务实现 `IJob`，使用稳定且唯一的任务编码，在共享入口注册一次。
- [控制台项目](../src/LinkWin.Job.Con/LinkWin.Job.Con.csproj) 链接 Worker 根目录下除 `Program.cs` 外的 C# 文件。将共享代码移入子目录时，同步调整链接范围，并分别编译两个项目。
- 两个宿主分别读取自己的配置，`Jobs:Enabled` 默认关闭。部署时选择一个启用。切换宿主时保持数据库连接、`Jobs:EnvCode` 和任务编码一致，复用原任务登记、数据库租约和执行历史。
- 宿主开关、数据库中的任务启停和业务开关分别控制。验证时检查任务领取、重复执行保护、取消和日志归属。具体步骤见[后台任务部署与回退](../doc/md/JobsDeployment.md)。

## 新增业务功能

- 实体、DTO、仓储接口、仓储实现、服务接口、服务实现和控制器各自使用同名文件。分部类使用 `类型名.职责.cs`，例如 `SeaOrderService.Commands.cs`。
- 常规仓储按模块和实体分目录，例如 `LinkWin.Repo.Base/Basc/Language/ILanguageRepository.cs`。服务按模块分目录，例如 `LinkWin.Serv.Base/Basc/ILanguageService.cs`。仓储与服务通过接口注入。
- SQL 和 FreeSql 查询放在仓储，业务校验和状态流转放在服务。海运订单的多步写入复用同一个作用域内的仓储和事务。收货人及附件、多语言数据也各自保留原来的跨表事务。
- 主键类型跟随表结构。有标准审计列的实体继承相应的泛型基类，复用主键映射。视图、投影和非自增主键保留专用映射。

## DTO 目录与命名空间

- 业务 DTO 使用 `src/LinkWin.Dtos.<项目>/<模块>/<实体名>/<类型名>.cs`。同一实体的查询、新增、修改、列表、批量写入和视图 DTO 放在同一目录。实体名沿用 PascalCase，保留数字和原有结尾。
- 以 [Auth/AppsInfo](../src/LinkWin.Dtos.Base/Auth/AppsInfo/) 为例，目录内包含 `AppsInfoDto.cs`、`AppsInfoCreateDto.cs`、`AppsInfoUpdateDto.cs` 和 `AppsInfoQueryDto.cs`。命名空间保持 `LinkWin.Dtos.Base.Auth`，不追加实体目录名。采购和销售的同名 DTO 分别放在 `FinsCg/BjInfo/` 和 `FinsXs/BjInfo/`。
- 专用请求和返回类型按所属业务归组，例如 `Order/SeaOrder/`。跨实体共用类型放在所属模块或项目的 `Common/`。File、Logs 等没有模块层的项目直接按业务分目录，例如 `LinkWin.Dtos.File/Upload/` 和 `LinkWin.Dtos.Logs/LogDashboard/`。归组目录不改变命名空间。
- [DtoGenerator](../src/LinkWin.CodeGen/Generators/DtoGenerator.cs) 使用 `TableInfo.Module` 和 `EntityName` 确定输出目录，命名空间只到模块。已有费用 DTO 继续归入 Bzss 的 `Base` 模块。修改模板或目录后运行 [ControllerNamingTests](../tests/LinkWin.IntegrationTests/ControllerNamingTests.cs) 和 [LayerConventionTests](../tests/LinkWin.IntegrationTests/LayerConventionTests.cs)。

## 使用代码生成器

从仓库根目录执行预览。命令读取生成器配置中的数据库元数据，在控制台列出新增文件和跳过原因。

```powershell
dotnet run --project src/LinkWin.CodeGen -- --preview Base Bzss
```

核对目标区域和输出路径后，去掉 `--preview` 即可为新表生成代码。可以只传一个区域。省略区域时处理配置中的全部目标。

- 同一张表的任一目标文件已经存在，就跳过该表的整组输出。已有表的字段变更需要同步维护实体、DTO、校验器和有关查询。
- 新校验器按表输出到 `Validators/Generated/模块名/`。已有的聚合校验器和手写文件会保留。
- 多语言四张表、Order 模块、收货人附件、用户会话及主键或审计字段不符合模板的表使用专用代码。

## 配套约定

- 改表或同步实体前先读[数据库设计与变更](Database.md)。生成控制器时遵循 [API 命名与路由](API.md)，涉及访问范围时检查[权限](Permission.md)。
- 时间点与日历日期按[日期与时区](DateTime.md)处理。上传与删除参照[文件存储](FileStorage.md)，业务名称参照[多语言](Language.md)。
- 根据改动选择[后端测试](Testing.md#后端测试)，特别注意生成器和 SQL Server 用例。

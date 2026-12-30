# 后端开发

[开发规范总览](README.md)

## 文件格式

- 后端源码、项目文件、配置文件和 SQL 脚本统一使用 LF（`\n`）换行。新增、修改和生成文件时均遵循此约定，避免混入 CRLF（`\r\n`）。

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

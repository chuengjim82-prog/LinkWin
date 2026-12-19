# SQL Server 混合 ID 迁移

2026-12-19 已在项目开发连接对应的四库执行正向迁移，使用操作人已有备份。提交后复核了 372 个字段的类型、可空性、自增标识和显式索引数量，并检查了视图可查询性。已迁移的库无需重复执行。

迁移同时修复了旧版 vw_Base_Serv4ItemCost 对已删除列 ItemUnit 的引用，使用现有 vw_Base_Serv4ItemCost.sql 通过 FeeUnitId 关联费用单位。反向迁移保留这项修复。

[扫描快照](./IdReview.md)和[字段表](./IdFieldReview.csv)是迁移前基线。[MixedIds.sql](../sql/MixedIds.sql)列出实际转换的 282 列，包含 37 个主键与 245 个关联字段。保留其他列类型、原有 ID、可空性和自增末值。

## 第二批关联字段

已在 LinkWinBzss 单独执行 [BzssReferenceIds.sql](../sql/BzssReferenceIds.sql)，把客户、订单、跟踪、货柜、运单的 11 列改为可空 int。逐行核对原值，并刷新 vw_Order_BaseInfoHy 的六个关联字段。两批累计 293 列。第二批未新建备份。

其他环境先完成第一批，再在 LinkWinBzss 单独执行第二批脚本。回退第二批时将第二批脚本中的 `@Reverse` 设为 1。

## 第三批报价模板

已在 LinkWinBzss 迁移采购和销售报价模板及模板明细的四个 Id，同时转换两张报价主表、两张模板明细表上的 CgBjTplId 和 XsBjTplId，保留正式报价和报价明细主键 bigint。第三批按要求未新建备份。三批共迁移 301 列。

以下命令仅针对第三批，已执行的库无需重复运行。第三批的逆向脚本只恢复数据库列宽，应用代码也需同步切换。

```powershell
./doc/sql/Invoke-IdMigration.ps1 -QuoteTemplates -Fixture
./doc/sql/Invoke-IdMigration.ps1 -QuoteTemplates -Apply
./doc/sql/Invoke-IdMigration.ps1 -QuoteTemplates -Apply -Reverse
```

## 第四批正式报价

已在 LinkWinBzss 将采购、销售正式报价的 BjInfo 和 BjItem 主键改为 int。同步修改了两张明细表的报价单引用、tb_Order_BaseInfo.XsBjInfoId 和 tb_Order_ServiceCost 的 CgBjItemId、XsBjItemId。订单和订单费用主键保留 bigint。四批共迁移 310 列，本批按要求未新建备份。

脚本在同一事务内重建相关索引并刷新 vw_Order_BaseInfoHy。开发库已删除订单费用的收支方向和报价明细关联两个 CHECK 约束。迁移脚本只在旧库原有报价明细关联约束时临时移除并恢复该约束。对应项目开发库没有物理外键。如其他环境存在依赖这些列的物理外键，需同步处理这些约束。完整回退按第四至第一批倒序执行，并同步切换应用版本。

隔离库验证使用 `./doc/sql/Invoke-IdMigration.ps1 -Quotes -Fixture`。正式迁移使用 `./doc/sql/Invoke-IdMigration.ps1 -Quotes -Apply`。仅在需要逆向迁移时增加 `-Reverse`。

## 应用兼容性

SQL Server 的 `int` 对应 C# 的 `int`，`bigint` 对应 `long`。主键类型通过 `IEntity<TKey>` 和 `RepositoryBase<TEntity, TKey>` 传递到服务、DTO 和控制器。关联字段按所引用的表选择类型，例如收货人授权记录的 `Id` 是 `int`，关联文件的 `FormFileId` 是 `long?`。审计用户 ID 统一用 `int` 或 `int?`，分页总数仍用 `long`。

实体使用 [LinkWin.Entity 中的基类](../../src/LinkWin.Entity/EntityBase.cs)。常规自增主键和公共审计字段只在基类定义一次。属性名与数据库列名一致时无需重复标注列名。

| 表结构 | 基类或映射方式 |
| --- | --- |
| 完整审计列，例如用户表 | `AuditEntity<int>` |
| 仅创建和删除审计列，例如正式报价、报价明细 | `CreateDeleteEntity<int>` |
| 允许历史创建时间为空，例如选项项 | `NullableTimeAuditEntity<int>` |
| 仅共用自增主键，例如文件和日志 | `EntityBase<long>`，文件区域和存储桶使用 `EntityBase<int>` |
| 包含完整审计列的只读视图 | `AuditView<int>` 并设置 `DisableSyncStructure = true` |
| 非自增主键、特殊视图与投影 | 单独映射实际列和主键 |

CodeGen 按主键和审计列选择通用 CRUD 模板，跳过需要专用映射的表。两个前端沿用数字协议，超过 JavaScript 安全整数范围的标识需要另行升级接口。

## 验证和执行

在仓库根目录使用 PowerShell 7。默认模式在本机默认 SQL Server 创建独立临时库，使用模拟的整数列、主键及测试索引，回滚后清理。它不复制业务数据或完整视图。

```powershell
./doc/sql/Invoke-IdMigration.ps1 -Fixture
./doc/sql/Invoke-IdMigration.ps1 -Fixture -Reverse
```

正式执行使用 LinkWin.Api.Base 的 appsettings.Development.json 中 Db.Base 指向的实例。仅在核对目标、暂停相关写入且有备份空间时运行。脚本先在 SQL Server 默认备份目录生成四份唯一命名的 COPY_ONLY 备份并执行 RESTORE VERIFYONLY。备份包含业务数据，应按数据库备份权限管理。

```powershell
./doc/sql/Invoke-IdMigration.ps1 -Apply
```

已自行备份四库时，可在上述命令后加 `-UseExistingBackup`。此选项跳过新建备份和校验，脚本不会检查外部备份。

四个库使用同一连接及事务。锁等待上限 10 秒。只重建依赖目标列的普通索引和键约束，保留排序、包含列及过滤条件。刷新相关视图，检查列类型、行数、ID 校验和及自增值。先前已迁移或列类型不符会中止。失败时未提交的事务回滚，已生成的备份保留。成功后启动更新过的 API，复核登录、授权菜单、多语言、海运订单、文件及日志。

## 回退

仅在四库已全部迁移、需要恢复原列宽时暂停写入并执行下列命令。逆向转换只恢复清单中的列，不覆盖迁移后产生的业务记录。先恢复数据库列宽，再切换旧应用，避免旧版固定按 Int64 读取 int 列时报错。

```powershell
./doc/sql/Invoke-IdMigration.ps1 -Apply -Reverse
```

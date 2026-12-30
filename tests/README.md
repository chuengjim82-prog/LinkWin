# LinkWin 后端测试

测试使用 .NET 8 和 xUnit。以下命令从仓库根目录执行。五个项目均已加入 `src/LinkWin.sln` 的 tests 文件夹。

## 日常验证

```powershell
dotnet test src/LinkWin.sln
```

默认运行不依赖数据库的测试。SQL Server 用例会显示为跳过。需要单独调试时可指定项目或测试名。

```powershell
dotnet test tests/LinkWin.Service.Tests
dotnet test src/LinkWin.sln --filter "FullyQualifiedName~ApiPipelineTests"
dotnet test tests/LinkWin.IntegrationTests --filter "FullyQualifiedName~ControllerNamingTests"
```

| 项目 | 主要覆盖范围 |
| --- | --- |
| LinkWin.Core.Tests | 分页默认值和边界 |
| LinkWin.Repository.Tests | 关键词处理、审计快照、敏感字段排除 |
| LinkWin.Service.Tests | 父链循环、跨应用操作、密码校验、本地分片合并和取消 |
| LinkWin.Api.Shared.Tests | 响应包装、验证错误、文件下载、业务异常和客户端取消 |
| LinkWin.IntegrationTests | SQL 条件更新、并发删除、收货人授权联查、文件补偿、分片恢复、审计日志重放、海运编辑和状态流转 |

控制器命名测试用模拟表结构在临时目录生成控制器，核对模块、文件名、命名空间、类名、构造函数和路由。测试结束后清理临时文件，无需数据库连接。

## 包含 SQL Server 的完整验证

需要 Windows 本机的 SQL Server 默认实例或 LocalDB、支持 STRING_AGG 的数据库版本，以及有权创建和删除自己测试库的 Windows 账号。仅在允许创建临时数据库的测试环境中运行。以下命令只在本次运行期间启用 SQL 测试。

```powershell
$previous = $env:LINKWIN_SQL_TESTS
try {
    $env:LINKWIN_SQL_TESTS = '1'
    dotnet test src/LinkWin.sln
} finally {
    $env:LINKWIN_SQL_TESTS = $previous
}
```

仅运行 SQL 测试时将上述命令中的解决方案路径替换为 `tests/LinkWin.IntegrationTests`。启用后连接失败或权限不足会使测试失败。

- 测试默认使用本机 SQL Server 实例，设置 `LINKWIN_TEST_LOCALDB=1` 时改用本机 `MSSQLLocalDB`。两种方式均使用集成身份验证，不读取 API 连接配置。每次创建新的 `LinkWinTests_<GUID>` 数据库，多个用例串行共享该库。正常结束或初始化失败时清理本次创建的库。若强制终止测试进程，可能需要核查遗留测试库。
- [TestDatabase.cs](LinkWin.IntegrationTests/TestDatabase.cs) 用 FreeSql 创建部分实体表，执行两次 [FileMaintenance.sql](../doc/sql/FileMaintenance.sql) 验证可重复运行，再加载 [最小基础数据](LinkWin.IntegrationTests/Sql/Fixtures.sql)、[订单建表脚本](../doc/sql/OrderSchema.sql) 和 [海运视图](../doc/sql/vw_Order_BaseInfoHy.sql)。测试只在内存中将建表脚本的库名校验改为本次随机库名。
- 审计和上传测试使用独立临时目录和临时密钥。存储失败由测试替身模拟，不连接腾讯云或阿里云。海运审批使用测试配置的审批人，不依赖外部账号库。
- 编写 SQL 用例与检查数据迁移时，遵循[数据库验证规范](../rule/Testing.md#数据库验证)。

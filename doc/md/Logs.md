# 系统日志

## 部署

1. 新环境在 LinkWinLogs 执行 [Logs.sql](../sql/Logs.sql)，在 LinkWinBase 先安装 [MenuSeed.sql](../sql/MenuSeed.sql)，再执行 [LogsMenu.sql](../sql/LogsMenu.sql)。脚本可重复运行。应用启动不会自动建表或写菜单。
2. Base、Bzss、File、Docs 默认沿用各自的 SQL Server 连接并切换数据库至 LinkWinLogs。可通过 Db__Logs 单独配置。确认各服务可写日志库，Base 可查询。五张表的自增主键均使用 `int`。已有 `bigint` 主键的环境按[第七批系统日志](MixedIds.md#第七批系统日志)迁移。
3. 为服务运行账号授予 App_Data/pending-logs 读写权限，或通过 Logs__PendingPath 设置站点外的持久化目录。保留各服务的 ASP.NET Core Data Protection 密钥，避免重发时无法解密。发布时勿覆盖待写文件。
4. 发布 Gateway、Base、Bzss、File、Docs 和 LinkWinBase。管理后台管理员重新登录，在“系统日志”核对五类列表，通过 TraceId 查看关联事件。

## 写入队列

每个 API 实例独立配置，启动时读取。下表使用环境变量名，也可在配置文件的 `Logs` 节点下使用去掉 `Logs__` 前缀的键。

| 环境变量 | 默认值 | 作用 |
| --- | ---: | --- |
| `Logs__QueueCapacity` | 10000 | 内存队列最多容纳的事件数 |
| `Logs__BatchSize` | 100 | 每批最多取出的事件数，按日志类型分组写入 |
| `Logs__FlushIntervalSeconds` | 2 | 等待凑满一批的最长秒数 |
| `Logs__MaxRetryCount` | 3 | 每组首次写入失败后的重试次数，设为 0 可关闭本轮重试 |
| `Logs__ReplayBatchSize` | 500 | 每轮最多重新入队的待写事件数 |
| `Logs__ReplayIntervalSeconds` | 60 | 两轮待写文件扫描之间的间隔秒数 |
| `Logs__ShutdownTimeoutSeconds` | 10 | 正常停机时等待队列写完的秒数，宿主可提前终止等待 |

登录、操作、异常和数据变更日志在入队前等待加密暂存完成。数据库写入成功后才清理对应的 `.pending` 文件。队列告警中的 dropped 表示丢弃次数，deferred 表示留待重试的次数，同一事件可能多次重试。暂存失败时会尝试仅通过内存队列写入。

无法解密、解析失败或事件编号不匹配的文件会改名为 `.pending.invalid`。检查密钥和文件来源，确认可恢复后再去掉 `.invalid` 后缀。不要让多个实例共用同一待写目录。

### 补写与隔离

- SQL Server 报字段超长、类型转换或约束错误时，服务将同类日志分成两半分别写入，直到定位到单条失败记录。被拒绝的暂存记录保留加密内容，文件名以 `.pending.rejected` 结尾。访问日志没有暂存文件，单条失败会计入丢弃次数。
- 连接失败、超时或日志表不可用时，服务按配置重试，保留暂存文件供后续补写。重试失败的文件按最后尝试时间排到后面，避免长期占用每轮补写名额。
- 服务扫描待写目录时，若存在积压，会以 Information 级别记录待写文件数、最早创建时间（UTC）及进程启动以来的隔离次数。隔离文件不计入待写数。可按事件编号查找 SQL 拒绝告警，日志不包含原始内容。
- 修复表结构或约束问题后，确认同编号的 `.pending` 文件不存在，再将对应文件去掉 `.rejected` 后缀。下轮扫描会重新尝试写入，并按 EventId 去重。隔离文件需要人工处理。

## 采集边界

- 访问日志异步批量写入，队列满或进程意外退出时可能丢失。其他四类使用加密文件暂存并重试。关注服务日志中的写入错误和待写目录积压。
- 默认关闭请求正文采集。Logs:BodyPaths 可按完整路径选择接口，仅采集代码允许的字段。
- 数据变更记录来自已接入的应用写入路径。外部 SQL、直接数据库操作和未接入的自定义写入不会生成字段差异。
- [LogsRetention.sql](../sql/LogsRetention.sql) 默认不删除数据。人工确认保留期限后方可启用，每次每表最多清理 5000 行。

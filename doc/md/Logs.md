# 系统日志

## 部署

1. 新环境在 LinkWinLogs 执行 [Logs.sql](../sql/Logs.sql)，在 LinkWinBase 执行 [LogsMenu.sql](../sql/LogsMenu.sql)。脚本可重复运行。应用启动不会自动建表或写菜单。
2. Base、Bzss、File 默认沿用各自的 SQL Server 连接并切换数据库至 LinkWinLogs。可通过 Db__Logs 单独配置。确认各服务可写日志库，Base 可查询。
3. 为服务运行账号授予 App_Data/pending-logs 读写权限，或通过 Logs__PendingPath 设置站点外的持久化目录。保留各服务的 ASP.NET Core Data Protection 密钥，避免重发时无法解密。发布时勿覆盖待写文件。
4. 发布 Gateway、Base、Bzss、File 和 LinkWinBase。管理后台管理员重新登录，在“系统日志”核对五类列表，通过 TraceId 查看关联事件。

## 采集边界

- 访问日志异步批量写入，队列满或进程意外退出时可能丢失。其他四类使用加密文件暂存并重试。关注服务日志中的写入错误和待写目录积压。
- 默认关闭请求正文采集。Logs:BodyPaths 可按完整路径选择接口，仅采集代码允许的字段。
- 数据变更记录来自已接入的应用写入路径。外部 SQL、直接数据库操作和未接入的自定义写入不会生成字段差异。
- [LogsRetention.sql](../sql/LogsRetention.sql) 默认不删除数据。人工确认保留期限后方可启用，每次每表最多清理 5000 行。

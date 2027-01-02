# 后台任务与海运 MASAR 部署

## 版本边界

[需求](MasarOrderPolling.md)的内部流程可用模拟接口测试。未验证 MASAR，未实现任何猜测的 HTTP 路径、认证或抓取。正式接入前，立即查询会提示尚未启用，手动登记仍然可用。三个开关相互独立，默认全部关闭。

## 安装顺序

1. 备份并核对目标库。先在 LinkWinLogs 执行 [JobsLogs.sql](../sql/JobsLogs.sql)，在 LinkWinBase 执行 [JobsBase.sql](../sql/JobsBase.sql)、[JobRunResult.sql](../sql/JobRunResult.sql)、[JobMenu.sql](../sql/JobMenu.sql)，在 LinkWinBzss 执行 [JobsBzss.sql](../sql/JobsBzss.sql)。继续按[消息中心](MessageCenter.md)部署公共消息与 MASAR 投递脚本，再启动新版 API 和任务宿主。脚本使用逻辑关联，可重跑。不重复导入海运状态，不清空订单。历史 MasarSource 保持 NULL，是否登记依据 MasarSeenAt 判断。新增登记来源 1 为人工、2 为自动。
2. 再更新 Base、Bzss 和对应前端。新版海运详情与手动登记依赖新字段。菜单位于系统设置 → 后台任务。安装不授权普通角色。单独授予 jobs.services.view、jobs.services.edit、jobs.services.run、jobs.runs.view、jobs.masar.view。最后一项可查看跨订单的提单号，仅授给需要排查的人员。权限变更后刷新会话。
3. 选择下表中的一个项目发布和运行。两者均持续调度任务和投递日志，不需要浏览器或 HTTP 端口。文件维护与进程内队列仍由原服务承载。
4. Jobs 通过环境变量 Db__Base、Db__Bzss、Db__Logs 配置三库。开发时在项目目录设 DOTNET_ENVIRONMENT=Development，可读取 appsettings.Development.Local.json。该文件不进入 Git、SVN、构建或发布目录。生产通过部署环境注入连接串。Jobs__EnvCode 设为唯一环境编码（最多 32 个 ASCII 字符），默认取运行环境。Jobs 和 Bzss 应配置相同的环境编码。
5. 设 Jobs__Enabled=true 启动调度与日志投递。服务只登记代码中注册的任务，首次登记默认停用。配置在后台任务管理中修改。立即执行只将已启用且空闲任务设为到期，通常 5 秒内领取，仍然只查到期提单。停止调度某任务不会中断正在提交的事务。

## 选择运行项目

| 项目 | 发布命令 | 在发布目录启动 |
| --- | --- | --- |
| Worker | `dotnet publish src/LinkWin.Job.Wkr -c Release` | `dotnet LinkWin.Job.Wkr.dll` |
| 控制台 | `dotnet publish src/LinkWin.Job.Con -c Release` | `dotnet LinkWin.Job.Con.dll` |

两个项目共用 [任务注册](../../src/LinkWin.Job.Wkr/JobHost.cs)、调度和业务处理代码，分别读取各自目录的配置。控制台无需命令参数，按 Ctrl+C 可正常退出。

在 Visual Studio 中将选中的项目设为启动项目，只把该项目的 `appsettings.json` 中 `Jobs.Enabled` 改为 `true`。另一项目保持 `false`。环境变量覆盖文件配置，需要分别控制开关时不要设置两个进程都会继承的全局 `Jobs__Enabled`。

切换时先停止原进程，再启动另一项目。保持三库连接和 `Jobs.EnvCode` 一致即可沿用原任务登记、启停状态和租约。批次和自动查询日志的 `ServiceName` 标明实际执行项目。切换宿主不会自动开启 MASAR 查询或自动登记。

## 接入授权数据源

- 在 Jobs 和 Bzss 两个宿主中注册同一个 [IMasarClient](../../src/LinkWin.Serv.Bzss/Order/IMasarClient.cs) 实现。输入为原始海运进口提单号，保留前导零。授权适配器负责排除同号、判定事件和验证时区，只有唯一可信结果才能返回 Online。相对时间、无时区或错误事件均不得构造 EventAt。测试模拟在 [JobsTests](../../tests/LinkWin.IntegrationTests/JobsTests.cs)，不编入部署程序。
- 例如模拟结果 `Online / A001 / 2026-01-03T01:10:00+03:00` 对应候选 UTC 2026-01-02 22:10，登记后截止 UTC 2026-01-03 22:10。实际字段映射待授权契约确认。不要把凭据、响应体或异常原文写入日志。
- 单独设置 Bzss 的 Masar__Enabled=true 开放人工查询，沿用海运 command 权限。若启用后台，需在业务库明确指定唯一写入环境，确认无其他环境占用后执行下方示例，将 Production 替换为部署值。随后在 Jobs 设置 Masar__Enabled=true 并在管理端启用 Order.MasarPoll。缺少适配器时不会访问外站，批次记录失败。没有匹配环境时没有自动查询对象。

```sql
IF DB_NAME() <> N'LinkWinBzss' THROW 51000,'Wrong database',1;
INSERT dbo.tb_Order_MasarOwner(Id,EnvCode) VALUES(1,'Production');
```

- 默认任务每轮结束后 60 秒再扫描，每轮最多 20 票、串行、超时 300 秒。任务租约 60 秒，每 15 秒续租。单票租约 90 秒，单次外部等待最长 30 秒。Masar__IntervalMinutes=30，RetryMinutes=10，FailureThreshold=3，BackoffMinutes=60（均在 Masar 节）。限流尊重单票 RetryAfterSeconds 并提前结束本轮，授权失败、未知结果暂停该票。恢复授权后可立即查询复核。服务方全局配额需要按正式契约在适配器中处理。
- 默认只保留候选并暂停该票，人工核实后登记。只有明确批准后在 Jobs 配置 Masar__AutoRegister=true。已暂停的候选仍待人工确认。自动登记复用原命令，附件、审核或必缴费用阻塞时，保存候选并定期复核。只推进 3/30 到 3/31。Fasha 保持人工操作。
- [统一消息中心](MessageCenter.md)接收 MASAR 业务通知、待办和预警。经办人缺失时取创建人。订单事务只保存待发送事件，提交后尝试投递，失败由任务宿主补投。
- 日志先写业务库或基础库待投递表，再由 Jobs 独立补写到日志库，成功后移除待投递行。停用单个任务仍可补写。监控待投递表积压、租约过期和失败次数。日志归档按部署环境留存策略纳入两张新表，按 CreateTime 清理，不依赖日志恢复订单。

## 停用和回退

先停用 Order.MasarPoll 并等待现有批次结束。关闭两端 Masar__Enabled 和 Jobs 的 Masar__AutoRegister，重启相应服务。确认待投递数据清空后可停用 Jobs__Enabled。需要回退程序时同步回退前后端，保留新增表和字段供审计，撤销菜单授权。已登记的订单逐票核实，不直接改状态或删除轨迹。

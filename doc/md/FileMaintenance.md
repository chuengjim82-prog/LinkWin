# 文件删除补偿与分片清理

## IIS 附件上传临时目录

文件服务在解析较大的 multipart 文件时需要落盘缓冲，早于写入本地桶或 COS。默认使用
`Storage:Root` 下的 `.upload-temp`，也可以在文件服务进程单独配置 `ASPNETCORE_TEMP`
指向专用绝对路径。选择不对外提供静态访问的目录，预先创建并给文件服务应用池账号授予
该目录的修改权限（包括删除）。无需向应用池开放系统临时目录。

回收文件服务应用池，检查启动日志中的“附件上传临时目录已就绪”。用大于 64 KiB 的普通附件验证
上传和预览，请求结束后临时文件应自动删除。头像接口有独立的内存缓冲设置，头像上传成功不能验证磁盘权限。

## 存储路径

普通上传和分片上传在存储桶内使用 `{AppName}/{AreaName}/{OwnerKey}/{OwnerId}/{FileNameN}`。应用、区域和归属各占一级目录，大小写以文件夹配置为准。文件列表、预览、下载、公开链接和新建删除任务使用同一规则。

| 用途 | 桶内路径 |
| --- | --- |
| 文件管理默认上传 | `LinkWin/default/file/{OwnerId}/{FileNameN}` |
| 提单收件人附件和授权函 | `BZSS/Base/Consignee/{收件人ID}/{FileNameN}` |
| 海运订单附件 | `BZSS/Order/OdrHy/{订单ID}/{FileNameN}` |
| 用户头像 | `BASE/Auth/User/{用户ID}/{FileNameN}` |

切换前先完成或取消进行中的分片上传，处理完待删除任务。同步更新 LinkWin.Api.File、LinkWin.Api.Base 和 web/LinkWinBzss。此次路径调整无需改表，系统不会迁移文件或回退读取旧路径。需要保留的历史文件须按当前文件夹配置另行迁移，文件名保持不变。

## 上线顺序

1. 在文件 API 的 Db:File 所指数据库执行 [FileMaintenance.sql](../sql/FileMaintenance.sql)。脚本可重复执行，创建删除任务表和扫描索引。运行账号需要任务表的读取、插入、修改和删除权限，以及已有分片上传使用的 SQL Server 应用锁权限。
2. 核对各实例的存储配置和时钟。多实例共用文件库时，本地存储必须指向同一份共享文件，且根目录路径一致。不同机器同名的独立磁盘目录不能互相补偿。迁移存储前先处理积压任务及未完成上传。
3. 评估已有过期会话后部署 LinkWin.Api.File。两个任务启动时立即执行一轮，在上一轮结束后等待指定时间。IIS 应用休眠、停止时不会执行，重新启动后继续扫描。需要持续运行时应保证宿主常驻。
4. 回退代码时保留任务表及其中的待处理记录。旧版服务不会消费积压任务。

## 设置

采用以下默认值，可在环境变量中覆盖，重启服务生效。

| 环境变量 | 默认值 | 含义 |
| --- | ---: | --- |
| BackgroundJobs__FileDelete__Enabled | true | 启用物理删除重试 |
| BackgroundJobs__FileDelete__IntervalSeconds | 60 | 扫描间隔秒数 |
| BackgroundJobs__FileDelete__BatchSize | 100 | 每轮最大任务数 |
| BackgroundJobs__UploadCleanup__Enabled | true | 启用过期分片清理 |
| BackgroundJobs__UploadCleanup__IntervalSeconds | 1800 | 扫描间隔秒数 |
| BackgroundJobs__UploadCleanup__BatchSize | 100 | 每页读取的会话数，本轮按 ID 继续翻页 |

间隔范围为 1 至 86400 秒，批量大小范围为 1 至 1000。停用删除重试不会停用删除接口的任务登记与首次尝试。

## 更换用户头像

先在 LinkWinFile 执行上述脚本，再发布 LinkWin.Api.File 和 LinkWin.Api.Base。基础服务账号需要读取文件夹和存储桶、查询和更新文件记录、写入删除任务的权限。

上传成功后，基础服务在绑定新头像的事务中软删除被替换的本人头像，并登记删除任务。重复绑定、其他用户仍在使用的头像和其他目录的文件不清理。任务登记失败会回滚换绑。文件服务在下一轮 FileDelete 扫描时核对已删除文件、归属和路径，将任务的 pending:avatar 标记替换成实际存储目标的 RouteHash 后再删除对象。后续重试仍会核对该目标。停用扫描会推迟旧头像的物理删除。

## 删除任务

有存储对象的文件在同一事务中软删除并登记任务，以 FileId 去重。没有物理文件名的历史记录只做软删除。接口在事务提交后尝试删除对象，存储失败时文件仍在业务上不可见，后台按 1、2、4、8、16、32、60 分钟逐步延长重试间隔，之后每小时重试。物理删除成功或对象已不存在时移除任务。任务表仅保存待处理项，历史删除人、删除时间仍在文件表中。上线前已删除的记录不自动补建任务。

每次处理使用按文件编号区分的 SQL Server 应用锁，取得锁后再次检查任务、文件删除标志和存储目标。进程在物理删除后、清除任务前退出时，下次会再次尝试幂等删除。

以下查询仅查看积压情况，时间均为 UTC。

~~~sql
SELECT TOP (100) FileId, CreateTime, Attempts, NextAttemptUtc, LastError
FROM dbo.tb_File_DeleteTask
ORDER BY NextAttemptUtc, FileId;
~~~

StorageRouteChanged 表示存储目标与登记时不同，FileNotDeleted 表示找不到已软删除的原记录。优先核对原存储配置和文件状态，避免将重试指向新对象。其他错误记录异常类型或业务码，不保存供应商错误正文。

## 分片清理

每轮以开始时的 UTC 时间为界，处理已过期且状态为 InProgress、Expired 或 Aborting 的会话。清理和上传使用同一会话锁，在锁内再次检查状态。取消存储分片成功后，事务删除分片明细、清零计数并将会话标为 Aborted。失败会保留会话供后续扫描。Completing 和 Completed 不自动清理，长期停留在 Completing 的会话应通过原完成接口恢复。

~~~sql
SELECT Status, COUNT_BIG(*) AS Sessions, MIN(ExpireTime) AS OldestExpiry
FROM dbo.tb_File_UploadSession
WHERE ExpireTime < SYSUTCDATETIME()
  AND Status IN ('InProgress','Expired','Aborting','Completing')
GROUP BY Status;
~~~

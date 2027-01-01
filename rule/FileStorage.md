# 文件存储

[开发规范总览](README.md)

## 存储路径

普通上传和分片上传在存储桶内使用 `{AppName}/{AreaName}/{OwnerKey}/{OwnerId}/{FileNameN}`。应用、区域和归属各占一级目录，大小写以文件夹配置为准。文件列表、预览、下载、公开链接和新建删除任务使用同一规则。

| 用途 | 桶内路径 |
| --- | --- |
| 文件管理默认上传 | `LinkWin/default/file/{OwnerId}/{FileNameN}` |
| 提单收件人附件和授权函 | `BZSS/Base/Consignee/{收件人ID}/{FileNameN}` |
| 海运订单附件 | `BZSS/Order/OdrHy/{订单ID}/{FileNameN}` |
| 用户头像 | `BASE/Auth/User/{用户ID}/{FileNameN}` |

## 存储桶与上传会话

文件、上传会话和分片的编号遵循[主键与编号类型](Database.md#主键与编号类型)。存储桶的普通查询只返回 `IsDeleted` 为 0 或 NULL 的记录。更新时再检查删除标记和受影响行数，避免并发修改恢复已删除记录。

新上传按名称查找未删除的桶。已有文件和上传会话可以通过 `GetIncludingDeletedAsync` 定位原存储位置，供读取及清理使用。删除任务和分片操作共用并发限制，各自按文件编号或上传会话加锁。

## 路径变更与清理

- 修改文件夹配置时核对上传、预览、下载、分片与删除任务使用的对象路径。系统不会自动迁移已有对象或回退读取旧路径。
- 路径切换、IIS 临时目录、删除补偿与分片清理见[文件维护手册](../doc/md/FileMaintenance.md)。需要识别的附件还要核对 [Docs 识别方案](../doc/md/DocsApi.md)及[业务附件规则](../doc/md/Serv5Attn.md)。

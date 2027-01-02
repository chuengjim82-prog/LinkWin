# 统一消息中心

## 收件范围

LinkWinBase.dbo.tb_Msgs_Message 保存消息内容。AppsId 为 tb_Auth_AppsInfo.Id，明确传 0 时，同一接收人从任一已授权应用可读。省略 AppsId 不允许发送。tb_Msgs_Receiver 按 MessageId 和 UserId 唯一，跨应用共享该用户的已读、处理和删除状态。个人操作不影响其他接收人。时间使用 UTC，按用户时区显示。

管理后台和业务系统共用顶部铃铛。进入系统、窗口重新聚焦、打开面板以及可见时每 60 秒刷新。全部已读仅覆盖当前应用可见的消息，包括公共消息。已读与已处理独立，处理待办不会执行订单业务。普通消息显示原文，MASAR 使用事件编码和参数按中文、英语、阿拉伯语显示。

## 系统设置 → 消息管理

管理后台入口为 `/msg/manage`。在 LinkWinBase 执行 [MsgMenu.sql](../sql/MsgMenu.sql) 登记菜单、三语名称和接口映射。脚本不授予角色权限。系统管理员以外的用户需要单独配置功能权限。

| 权限编码 | 范围 |
| --- | --- |
| `settings.messages.view` | 查看所有应用的消息、发送记录、人数及接收明细，包含个人软删除记录。仅授予允许查看全系统消息正文和接收人信息的人员 |
| `settings.messages.send` | 搜索目标用户、角色、部门，发布公告或发送通知。需要使用管理页面的发送人员同时授予查看权限 |

管理接口位于 `/base/api/msg/manage`，GET 根路径用于分页查询，`/apps` 返回应用，`/{id}/receivers` 返回接收明细，`/targets` 用于搜索发送对象。时间筛选按用户时区取起止日期，包含结束日。查看详情不改变个人阅读、处理、删除状态。

发布公告使用类型 5，发送通知可选系统、业务、待办、预警。先选应用，再指定接收人或明确选中全部有效用户。仅 `AllUsers=true` 表示全员，不能和用户、角色或部门列表混用。应用为 0 时全员覆盖全部有效账号，具体应用只发给具备有效访问权限的账号。发送前预览，成功后刷新记录。管理端不提供代读、修改或删除操作。

## 接口

网关路径为 `/base/api/msg/message`。个人接口通过当前令牌及应用授权确定用户和应用，忽略外部指定的身份。查询仅返回有效期内、已启用、未删除的本人消息。

| 方法 | 相对路径 | 含义 |
| --- | --- | --- |
| GET | `?filter=all&page=1&size=20` | 返回 rows、total。filter 支持 all、unread、todo、alert，todo 仅含未处理待办 |
| GET | `/unread-count` | 当前未读数 |
| POST | `/{id}/read`、`/read-all` | 单条或全部已读 |
| POST | `/{id}/handle`、`/{id}/delete` | 待办或预警标记处理、个人软删除。id 为消息 ID |
| POST | `/send` | BASE 系统管理员或具备发送消息权限的用户可发送，返回消息 ID |

发送字段见 [MessageSend](../../src/LinkWin.Dtos.Base/Msg/Message/MessageSend.cs)。UserIds、RoleIds（功能角色）、DeptIds（直接部门成员）取并集，过滤无效成员和未授权目标账号。收件人按发送时快照保存。MsgTypei 取 1 系统、2 业务、3 待办、4 预警、5 公告。Priorityi 取 1 普通、2 重要、3 紧急。应用专属消息可附站内 RoutePath，目标页独立校验权限。公共消息不携带应用专属路由。AppsId、MsgCode、非空 UniqueKey 组合用于幂等，重试不会扩大发送范围。Order.Masar. 前缀保留给业务投递。

## 部署

已有单数前缀消息表的环境先在 LinkWinBase 执行 [MsgRename.sql](../sql/MsgRename.sql)，原地改名并同步两库的存储过程、视图和触发器。随后更新 Base API。新装跳过改名脚本。

要求两库在同一 SQL Server 实例。先部署海运订单和[任务基础脚本](JobsDeployment.md)。按顺序执行，保持同一文件的各 GO 批次在同一连接中，出错立即停止并回滚。

1. LinkWinBase 执行 [MsgBase.sql](../sql/MsgBase.sql)、[MsgOptions.sql](../sql/MsgOptions.sql)、[MsgInbox.sql](../sql/MsgInbox.sql)。选项使用当前语言项表 tb_Basc_LangItem。收件箱视图需要读取业务库订单与提单。
2. LinkWinBzss 执行 [MsgMasar.sql](../sql/MsgMasar.sql)。投递账号需要读取应用登记、执行 Base 的 usp_Msg_Send、读取消息和更新接收状态。
3. 旧版升级前备份，确认旧表无额外依赖后执行 [MsgMigrate.sql](../sql/MsgMigrate.sql)。脚本锁定旧表，搬迁并核对业务键、用户、创建与已读时间，核对失败回滚。成功后移除旧物理表，保留同名兼容视图和触发器供滚动升级。新装无需执行此步。
4. 重新构建并启动 Base、Bzss、两个前端和选用的一个任务宿主。所有旧客户端下线后可移除兼容视图，其触发器随视图移除。全程仅使用逻辑关联。

## MASAR

订单事务向 LinkWinBzss.dbo.tb_Order_MasarMsgOutbox 写入待投递事件。经办人 OperatorId 缺失时取 CreatorId，均缺失时跳过。提交后立即尝试投递，失败保留事件，由 Wkr 或 Con 每 10 秒重试。通过 BZSS 编码查找实际应用 ID。按订单、提单、提单号、事件、上网时间及接收人去重。成功登记时标记对应待办和预警已处理，保留独立阅读状态。查询时复核经办人、提单归属、号码及订单阶段。队列持续积压时检查应用登记、跨库权限和任务宿主错误日志，无需重新执行订单登记。

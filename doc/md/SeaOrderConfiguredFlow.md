# 海运订单状态提交

本次导入使用《订单状态管理表.xlsx》Sheet1 的 18 条记录。仅适用于空状态库的脚本为 [SeedSeaOrderStatuses.sql](../sql/SeedSeaOrderStatuses.sql)。开发库已导入，原订单及基础服务关联未迁移。

## 业务状态定义

菜单位于「产品服务 → 业务状态定义」，页面地址为 `/base/serv6-status`，接口为 `/bzss/api/base/serv6-status`。定义表和视图分别为 `tb_Base_Serv6Status`、`vw_Base_Serv6Status`，定义表的 `ServItemId` 指向 `tb_Base_Serv4Item.Id`。语言区为 `Base.Serv6Status`。

### 从 Serv5Status 升级

1. 在 LinkWinBzss 执行 [Serv6StatusMigration.sql](../sql/Serv6StatusMigration.sql) 预检。脚本同时访问同一实例的 LinkWinBase。若仍使用 `tb_Order_DefStatus`，先完成[历史改名](../sql/Serv5StatusMigration.sql)和[空关联表合并](../sql/Serv5StatusItem.sql)。
2. 停止使用该库的旧 Bzss，设置 `@Apply=1` 后执行迁移。脚本保留表、视图和所有状态 ID，更新费用视图、菜单、五条接口权限和语言键。订单、货柜、附件和费用的引用无需重写。
3. 同步更新 Bzss 和业务前端。Base 的开发菜单初始化也已改用新地址。已登录用户刷新页面，再次预检的 `ViewsToUpdate` 和 `RoutesToUpdate` 应均为 0。
4. 已有中英阿文沿用原记录。缺少页面资源时在 LinkWinBase 执行[页面语言脚本](../sql/OrderServiceStatusUILanguage.sql)和[公共语言脚本](../sql/CommonUILanguage.sql)。详见[语言维护](LanguageAdmin.md)。

## 配置

已有海运状态库执行 [申报阶段升级](../sql/SeaOrderPendingOpen.sql)，与 Bzss 和业务前端同时更新。一级待申报（3）下，资料审核通过后进入待上网（30），登记 MASAR 时间并计算 24 小时截止时间后进入待申报（31）。登记 Fasha 申报后进入清关中（40），此时才启动货柜。30 和 31 均按整单操作，取消分支为 90。阶段附件和必缴费用在离开各自阶段时校验。

- 订单头 `tb_Order_BaseInfo` 用 `Status1Id / Status1i` 保存一级定义 ID 和业务值，用 `Status2Id / Status2i` 保存二级定义 ID 和业务值。货柜 `tb_OdrHy_Container` 各自保存 `Status2Id / Status2i`。ID 指向 `tb_Base_Serv6Status.Id`，值对应同一条定义的 `Statusi`。服务端在同一事务内更新，提单进度随订单头更新。
- 升级现有库时，从项目根目录以 SQLCMD 模式对 LinkWinBzss 执行 [OrderStatusIds.sql](../sql/OrderStatusIds.sql)，同步更新 Bzss 和业务前端。脚本保留原状态值，按业务类型、子类、产品组成和父子关系回填可唯一确定的定义 ID。未匹配的历史订单保留空 ID，未启动的货柜保留 `Status2i=0` 和空 ID。回填会更新 RowVer，已打开的订单应刷新后再操作。
- `ParentId` 指向一级定义的主键。Y/N 填同层级的状态值，0 表示无此分支。状态码和状态值按业务类型、子类、层级区分。业务子类 0 表示通用。
- 定义表支持 int。订单头两个状态值列仍为 tinyint，实际流转值限定为 1 至 255。请先建目标状态再配置下一状态。
- 一级状态固定通用。二级状态的 ServItemId 为 0 时通用，为正数时只适用于包含该有效基础服务的产品。17 条定义迁移时均为 0。修改前请确认各产品的 Y/N 路径都有可用目标，遇到不适用的目标时提交会被拦截。

## 调用

沿用 `POST /bzss/api/order/sea-order/command`。订单确认、资料审核通过和申报分别使用 `confirm`、`passDocs`、`declare`，通过各自业务校验后调用 `SeaOrderService.Advance`。编辑页的 `submit-review` 复用确认逻辑。取消走 `cancel`，受可否取消标志限制。N 分支需要填写原因。

待审核订单可由审核人执行 `returnDocs`（退回资料上传），在 `values.Reason` 填写退回原因。系统按本单适用的状态定义核对待确认到待审核的 Y 分支，将订单从待审核（2 / 20）退回待确认（1 / 10），记录操作轨迹。已上传的文件和逐项审核结果保留，重新上传时只重置对应附件的审核结果。取消委托仍走原有 N 分支。

货柜提交示例，版本号和 ID 从当前详情获取，同一操作重试沿用 requestId。

```json
{
  "action": "advanceY",
  "requestId": "49e0b586-dfcc-4da9-bb60-0722f28e7af8",
  "orderId": 101,
  "rowVer": "<订单 RowVer>",
  "containerId": 201,
  "containerVersion": "<货柜 RowVer>",
  "values": {}
}
```

查验中选择 N 时使用 `advanceN`，在 `values.Reason` 中填写原因。查验中的 N 是显式配置的分支，即使一级执行中未配置 N 也可用。

申报成功进入清关中时初始化全部有效柜。其后只更新指定货柜。A 柜已到 42、B 柜还在 40 时提单保持 40。B 柜进入 41 后提单进入 41。全部还柜后更新到 8 / 80。分支不一致且无共同后续进度时，提单停留在最后共同状态，不自动整单取消或完成。

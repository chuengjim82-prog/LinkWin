# 海运订单状态提交

本次导入使用《订单状态管理表.xlsx》Sheet1 的 17 条记录。仅适用于空状态库的脚本为 [SeedSeaOrderStatuses.sql](../sql/SeedSeaOrderStatuses.sql)。开发库已导入，原订单及基础服务关联未迁移。

## 业务状态定义

菜单位于「产品服务 → 业务状态定义」，页面地址为 `/base/serv5-status`，接口为 `/bzss/api/base/serv5-status`。定义表和视图分别为 `tb_Base_Serv5Status`、`vw_Base_Serv5Status`，定义表的 `ServItemId` 指向 `tb_Base_Serv4Item.Id`。语言区为 `Base.Serv5Status`。

从旧库升级时，先执行[改名迁移](../sql/Serv5StatusMigration.sql)，再在 LinkWinBzss 执行[合并脚本](../sql/Serv5StatusItem.sql)，最后在 LinkWinBase 执行[页面语言脚本](../sql/OrderServiceStatusUILanguage.sql)。合并脚本只处理空关联表，删除旧表和视图，将原 service-status.* 权限迁至新菜单和接口，保留原角色授权。同步发布 Bzss 和业务前端。

## 配置

- 一级状态存入 `tb_Order_BaseInfo.Statusi`，二级待办存入 `Status1`，逐柜状态存入 `tb_OdrHy_Container.Statusi`。提单进度随订单头更新。
- `ParentId` 指向一级定义的主键。Y/N 填同层级的状态值，0 表示无此分支。状态码和状态值按业务类型、子类、层级区分。业务子类 0 表示通用。
- 定义表支持 int。订单头两个状态列仍为 tinyint，实际流转值限定为 1 至 255。请先建目标状态再配置下一状态。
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

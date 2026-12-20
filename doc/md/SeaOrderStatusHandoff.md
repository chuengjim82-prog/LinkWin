# 海运订单页面开发交接｜订单与状态表

2026-12-20 · LinkWinBzss.dbo · [本地海运订单](http://127.0.0.1:6680/sea-orders)

> 给接手开发的聊天。先读本文，再按需查 [8 张业务表逐字段字典、类型和索引](OrderStructure.md) 和 [清关、清派流程](OrderHyUI.md)。沿用现有表和接口，无需重新建表或执行初始化脚本。旧截图仅参考布局，标签以当前配置为准。

已执行 [一级状态合并脚本](../sql/OrderPendingConfirmation.sql)。新建保存即为待确认（10），允许编辑、确认、退回或取消。仅已退回订单需要重新提交。

## 1. 页面最重要的约定

订单和提单是一件业务。**到清关中为止，按单办理。首次查验或放行时确认完整柜清单，之后每个柜独立办理。** 提单独立存字段，沿用订单的业务阶段。

| 页面 | 状态定义 StatusLevel / ObjectType | 当前值存在哪里 | 列表返回字段 | 行单位 |
|---|---|---|---|---|
| 一级，订单管理状态 | 1 / 1 | tb_Order_BaseInfo.Statusi | OrderStatus | 单 |
| 二级，订单待办 | 2 / 1 | tb_Order_BaseInfo.Status1 | OrderStage | 单 |
| 二级，货柜待办 | 2 / 2 | tb_OdrHy_Container.Statusi | ContainerStatus | 柜 |

两组筛选，三个存值位置。二级标签按所选一级分组。二级共用一组标签，按对象切换行单位。字段 `Status1` 末尾为数字 1，`Statusi` 末尾为字母 i。数值 30 在三处分别表示执行中、清关中、待提柜。只用数字匹配会串状态。费用表的 Statusi 单独使用。

## 2. 订单表和服务配置

```mermaid
erDiagram
    tb_Order_BaseInfo ||--o| tb_Order_Waybill : OrderId
    tb_Order_BaseInfo ||--o| tb_Order_Invoice : OrderId
    tb_Order_BaseInfo ||--o{ tb_OdrHy_Container : OrderId
    tb_Order_BaseInfo ||--o{ tb_OdrHy_GoodsInfo : OrderId
    tb_Order_BaseInfo ||--o{ tb_Order_ServiceAttn : OrderId
    tb_Order_BaseInfo ||--o{ tb_Order_ServiceCost : OrderId
    tb_Order_BaseInfo ||--o{ tb_Order_TrackingInfo : OrderId
    tb_Base_Serv3Name ||--o{ tb_Order_BaseInfo : ServNameId
    tb_Base_Serv3Name ||--o{ tb_Base_Services : ServNameId
    tb_Base_Serv4Item ||--o{ tb_Base_Services : ServItemId
    tb_Base_Serv4Item ||--o{ tb_Base_Serv4ItemStatus : ServItemId
    tb_Order_DefStatus ||--o{ tb_Base_Serv4ItemStatus : DefStatusId
```

图表示业务归属。子表 OrderId 对应主表 Id。保存时校验所有关联的柜、发票属于当前订单。

| 表或视图 | 基数和页面用途 | 关键字段 |
|---|---|---|
| tb_Order_BaseInfo | 海空陆共用主表，海运业务类型 HY | Id、OrderNo、OrderDate、CustomerId、ServKindId、ServTypeId、ServNameId、CustAgentId、NeedDelivery、SaleManId、OperatorId、XsBjInfoId、Statusi、Status1、ClosedAt、RowVer |
| tb_Order_Waybill | 一单一份有效提单，Id 为自增主键，OrderId 关联订单，待确认时可缺 | WaybillNo、Vessel、VoyageNo、CustomsPortId、ETA、ClearanceMode、MasarSeenAt、DeadlineAt、DeclarationNo、ManifestConfirmedAt、SplitAt |
| tb_Order_Invoice | 一单一张商业发票，Id 为主键，OrderId 唯一，待确认时可缺 | InvoiceNo、InvoiceDate、Currency、TtlAmount |
| tb_OdrHy_Container | 一单多柜，查验、运输、暂存、签收、还柜均落在本表 | Id、ContainerNo、SizeType、Statusi、InspectionNo、HoldTime、ReleasedAt、InstructedAt、PickupMode、PickedUpAt、StorageInTime、StorageOutTime、DeliveryStartTime、SignedTime、NeedReturn、ReturnedTime、ReturnedPortTime、ClosedAt、CloseReason、RowVer |
| tb_OdrHy_GoodsInfo | 多行商品，可关联发票和柜 | InvoiceId、ContainerId、LineNo、GoodsName、HsCode、Quantity、Price、Amount、Currency |
| tb_Order_ServiceAttn | 建单时从产品包含的基础服务生成附件清单，柜级凭证通过上传轨迹关联 | OrderId、ServItemAttnId、AttnName、FormFileId、IsUpload、NeAudit、IsAudit、AuditResult、NeExtract、IsExtract |
| tb_Order_ServiceCost | 多笔费用，Direction 1 应收、2 应付 | ContainerId、ServItemCostId、FeeItemId、XsBjItemId、CgBjItemId、SupplierId、Amount、Currency |
| tb_Order_TrackingInfo | 多次操作，ContainerId 为空表示订单级 | EventCode、FromStatus、ToStatus、OccurredAt、OperatorId、RequestId、BeforeJson、AfterJson |
| vw_Order_BaseInfoHy | 列表一单一行，柜级查询另联货柜表 | ContainerCount、ReleasedCount、SignedCount、PendingReturnCount、ReturnedCount、ReturnedPortCount、ClosedCount |

**产品选择**。tb_Base_Serv1Kind 下并列选择 tb_Base_Serv2Type（ServTypeId，JZX 集装箱、XZC 散装船）和 tb_Base_Serv3Name（ServNameId，产品服务）。产品通过 tb_Base_Services / vw_Base_Services 组合 tb_Base_Serv4Item。清关含 HYCG，清派含 HYCG 和 HYPS。销售报价、采购成本均按产品服务配置。订单直接引用产品，无 tb_Order_Service。已用产品的组成应保持稳定，修改组成会影响历史订单读取的服务范围。

当前海运保存逻辑要求包含 HYCG，组成仅支持 HYCG、HYPS。纯派送、头程和全程不能仅靠增添标签开通。

## 3. 状态配置表

| 表 | 字段和类型 | 用途 |
|---|---|---|
| tb_Order_DefStatus | Id int，ServKindId / ServTypeId int | 定义 ID、业务类型和可选子类型。查询取通用或 HY，当前柜级限定 JZX |
| 同上 | StatusLevel tinyint，ObjectType int，Statusi int，Statuss varchar | 层级、对象、业务数值、稳定文本编码。订单和柜存业务数值，关联表存定义 ID |
| 同上 | NameLtId int，DisColor varchar，SortIndex tinyint | 多语言文本引用、标签颜色、排序 |
| 同上 | IsActived / IsVisibled / IsFinished / IsDeleted bit，Remark varchar | 启用、导航可见、终态、软删除、备注。开发库定义表除 Id 外字段允许空值，配置时显式填写标志 |
| tb_Base_Serv4ItemStatus | Id int，ServItemId int，DefStatusId int，IsDeleted bit，Remark varchar | 基础服务与状态多对多。前四项非空。两表均有创建、更新、删除人及时间 |
| vw_Base_Serv4ItemStatus | ServItemCode、ServItemActived、ServItemNameLtId、DefServKindId、DefStatusNameLtId、DefStatusIndex 等 | 维护和查询关联。视图有意保留已删除的基础服务和状态，勿在视图中统一过滤 |

业务查询由定义表出发，排除已删除定义，独立汇总有效关联和未删除、启用的基础服务。视图 IsDeleted 指关联行。一级无需关联，不能通过内连接丢掉一级。二级通过基础服务共享，一个状态关联两个服务也只显示一次。配置决定展示范围，动作前置条件和落库逻辑仍由后端校验。

### 一、二级状态对照

[初始化脚本](../sql/SeaOrderStatuses.sql) 默认只补缺项。旧版已完成一次性替换，不要再次开启替换开关。现有 17 条定义、17 条基础服务关联（清关 8、派送 9）、17 条中文及 34 条英阿翻译。业务数值与定义自增 ID 不同。父级分组由页面 parentStatus 和后端查询共同实现，表中没有父 ID 字段。

| 所属一级 | 层级/对象 | 筛选值 | Statuss | 中文 | 基础服务 | 属性 |
|---|---|---:|---|---|---|---|
| — | 1/1 | 10 | Mgmt.PendingConfirmation | 待确认 | — | 进行中 |
| — | 1/1 | 20 | Mgmt.PendingApproval | 待审核 | — | 进行中 |
| — | 1/1 | 30 | Mgmt.Confirmed | 执行中 | — | 进行中 |
| — | 1/1 | 90 | Mgmt.Completed | 已完成 | — | 终态 |
| — | 1/1 | 99 | Mgmt.Cancelled | 已退回 | — | 终态 |
| 待确认 | 2/1 | 0 | Sea.PendingConfirmation | 待确认 | 清关、派送 | 进行中 |
| 待审核 | 2/1 | 10 | Sea.Review | 待审核 | 清关、派送 | 进行中 |
| 执行中 | 2/1 | 20 | Sea.Declare | 待申报 | 清关 | 进行中 |
| 执行中 | 2/1 | 30 | Sea.Clearing | 清关中 | 清关 | 进行中 |
| 执行中 | 2/2 | 20 | Box.Inspect | 查验中 | 清关 | 进行中 |
| 执行中 | 2/2 | 30 | Box.PendingPickup | 待提柜 | 清关、派送 | 进行中 |
| 执行中 | 2/2 | 55 | Box.Storage | 暂存中 | 派送 | 进行中 |
| 执行中 | 2/2 | 60 | Box.Deliver | 出派中 | 派送 | 进行中 |
| 已完成 | 2/1 | 90 | Sea.Closed | 已完成 | 清关、派送 | 终态 |
| 已完成 | 2/2 | 70 | Box.Signed | 已签收 | 派送 | 终态 |
| 已完成 | 2/2 | 90 | Box.Returned | 已还柜 | 派送 | 终态 |
| 已退回 | 2/1 | 99 | Sea.Cancelled | 已退回 | 清关、派送 | 终态 |

**导航与原始操作状态**。保留操作流程的原始值，接口返回原值以确定权限和可用动作。导航的分组规则如下。

- 两级「已退回」筛选值均为 99，包含原始 40（退回后可编辑重提）和 99（取消后终止）。操作权限按原始值判断。一级 10、20、90、99 对应二级订单筛选值 0、10、90、99。
- 一级 30 下，订单阶段 20 对应待申报，30 和 40 对应清关中。分柜阶段 50 按柜查询。执行中尚在整理或审核资料的订单（阶段 0、10）保留在执行中「全部」，不重复列入其他一级。
- 执行中未关闭的柜，查验中含 20、25，待提柜含 30、40、50，暂存中为 55，出派中为 60。未启动、分柜待处理、待还柜等没有独立标签，从订单详情办理。
- 已完成下，已完成按订单计数。已还柜按有 ReturnedTime 的柜计数。已签收按有 SignedTime 且无 ReturnedTime 的柜计数。退港与还柜分开处理。

## 4. 办理流程和结束条件

1. 保存 → 待确认 → 待审核 → 执行中。退回需原因，可修改后重新提交。同名一级与二级按上表对应。
2. 进入执行中后提交资料送审，补件时回到资料录入阶段。通过后按清关模式进入待申报或第三方操作中。自行清关记录 MASAR、申报资料和单号，申报后进入清关中。
3. 集装箱首次柜操作确认完整清单（Manifest），写提单 SplitAt 和订单 Status1=50。选中柜执行本次动作，其他柜由 0 转 10。此后按柜操作，允许同单各柜处于不同阶段。批量操作校验归属、重复和 RowVer。
4. 按需查验，异常可处理后放行或退港。退港写 ReturnedPortTime，柜终态 95。放行后下达指令。**只清关**按客户自提确认或我方预约完成结柜。**清派**预约、提柜、可选暂存、派送、签收。无需还柜直接结柜，需要还柜转 80，实际还柜写 ReturnedTime 后结柜。正常结柜写 100、ClosedAt 和 CloseReason。
5. 最后一柜关闭后，订单 Statusi 和 Status1 均转 90 并写 ClosedAt。散装船无柜时，处于执行中且阶段为 30 或 40 可填写依据执行 bulkClose。第三方办理受 ClearanceMode 限制，具体可用动作以服务端为准。

**第三方直达签收分支**。清派且 ClearanceMode=3 时，首次柜操作可以直接签收并触发分柜，后续待处理柜也可直接签收。此模式不走我方查验、放行。签收后仍按 NeedReturn 判断是否需要还柜。

已签收、已还柜是历史事实，查看签收时间、还柜时间和轨迹。需还柜时仍从订单详情处理。退港与还柜分别统计。

## 5. 页面接口和计数

接口前缀 `/bzss/api/sea-orders`。GET options 提供配置，POST search 提供列表和计数。GET {id} 取订单详情，POST save 保存编辑内容，POST command 执行业务动作。提交后刷新详情、列表和统计，避免前端单独推进状态。

- **标签来源**。options.statuses 按 StatusLevel、SortIndex、Id 排序。Statuss 映射为 Code。NameLtId 由后端解析成 DisplayName（LinkWinBase 语言区 Order.DefStatus，中、英、阿）。切换语言重取配置和列表。名称依次回退到 Code、数值。行标签匹配层级、对象、数值，优先匹配子类型，再用通用定义。
- **可见性**。两级均要求 IsActived 和 IsVisibled。一级含可见终态。二级包含可见终态，排除无 Parts 的定义。选择子类时保留通用及匹配子类，选择产品时取 products[].Parts 与状态 Parts 的交集，按逗号拆分基础服务代码。切换一级重置二级为全部。
- **计数**。search 的 primary、stages、counts 各行用数字 Code 和 Qty。这里的 Code 是业务数值，与 options 中的字符串 Code 含义不同。items 为分页数据，total 为当前结果总数。数量为零仍保留可见标签。

| 点击位置 | 查询参数 | 数量来源和条件 |
|---|---|---|
| 一级全部或某管理状态 | status 省略或传数值，scope=all | primary 按普通搜索条件分组，一级全部为各组之和。10 是待确认 |
| 二级全部 | scope=all，清空 code | 当前一级下的订单数，包含尚未开展业务的订单 |
| 二级订单待办 | scope=order，code=阶段值 | stages，按上表映射后计单 |
| 二级柜待办 | scope=container，code=柜状态值 | counts，按上表映射后计柜 |

例如一张执行中的清派单有三柜，A 查验中、B 出派中、C 暂存中。两处“全部”各为 1 单，查验中、出派中、暂存中各为 1 柜。点暂存中只显示 C，打开详情仍以 OrderId 定位原单。柜号检索在订单模式命中所属订单，在柜模式仅命中对应柜。不能把二级数相加当订单数。

## 6. 交接验收与已知现象

2026-12-20 排查记录：页面只显示两个“全部”时，6603 端口运行的是未提供 statuses 的旧版 Bzss。切换到新版服务并刷新页面后，合并前开发库显示 7 个一级状态和 14 个二级待办，另各有一个“全部”。页面在选项请求失败、响应缺少 statuses 或未筛选时缺少任一级可见配置的情况下会提示重新加载。重新加载会同步更新选项、当前页和统计。无需重建表或重新初始化数据。

1. 核对运行中的 Bzss 服务版本和 GET options 是否成功，响应有无 statuses、行字段大小写是否匹配。若一级也消失，先检查定义加载和可见性，一级不依赖服务关联。加载失败建议提示重试。
2. 若仅二级缺失，核对 Parts、产品组成、子类、删除与启用标志。按种子配置无筛选时应有 5 个一级和 12 个二级标签，另各有一个“全部”。选择清关应隐藏出派中，选择清派应能看到，散装船应隐藏柜级标签。
3. 若标签有而数量空，单独检查 search。仅有一张待确认订单时一级全部和待确认各 1，二级全部和待确认各 1 单，其余为零。切换语言、窄屏、按柜筛选后返回全部均需验证。禁止用固定中文数组掩盖接口异常。

### 接手时从这些文件开始

- [列表与导航](../../web/LinkWinBzss/src/pages/sea/SeaOrders.tsx) · [状态匹配与过滤](../../web/LinkWinBzss/src/pages/sea/model.ts)
- [配置与统计 SQL](../../src/LinkWin.Repo.Bzss/Order/SeaRepository.Queries.cs) · [多语言解析](../../src/LinkWin.Serv.Bzss/Order/SeaOrderService.cs)
- [订单动作](../../src/LinkWin.Serv.Bzss/Order/SeaOrderService.Commands.cs) · [分柜及结柜](../../src/LinkWin.Serv.Bzss/Order/SeaOrderService.Containers.cs)
- [后端测试](../../tests/LinkWin.IntegrationTests/SeaOrderTests.cs) · [列表测试](../../web/LinkWinBzss/e2e/sea.spec.mjs) · [编辑测试](../../web/LinkWinBzss/e2e/sea-editor.spec.mjs)

# 海运订单表结构与逻辑关系

2026-12-30 核对 LinkWinBzss 开发库 dbo 架构。8 张表共 294 个字段，22 个索引（含主键及唯一约束索引），另有 1 个列表视图。物理外键为 0。下图表示业务归属，数据库仍通过主键、唯一约束和唯一索引限制重复记录。

## 订单归属

```mermaid
erDiagram
    tb_Order_BaseInfo ||--o| tb_Order_Waybill : "提单 OrderId"
    tb_Order_BaseInfo ||--o| tb_Order_Invoice : "发票 OrderId"
    tb_Order_BaseInfo ||--o{ tb_OdrHy_Container : "货柜 OrderId"
    tb_Order_BaseInfo ||--o{ tb_OdrHy_GoodsInfo : "商品 OrderId"
    tb_Order_BaseInfo ||--o{ tb_Order_ServiceAttn : "附件 OrderId"
    tb_Order_BaseInfo ||--o{ tb_Order_ServiceCost : "费用 OrderId"
    tb_Order_BaseInfo ||--o{ tb_Order_TrackingInfo : "轨迹 OrderId"
```

所有子表的 OrderId 均必填，关联订单主表 Id。提单以 Id 为自增主键，每个订单最多有一份未删除的提单。商业发票以 Id 为主键，OrderId 单独唯一。待确认订单可暂缺提单和发票。

## 柜级与发票关联

```mermaid
erDiagram
    tb_OdrHy_Container |o--o{ tb_OdrHy_GoodsInfo : "ContainerId"
    tb_OdrHy_Container |o--o{ tb_Order_ServiceCost : "ContainerId"
    tb_OdrHy_Container |o--o{ tb_Order_TrackingInfo : "ContainerId"
    tb_Order_Invoice |o--o{ tb_OdrHy_GoodsInfo : "InvoiceId"
```

- ContainerId 和 InvoiceId 允许为空。填写时，目标柜或发票的 OrderId 必须与当前记录一致。删除外键后，这项一致性需要写入方校验。
- 一柜可以关联多条商品、附件、费用和轨迹。一条商品明细只能关联一个柜，跨柜时按实际份额拆行。
- 待申报及之前按订单处理。一级管理状态为 Status1Id、Status1i，二级业务阶段为 Status2Id、Status2i。从清关中开始按货柜独立操作，各柜维护自己的 Status2Id、Status2i。定义 ID 与业务值的关系见[状态配置](SeaOrderConfiguredFlow.md)。退港时间 ReturnedPortTime 和还柜时间 ReturnedTime 分别统计。
- vw_Order_BaseInfoHy 按订单汇总，放行、签收、还柜、退港分别按事实时间累计。柜级待办通过 tb_OdrHy_Container.OrderId 关联视图 Id。商业发票金额与应收应付费用分开核算。

## 字段清单

状态定义 ID 与业务值成对列出。现有库升级后，新增的 ID 列位于表尾。SQL Server 的 timestamp 表示 rowversion 并发版本号。索引表列出键列，不含包含列。

### 订单主表 · tb_Order_BaseInfo（35 列）

| 字段 | 类型 | 可空 | 键与属性 | 默认值 |
|---|---|---|---|---|
| Id | bigint | 否 | 自增、主键 | — |
| Status1Id | int | 是 | — | — |
| Status1i | tinyint | 否 | — | — |
| Status2Id | int | 是 | — | — |
| Status2i | tinyint | 是 | — | — |
| OrderNo | varchar(50) | 否 | — | — |
| OrderDate | datetime | 否 | — | — |
| ServKindId | int | 否 | — | — |
| ServTypeId | int | 否 | — | — |
| ServNameId | int | 否 | — | — |
| CustomerId | int | 否 | — | — |
| CustAgentId | int | 否 | — | — |
| DeclarationNo | varchar(50) | 是 | — | — |
| ClearanceTime | datetime | 是 | — | — |
| DeclareDocNo | varchar(50) | 是 | — | — |
| BookingNo | varchar(50) | 是 | — | — |
| TransAgentId | int | 是 | — | — |
| TransAgentDept | varchar(50) | 是 | — | — |
| XsBjInfoId | int | 是 | — | — |
| SaleManId | int | 是 | — | — |
| OperatorId | int | 是 | — | — |
| NeedDelivery | bit | 是 | — | — |
| ClosedAt | datetime2(3) | 是 | — | — |
| Remark | varchar(255) | 是 | — | — |
| RowVer | rowversion | 是 | — | — |
| IsDeleted | bit | 是 | — | — |
| CreatorId | bigint | 是 | — | — |
| CreatorNic | varchar(50) | 是 | — | — |
| CreateTime | datetime | 是 | — | — |
| UpdaterId | bigint | 是 | — | — |
| UpdaterNic | varchar(50) | 是 | — | — |
| UpdateTime | datetime | 是 | — | — |
| DeleterId | bigint | 是 | — | — |
| DeleterNic | varchar(50) | 是 | — | — |
| DeleteTime | datetime | 是 | — | — |

| 索引 | 类型 | 键列 | 过滤条件 |
|---|---|---|---|
| PK_TB_ORDER_BASEINFO | 主键 | Id | — |

### 提单与清关申报 · tb_Order_Waybill（45 列）

| 字段 | 类型 | 可空 | 键与属性 | 默认值 |
|---|---|---|---|---|
| OrderId | bigint | 否 | 有效记录唯一 | — |
| BookingNo | nvarchar(64) | 是 | — | — |
| WaybillNo | nvarchar(64) | 是 | — | — |
| CarrierId | int | 是 | — | — |
| Vessel | nvarchar(200) | 是 | — | — |
| VoyageNo | nvarchar(64) | 是 | — | — |
| OriginPortName | varchar(100) | 是 | — | — |
| DestPortName | varchar(100) | 是 | — | — |
| CustomsPortId | int | 是 | — | — |
| CustomsId | int | 是 | — | 海关，关联 vw_Base_SuppCustoms.Id |
| BrokerAuthCode | varchar(50) | 是 | — | 提单必填，按收货主体和清关口岸选择 |
| ETD | datetime2(3) | 是 | — | — |
| ETA | datetime2(3) | 是 | — | — |
| ArrivedAt | datetime2(3) | 是 | — | — |
| DischargedAt | datetime2(3) | 是 | — | — |
| ManifestConfirmedAt | datetime2(3) | 是 | — | — |
| SplitAt | datetime2(3) | 是 | — | — |
| ShipperName | nvarchar(200) | 是 | — | — |
| ShipperAddress | nvarchar(500) | 是 | — | — |
| ConsigneeId | int | 是 | — | — |
| ConsigneeName | nvarchar(200) | 是 | — | — |
| Packages | int | 是 | — | — |
| GrossWeight | decimal(19,4) | 是 | — | — |
| Volume | decimal(19,4) | 是 | — | — |
| ClearanceMode | int | 是 | — | — |
| BrokerId | int | 是 | — | — |
| MasarSeenAt | datetime2(3) | 是 | — | — |
| DeadlineAt | datetime2(3) | 是 | — | — |
| DeclarationNo | nvarchar(64) | 是 | — | — |
| ExternalRefNo | nvarchar(64) | 是 | — | — |
| SubmittedAt | datetime2(3) | 是 | — | — |
| AcceptedAt | datetime2(3) | 是 | — | — |
| FailureReason | nvarchar(500) | 是 | — | — |
| Remark | nvarchar(500) | 是 | — | — |
| IsDeleted | bit | 否 | — | `((0))` |
| CreatorId | int | 否 | — | — |
| CreatorNic | varchar(50) | 否 | — | — |
| CreateTime | datetime | 否 | — | `(getdate())` |
| UpdaterId | int | 是 | — | — |
| UpdaterNic | varchar(50) | 是 | — | — |
| UpdateTime | datetime | 是 | — | — |
| DeleterId | int | 是 | — | — |
| DeleterNic | varchar(50) | 是 | — | — |
| DeleteTime | datetime | 是 | — | — |
| Id | bigint | 否 | 自增、主键 | — |

| 索引 | 类型 | 键列 | 过滤条件 |
|---|---|---|---|
| IX_tb_Order_Waybill_ETA | 普通 | ETA | — |
| IX_tb_Order_Waybill_WaybillNo | 普通 | WaybillNo | — |
| PK_tb_Order_Waybill | 主键 | Id | — |
| UX_tb_Order_Waybill_OrderId | 唯一 | OrderId | IsDeleted = 0 |

### 商业发票 · tb_Order_Invoice（22 列）

| 字段 | 类型 | 可空 | 键与属性 | 默认值 |
|---|---|---|---|---|
| Id | bigint | 否 | 自增、主键 | — |
| OrderId | bigint | 否 | 唯一 | — |
| InvoiceNo | nvarchar(64) | 是 | — | — |
| InvoiceDate | date | 是 | — | — |
| Exporter | nvarchar(200) | 是 | — | — |
| BussType | nvarchar(64) | 是 | — | — |
| TransType | nvarchar(64) | 是 | — | — |
| DealDetails | nvarchar(500) | 是 | — | — |
| Currency | char(3) | 是 | — | — |
| TtlAmount | decimal(19,4) | 是 | — | — |
| IsPaymentVoucher | bit | 是 | — | — |
| Remark | nvarchar(500) | 是 | — | — |
| IsDeleted | bit | 否 | — | `((0))` |
| CreatorId | int | 否 | — | — |
| CreatorNic | varchar(50) | 否 | — | — |
| CreateTime | datetime | 否 | — | `(getdate())` |
| UpdaterId | int | 是 | — | — |
| UpdaterNic | varchar(50) | 是 | — | — |
| UpdateTime | datetime | 是 | — | — |
| DeleterId | int | 是 | — | — |
| DeleterNic | varchar(50) | 是 | — | — |
| DeleteTime | datetime | 是 | — | — |

| 索引 | 类型 | 键列 | 过滤条件 |
|---|---|---|---|
| PK__tb_Order__3214EC0734A2D1C9 | 主键 | Id | — |
| UQ__tb_Order__A0B1150E63DFEA5A | 唯一 | OrderId,Id | — |
| UQ__tb_Order__C3905BCE6CDA417C | 唯一 | OrderId | — |

### 货柜与柜级作业 · tb_OdrHy_Container（77 列）

| 字段 | 类型 | 可空 | 键与属性 | 默认值 |
|---|---|---|---|---|
| Id | bigint | 否 | 自增、主键 | — |
| OrderId | bigint | 否 | — | — |
| ContainerNo | nvarchar(64) | 否 | — | — |
| SizeType | nvarchar(64) | 是 | — | — |
| SealNo | nvarchar(64) | 是 | — | — |
| Packages | int | 是 | — | — |
| GrossWeight | decimal(19,4) | 是 | — | — |
| Volume | decimal(19,4) | 是 | — | — |
| Status2Id | int | 是 | — | — |
| Status2i | int | 否 | — | `((0))` |
| ClosedAt | datetime2(3) | 是 | — | — |
| CloseReason | nvarchar(200) | 是 | — | — |
| Remark | nvarchar(500) | 是 | — | — |
| NeedInspection | bit | 是 | — | — |
| InspectionNo | nvarchar(64) | 是 | — | — |
| InspectionTime | datetime2(3) | 是 | — | — |
| InspectionResult | int | 是 | — | — |
| InspectionRemark | nvarchar(500) | 是 | — | — |
| HoldTime | datetime2(3) | 是 | — | — |
| HoldReason | nvarchar(500) | 是 | — | — |
| GuaranteeNo | nvarchar(64) | 是 | — | — |
| ResolvedTime | datetime2(3) | 是 | — | — |
| Resolution | nvarchar(500) | 是 | — | — |
| ReturnedPortTime | datetime2(3) | 是 | — | — |
| ReleasedAt | datetime2(3) | 是 | — | — |
| InstructedAt | datetime2(3) | 是 | — | — |
| PickupMode | int | 是 | — | — |
| CsReceiverId | int | 是 | — | — |
| DeliveryAddress | nvarchar(500) | 是 | — | — |
| ReceiverName | nvarchar(200) | 是 | — | — |
| ReceiverPhone | nvarchar(64) | 是 | — | — |
| PickupSupplierId | int | 是 | — | — |
| PickupBookingNo | nvarchar(64) | 是 | — | — |
| PickupAppointmentAt | datetime2(3) | 是 | — | — |
| PickupPlate | nvarchar(64) | 是 | — | — |
| PickupDriver | nvarchar(200) | 是 | — | — |
| PickupPhone | nvarchar(64) | 是 | — | — |
| PickedUpAt | datetime2(3) | 是 | — | — |
| YardId | int | 是 | — | — |
| StorageInTime | datetime2(3) | 是 | — | — |
| StorageOutTime | datetime2(3) | 是 | — | — |
| StorageRemark | nvarchar(500) | 是 | — | — |
| DeliverySupplierId | int | 是 | — | — |
| DeliveryBookingNo | nvarchar(64) | 是 | — | — |
| DeliveryAppointmentAt | datetime2(3) | 是 | — | — |
| DeliveryPlate | nvarchar(64) | 是 | — | — |
| DeliveryDriver | nvarchar(200) | 是 | — | — |
| DeliveryPhone | nvarchar(64) | 是 | — | — |
| DeliveryStartTime | datetime2(3) | 是 | — | — |
| DeliveryArrivedAt | datetime2(3) | 是 | — | — |
| SignedTime | datetime2(3) | 是 | — | — |
| SignedBy | nvarchar(200) | 是 | — | — |
| SignedRemark | nvarchar(500) | 是 | — | — |
| SignedUserId | int | 是 | — | — |
| SignedUserNic | nvarchar(200) | 是 | — | — |
| NeedReturn | bit | 是 | — | — |
| LastReturnDay | date | 是 | — | — |
| ReturnYardId | int | 是 | — | — |
| ReturnedTime | datetime2(3) | 是 | — | — |
| ReturnedRemark | nvarchar(500) | 是 | — | — |
| ReturnSupplierId | int | 是 | — | — |
| ReturnBookingNo | nvarchar(64) | 是 | — | — |
| ReturnAppointmentAt | datetime2(3) | 是 | — | — |
| ReturnPlate | nvarchar(64) | 是 | — | — |
| ReturnDriver | nvarchar(200) | 是 | — | — |
| ReturnPhone | nvarchar(64) | 是 | — | — |
| RowVer | timestamp | 否 | — | — |
| IsDeleted | bit | 否 | — | `((0))` |
| CreatorId | int | 否 | — | — |
| CreatorNic | varchar(50) | 否 | — | — |
| CreateTime | datetime | 否 | — | `(getdate())` |
| UpdaterId | int | 是 | — | — |
| UpdaterNic | varchar(50) | 是 | — | — |
| UpdateTime | datetime | 是 | — | — |
| DeleterId | int | 是 | — | — |
| DeleterNic | varchar(50) | 是 | — | — |
| DeleteTime | datetime | 是 | — | — |

| 索引 | 类型 | 键列 | 过滤条件 |
|---|---|---|---|
| IX_tb_OdrHy_Container_ContainerNo | 普通 | ContainerNo | — |
| IX_tb_OdrHy_Container_Status2i_OrderId | 普通 | Status2i,OrderId | — |
| PK__tb_OdrHy__3214EC07A585D99B | 主键 | Id | — |
| UQ__tb_OdrHy__A0B1150EAD4A3F4A | 唯一 | OrderId,Id | — |
| UX_tb_OdrHy_Container_OrderId_ContainerNo | 唯一 | OrderId,ContainerNo | ([IsDeleted]=(0)) |

### 海运商品 · tb_OdrHy_GoodsInfo（30 列）

| 字段 | 类型 | 可空 | 键与属性 | 默认值 |
|---|---|---|---|---|
| Id | bigint | 否 | 自增、主键 | — |
| OrderId | bigint | 否 | — | — |
| InvoiceId | bigint | 是 | — | — |
| ContainerId | bigint | 是 | — | — |
| LineNo | int | 是 | — | — |
| GoodsName | nvarchar(500) | 否 | — | — |
| GoodsSpec | nvarchar(500) | 是 | — | — |
| HsCode | nvarchar(64) | 是 | — | — |
| OriginCountryId | int | 是 | — | — |
| CountryName | nvarchar(200) | 是 | — | — |
| SaberNo | nvarchar(64) | 是 | — | — |
| Unit | nvarchar(64) | 是 | — | — |
| Quantity | decimal(19,4) | 是 | — | — |
| Price | decimal(19,6) | 是 | — | — |
| Amount | decimal(19,4) | 是 | — | — |
| Currency | char(3) | 是 | — | — |
| NWeight | decimal(19,4) | 是 | — | — |
| GWeight | decimal(19,4) | 是 | — | — |
| Measurement | decimal(19,4) | 是 | — | — |
| Remark | nvarchar(500) | 是 | — | — |
| IsDeleted | bit | 否 | — | `((0))` |
| CreatorId | int | 否 | — | — |
| CreatorNic | varchar(50) | 否 | — | — |
| CreateTime | datetime | 否 | — | `(getdate())` |
| UpdaterId | int | 是 | — | — |
| UpdaterNic | varchar(50) | 是 | — | — |
| UpdateTime | datetime | 是 | — | — |
| DeleterId | int | 是 | — | — |
| DeleterNic | varchar(50) | 是 | — | — |
| DeleteTime | datetime | 是 | — | — |

| 索引 | 类型 | 键列 | 过滤条件 |
|---|---|---|---|
| IX_tb_OdrHy_GoodsInfo_OrderId_LineNo | 普通 | OrderId,LineNo | — |
| PK__tb_OdrHy__3214EC07DC7B1996 | 主键 | Id | — |

### 业务附件 · tb_Order_ServiceAttn（33 列）

| 字段 | 类型 | 可空 | 键与属性 | 默认值 |
|---|---|---|---|---|
| Id | bigint | 否 | 自增、主键 | — |
| OrderId | bigint | 否 | — | — |
| ServItemAttnId | int | 否 | 来源规则 ID | — |
| ServAttnId | int | 否 | 业务附件定义 ID | — |
| ServStatusId | int | 是 | 建单时指定的上传状态 ID，空值沿用资料审核流程 | — |
| IsApplicable | bit | 否 | 是否适用当前业务范围 | 1 |
| AttnType | varchar(50) | 否 | 附件类型（建单时的模板类型） | — |
| IsNeedful | bit | 否 | 是否必须 | — |
| NeAudit | bit | 否 | — | — |
| NeExtract | bit | 否 | — | — |
| IsExtract | bit | 否 | — | — |
| IsAudit | bit | 否 | — | — |
| IsQuoted | bit | 否 | — | — |
| FormFileId | bigint | 否 | — | — |
| FileNameO | varchar(255) | 是 | — | — |
| FileNameN | varchar(255) | 是 | — | — |
| IsUpload | bit | 否 | — | — |
| UploadTime | datetime | 是 | — | — |
| AuditResult | int | 是 | — | — |
| AuditTime | datetime | 是 | — | — |
| AuditerId | int | 是 | — | — |
| AuditMemo | varchar(255) | 是 | — | — |
| Remark | varchar(255) | 是 | — | — |
| IsDeleted | bit | 是 | — | — |
| CreatorId | int | 是 | — | — |
| CreatorNic | varchar(50) | 是 | — | — |
| CreateTime | datetime | 是 | — | — |
| UpdaterId | int | 是 | — | — |
| UpdaterNic | varchar(50) | 是 | — | — |
| UpdateTime | datetime | 是 | — | — |
| DeleterId | int | 是 | — | — |
| DeleterNic | varchar(50) | 是 | — | — |
| DeleteTime | datetime | 是 | — | — |

| 索引 | 类型 | 键列 | 过滤条件 |
|---|---|---|---|
| PK_TB_ORDER_SERVICEATTN | 主键 | Id | — |
| IX_OrderServiceAttn_Stage | 非聚集 | OrderId、IsDeleted、IsApplicable、ServStatusId | — |

货柜凭证通过订单上传轨迹的 ContainerId 与 AfterJson.Id 关联到附件。

### 应收与应付费用 · tb_Order_ServiceCost（28 列）

| 字段 | 类型 | 可空 | 键与属性 | 默认值 |
|---|---|---|---|---|
| Id | bigint | 否 | 自增、主键 | — |
| OrderId | bigint | 否 | — | — |
| ContainerId | bigint | 是 | — | — |
| ServItemCostId | int | 是 | — | — |
| Direction | int | 否 | — | — |
| FeeItemId | int | 否 | — | — |
| CustomerId | int | 是 | — | — |
| SupplierId | int | 是 | — | — |
| XsBjItemId | int | 是 | — | — |
| CgBjItemId | int | 是 | — | — |
| Quantity | decimal(19,4) | 是 | — | — |
| Unit | nvarchar(64) | 是 | — | — |
| UnitPrice | decimal(19,6) | 是 | — | — |
| Currency | char(3) | 是 | — | — |
| TaxRate | decimal(19,4) | 是 | — | — |
| Amount | decimal(19,4) | 是 | — | — |
| Statusi | int | 否 | — | `((0))` |
| Remark | nvarchar(500) | 是 | — | — |
| IsDeleted | bit | 否 | — | `((0))` |
| CreatorId | int | 否 | — | — |
| CreatorNic | varchar(50) | 否 | — | — |
| CreateTime | datetime | 否 | — | `(getdate())` |
| UpdaterId | int | 是 | — | — |
| UpdaterNic | varchar(50) | 是 | — | — |
| UpdateTime | datetime | 是 | — | — |
| DeleterId | int | 是 | — | — |
| DeleterNic | varchar(50) | 是 | — | — |
| DeleteTime | datetime | 是 | — | — |

| 索引 | 类型 | 键列 | 过滤条件 |
|---|---|---|---|
| IX_tb_Order_ServiceCost_OrderId_Direction_Currency | 普通 | OrderId,Direction,Currency | — |
| PK_tb_Order_ServiceCost | 主键 | Id | — |

### 操作轨迹 · tb_Order_TrackingInfo（24 列）

| 字段 | 类型 | 可空 | 键与属性 | 默认值 |
|---|---|---|---|---|
| Id | bigint | 否 | 自增、主键 | — |
| OrderId | bigint | 否 | — | — |
| ContainerId | bigint | 是 | — | — |
| EventCode | nvarchar(64) | 否 | — | — |
| LegType | int | 是 | — | — |
| FromStatus | int | 是 | — | — |
| ToStatus | int | 是 | — | — |
| OccurredAt | datetime2(3) | 否 | — | — |
| OperatorId | int | 是 | — | — |
| Source | nvarchar(64) | 是 | — | — |
| RequestId | nvarchar(64) | 是 | — | — |
| BeforeJson | nvarchar(max) | 是 | — | — |
| AfterJson | nvarchar(max) | 是 | — | — |
| Remark | nvarchar(500) | 是 | — | — |
| IsDeleted | bit | 否 | — | `((0))` |
| CreatorId | int | 否 | — | — |
| CreatorNic | varchar(50) | 否 | — | — |
| CreateTime | datetime | 否 | — | `(getdate())` |
| UpdaterId | int | 是 | — | — |
| UpdaterNic | varchar(50) | 是 | — | — |
| UpdateTime | datetime | 是 | — | — |
| DeleterId | int | 是 | — | — |
| DeleterNic | varchar(50) | 是 | — | — |
| DeleteTime | datetime | 是 | — | — |

| 索引 | 类型 | 键列 | 过滤条件 |
|---|---|---|---|
| IX_tb_Order_TrackingInfo_OrderId_ContainerId_OccurredAt | 普通 | OrderId,ContainerId,OccurredAt | — |
| PK__tb_Order__3214EC0705BDC43A | 主键 | Id | — |
| UX_tb_Order_TrackingInfo_OrderId_ContainerId_Source_RequestId_EventCode | 唯一 | OrderId,ContainerId,Source,RequestId,EventCode | ([RequestId] IS NOT NULL) |

### 海运订单列表视图 · vw_Order_BaseInfoHy（58 列）

| 字段 | 类型 | 可空 | 键与属性 | 默认值 |
|---|---|---|---|---|
| Id | bigint | 否 | — | — |
| OrderNo | varchar(50) | 否 | — | — |
| OrderDate | datetime | 否 | — | — |
| CustomerId | int | 否 | — | — |
| CustomerName | varchar(250) | 是 | — | — |
| ServKindId | int | 否 | — | — |
| ServKindNameLtId | int | 否 | — | — |
| ServTypeId | int | 否 | — | — |
| ServTypeNameLtId | int | 是 | — | — |
| ServNameId | int | 否 | — | — |
| ServNameLtId | int | 是 | — | — |
| CustAgentId | int | 否 | — | — |
| BrokerAuthCode | varchar(50) | 是 | — | — |
| ClearanceTime | datetime | 是 | — | — |
| DeclareDocNo | varchar(50) | 是 | — | — |
| TransAgentId | int | 是 | — | — |
| TransAgentDept | varchar(50) | 是 | — | — |
| NeedDelivery | bit | 是 | — | — |
| XsBjInfoId | int | 是 | — | — |
| SaleManId | int | 是 | — | — |
| OperatorId | int | 是 | — | — |
| Status1Id | int | 是 | — | — |
| Status1i | tinyint | 否 | — | — |
| Status2Id | int | 是 | — | — |
| Status2i | tinyint | 是 | — | — |
| ClosedAt | datetime2(3) | 是 | — | — |
| Remark | varchar(255) | 是 | — | — |
| WaybillNo | nvarchar(64) | 是 | — | — |
| BookingNo | nvarchar(64) | 是 | — | — |
| OrderBookingNo | varchar(50) | 是 | — | — |
| CarrierId | int | 是 | — | — |
| Vessel | nvarchar(200) | 是 | — | — |
| VoyageNo | nvarchar(64) | 是 | — | — |
| OriginPortName | varchar(100) | 是 | — | — |
| DestPortName | varchar(100) | 是 | — | — |
| CustomsPortId | int | 是 | — | — |
| CustomsId | int | 是 | — | 海关，关联 vw_Base_SuppCustoms.Id |
| ConsigneeId | int | 是 | — | — |
| ConsigneeName | nvarchar(200) | 是 | — | — |
| ETD | datetime2(3) | 是 | — | — |
| ETA | datetime2(3) | 是 | — | — |
| ArrivedAt | datetime2(3) | 是 | — | — |
| DischargedAt | datetime2(3) | 是 | — | — |
| DeclarationNo | nvarchar(64) | 是 | — | — |
| SplitAt | datetime2(3) | 是 | — | — |
| ContainerCount | int | 是 | — | — |
| ReleasedCount | int | 是 | — | — |
| SignedCount | int | 是 | — | — |
| PendingReturnCount | int | 是 | — | — |
| ReturnedCount | int | 是 | — | — |
| ReturnedPortCount | int | 是 | — | — |
| ClosedCount | int | 是 | — | — |
| InvoiceId | bigint | 是 | — | — |
| InvoiceNo | nvarchar(64) | 是 | — | — |
| InvoiceDate | date | 是 | — | — |
| InvoiceCurrency | char(3) | 是 | — | — |
| InvoiceAmount | decimal(19,4) | 是 | — | — |
| GoodsLineCount | int | 是 | — | — |

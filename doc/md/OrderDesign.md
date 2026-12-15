# LinkWin 订单表设计建议

## 业务边界

海运、空运、陆运共用 tb_Order_BaseInfo。一个订单代表一次客户委托，有一个客户、一个主运输方式、一组约定服务。订单号用于接单、查单、对账和利润归集。提单号用于申报，柜号用于现场作业，三者分别编号。

| 维度 | 示例 | 落表位置 |
|---|---|---|
| 主运输方式 | 海运、空运、陆运 | BaseInfo.TransportMode |
| 海运装载方式 | 集装箱、散装船 | SeaInfo.LoadMode |
| 买了什么服务 | 头程、清关、派送，可组合 | Service，一项一行 |
| 谁来做 | 自营、委外、客户安排 | 服务默认值，实际安排在提单或柜上确认 |
| 当前做到哪里 | 提单正在清关，某柜扣货，另一柜已签收 | 分别记录在提单、货柜及作业明细 |

海运订单的末端卡车派送仍属这张海运订单。客户另行委托、独立报价结算的陆运才另开订单。若未来一张委托包含多个独立干线，可在订单下加运输段，再把方式扩展挂到运输段。

三套独立主表会让订单号、费用、附件、跨业务查询和结算都要处理三套来源。只有三种业务的委托主体、生命周期和财务边界都独立时，才值得拆主表。海运专属字段放在扩展表，避免空陆运订单出现大量无意义的柜、船、还柜字段。

## 与 AdvShip 的对应关系

核对位置为 D:/OSOO/Code/AdvShip/Backend/AdvShip.Models/Order 及 AdvShip.Services/Order/DataService/Waybills/WaybillDataService.cs。

| AdvShip 实现 | LinkWin 建议 |
|---|---|
| BaseInfo.cs 有 WaybillNo、BookingNo、ServiceId、DeclarationNo、CustPickup 等 | 订单保留委托属性，提单号只在提单维护，申报号下沉到申报记录，提货安排允许逐柜不同 |
| Waybill.cs 用 OrderId，部分日期更新按 OrderId 定位 | 提单可独立寻址，申报、状态、到港时间均按 WaybillId 更新 |
| Container.cs 用 OrderId，已有查验、提送货、暂存和还柜字段 | 增加明确的 WaybillId，重复预约、查验、运输拆明细，保留按柜查询的能力 |
| Attachment.cs、ServiceCost.cs 均有 OrderId | 保留订单归集，同时记清费用和凭证实际对应的提单或柜 |

## 关系和建表顺序

下文省略 tb_Order_ 前缀。首期建议一单可多票、一票多柜、一个柜次只归一票。界面可以默认一单一票。柜次指某次运输中使用的柜，同一物理柜下次运输新建记录。

```mermaid
erDiagram
    BaseInfo ||--o{ Service : includes
    BaseInfo ||--o| SeaInfo : sea
    BaseInfo ||--o| AirInfo : air
    BaseInfo ||--o| RoadInfo : road
    SeaInfo ||--o{ Waybill : bills
    Waybill ||--o{ Declaration : filings
    Waybill ||--o{ Container : boxes
    Waybill ||--o{ BulkLot : lots
    Container ||--o{ Inspection : checks
    Container ||--o{ Transport : trips
    Container ||--o{ Storage : stays
    Container ||--o| Receipt : receipt
    Container ||--o| EmptyReturn : return
    BaseInfo ||--o{ Attachment : files
    BaseInfo ||--o{ Fee : charges
    BaseInfo ||--o{ Track : events
```

### 1. 委托与服务

| 表 | 主要字段 | 约束和用途 |
|---|---|---|
| BaseInfo | Id, OrderNo, OrderDate, CustomerId, CustomerRefNo, TransportMode, ServKindId, XsBjInfoId, SalesId, OperatorId, Statusi, ClosedAt, Remark | OrderNo 全局唯一，报价可选，Statusi 只表达草稿、执行中、完结、取消 |
| Service | Id, OrderId, ServTypeId, StageCode, SeqNo, ExecuteMode, SupplierId, Statusi | StageCode 表示头程、清关、派送等履约环节。按实际销售服务展开并保存快照，同一订单内 SeqNo 唯一 |
| SeaInfo | OrderId, LoadMode, BookingNo, OriginPortId, DestPortId | OrderId 同时是主键和订单外键。订舱号若按票不同则移到 Waybill |
| AirInfo | OrderId, OriginAirportId, DestAirportId | 预留。后续 AirWaybill 按票记录主分运单号、航班及时间 |
| RoadInfo | OrderId, OriginCityId, DestCityId | 预留。后续 RoadTrip 按车次记录车辆、司机、装卸和签收 |

复用 LinkWin 的 tb_Base_Customer、tb_Base_ServKind、tb_Base_ServType、tb_Base_Supplier 和 tb_FinsXs_BjInfo。运输方式与服务分类的对应关系由配置确定。若一个 ServType 已代表“清关派送”套餐，同一 ServTypeId 可以展开清关和派送两行，报价按实际报价项计一次。主运输方式与扩展表类型必须一致，提交时校验恰有一个对应扩展。

### 2. 海运提单与作业对象

| 表 | 主要字段 | 约束和用途 |
|---|---|---|
| Waybill | Id, OrderId, WaybillNo, CarrierId, Vessel, VoyageNo, ConsigneeId, ShipperName, ConsigneeName, ETD, ETA, ArrivedAt, DischargedAt, Packages, GrossWeight, Volume, ClearanceMode, BrokerId, Statusi, ManifestConfirmedAt, SplitAt | OrderId 指向 SeaInfo。按票审核资料、选择自清关或第三方、确认柜清单。保留收发货信息快照 |
| Declaration | Id, WaybillId, AttemptNo, DeclarationNo, ExternalRefNo, MasarSeenAt, DeadlineAt, SubmittedAt, AcceptedAt, Statusi, FailureReason | 一票多次申报，唯一 (WaybillId, AttemptNo)。保留退回、重报历史。24 小时提醒起算点由业务确认，按 DeadlineAt 调度 |
| Container | Id, WaybillId, ContainerNo, SizeType, SealNo, Packages, GrossWeight, CsReceiverId, DeliveryAddress, PickupMode, NeedInspection, ReleasedAt, InstructedAt, NeedReturn, LastReturnAt, Statusi, ClosedAt, CloseReason | 柜清单可提前录入。NeedInspection、NeedReturn 未确定时为 NULL。收件人引用 tb_Base_CsReceiver 并保存派送地址快照 |
| BulkLot | Id, WaybillId, LotNo, GoodsName, Quantity, Unit, GrossWeight, Statusi | 散装船预留，实际按货批还是卸货批次操作待确认。无需虚拟柜号 |

Waybill.ConsigneeId 引用 tb_Base_Consignee。清关主体与实际派送收件人分开。同票只允许一种装载方式对应的作业对象。若存在拼箱且多票共柜，建库前改为 Container 归 SeaInfo，增加 WaybillContainer(WaybillId, ContainerId, Packages, GrossWeight, ReleaseStatus, ReleasedAt)。海关放行落在票柜关系，整柜提货需校验相关票均可提。跨订单共柜则需独立航次柜实体和订单分摊关系。

### 3. 柜级明细

| 表 | 主要字段 | 用途 |
|---|---|---|
| Inspection | Id, ContainerId, CheckedAt, ResultCode, HoldReason, ResolvedAt, Resolution | 一次查验一行，保留扣货、保函、解除、退港结果 |
| Transport | Id, ContainerId, LegType, AttemptNo, SupplierId, BookingNo, AppointmentAt, PlateNo, DriverName, DriverPhone, FromAddress, ToAddress, DepartedAt, ArrivedAt, Statusi | 提柜、转堆场、派送、还柜分段，改约保留已取消记录。唯一 (ContainerId, LegType, AttemptNo) |
| Storage | Id, ContainerId, YardId, EnteredAt, LeftAt | 一次暂存一行，出场后继续派送 |
| Receipt | ContainerId, SignedAt, SignedBy, Source, ExternalRefNo | 柜主键，保存最终签收。第三方回传和自营签收用 Source 区分 |
| EmptyReturn | ContainerId, YardId, ReturnedAt, ReceiptNo | 柜主键，记录实际还柜。还柜期限单独保存在柜上 |

首期假定每柜一个最终签收点。若允许一柜多点卸货，增加 DeliveryStop，签收按站点记录。只有一次暂存、签收或还柜且字段很少时，可将相应字段放回 Container。

### 4. 共用资料、费用与轨迹

| 表 | 主要字段 | 用途 |
|---|---|---|
| Attachment | Id, OrderId, WaybillId?, ContainerId?, ServiceId?, ServAttnId?, DocType, OssFileId?, IsRequired, NeAudit, AuditResult, AuditorId, AuditTime, AuditMemo, VersionNo | 按 tb_Base_ServAttn 生成资料要求，待传文件可为空。提单、箱单、发票、授权、报关单按票，提柜卡、放行单、签收及还柜凭证按柜 |
| Fee | Id, OrderId, WaybillId?, ContainerId?, ServiceId, Direction, FeeItemId, CustomerId?, SupplierId?, XsBjItemId?, CgBjItemId?, Quantity, UnitPrice, Currency, TaxRate, Amount, Statusi | 每笔应收或应付一行，方向决定结算对象。引用现有 FeeItem 实体对应的 tb_Finis_FeeItem。报价仅作来源，保存成交价与币种快照 |
| Track | Id, OrderId, WaybillId?, ContainerId?, ServiceId?, EventCode, FromStatus, ToStatus, OccurredAt, OperatorId, Source, RequestId, Remark | 只追加，包含退回、补录、改约、签收和异常终止。一个操作影响多柜时每柜独立留痕 |

问号表示可空。订单级只填 OrderId，票级同时填 WaybillId，柜级三者均填。用组合外键保证归属一致，Waybill 建唯一键 (OrderId, Id)，Container 建唯一键 (WaybillId, Id)，另加 CHECK 要求填柜必填票。ServiceId 也应校验所属订单。资料、费用分别聚合后再关联列表，防止一票多柜重复计算整票费用。需要柜级利润时增加 FeeAllocation(FeeId, ContainerId, Amount)，分摊合计须等于原金额，原费用只入账一次。

## 流程与结单规则

### 提单切换到货柜

1. 建委托时生成订单、服务、提单草稿和资料清单。集装箱可从箱单预录，但柜状态为“未启动”，不进入柜操作待办。
2. 自办按票执行资料审核 → MASAR 跟踪与提醒 → Fasha 申报 → 正在清关。申报号和申报文件只记一次。正在清关仍由提单负责。
3. 收到查验通知或直接放行结果时，在事务内确认提单、柜清单和目标柜，首次写入 SplitAt，将提单切到“分柜处理中”。仅对通知涉及的柜执行查验或放行，其余柜待结果。整票通知可批量操作，但每柜分别记轨迹。柜清单未确认或为空时禁止自动完结。
4. 查验异常可扣货、记录保函、解除后放行，或确认退港并异常终止该柜。未解除的扣货禁止派车。未查验的柜允许直接放行。
5. 第三方分支按清关派送图理解为资料审核后进入“三方操作中”，回传后直接登记签收，跳过内部申报和派车。按柜核对回传结果，整票签收须明确覆盖柜清单。若实际只外包报关、仍由我方派送，则从放行节点接回自营流程。

### 两条流程的结束点

| 服务范围及分支 | 柜级操作 | 完成条件 |
|---|---|---|
| 仅清关，客户自行提货 | 放行 → 下达运输指令 → 客户提货 | 指令已下达且确认无需我方约车 |
| 仅清关，我方约车 | 放行 → 下达运输指令 → 车辆预约 | 有有效预约，无需等待签收 |
| 清关加派送 | 放行 → 指令 → 预约 → 可选暂存 → 派送 → 签收 | 明确无需还柜时签收完成，需要还柜时等实际还柜与凭证 |
| 第三方直达签收 | 第三方操作 → 回传签收 | 同样判断还柜责任 |
| 退港 | 查验异常 → 退港确认 | 记为异常终止，保留已发生费用，不计正常签收 |

提单列表显示“已放行数、签收数、待还数、退港数、总柜数”，放行与签收按时间事实累计。全部有效柜到达各自终点后提单才可结束，有退港时标记异常结果。全部提单和其他已购服务（例如头程）都结束后，订单才可完结。业务完结与费用结算分开。作废记录不参与汇总，已启动后补柜须重新打开相关汇总状态并记录原因。

### 验收示例

同一海运清关派送订单有两票。BL01 下 A、B、C 三柜。BL02 仍在资料审核。BL01 申报一次，整票报关费 300，B 柜查验费 80，均为同币种应付。

| 柜 | 实际结果 | 待办 |
|---|---|---|
| A | 免查放行，签收，无需还柜 | 已完成 |
| B | 查验扣货 | 跟进异常，禁止下达运输指令 |
| C | 放行后暂存，再派送签收，需要还柜 | 待还柜 |

BL01 应显示放行 2/3、签收 2/3、待还 1、完成 1/3。BL02 的审核不受影响。订单执行中，应付合计 380。即使 B 后续退港、C 已还柜，BL02 未结束时订单仍不能完结。把 A 改作仅清关且我方约车的独立测试时，预约成功即完成，无需填写签收和还柜。

## SQL Server 实施要点

- 普通主键 bigint IDENTITY，扩展表共享父键。业务表沿用 LinkWin 的 IAuditEntity 审计与软删除字段。状态用 int，显示名由字典生成。编号 nvarchar(64)，时间 datetime2(3) 并统一时区，数量和金额 decimal(19,4)，币种 char(3)。可并发操作的表增加 rowversion。
- 有效数据唯一索引建议 Waybill(OrderId, WaybillNo)、Container(WaybillId, ContainerNo)，过滤 IsDeleted = 0 和空编号。柜号标准化后还须在订单内校验跨票重复。查询索引建议 Waybill(Statusi, ETA)、Container(Statusi, LastReturnAt)、Fee(OrderId, Direction, Currency)、Track(OrderId, OccurredAt)。外键列按查询补索引。
- 回调按来源、请求号、事件、目标对象去重。状态变更、作业明细和轨迹同事务提交。并发完成最后两柜时串行校验同一订单的汇总，或直接用视图计算。禁止用提单状态批量覆盖已完成的柜。
- 建议三个入口。vw_Order_List 每订单一行，vw_Order_Clearance 每票一行，vw_Order_ContainerTask 每柜一行。按服务筛选走 EXISTS。分别从提单和柜进入作业，订单详情可下钻全部记录。
- 首期实现海运集装箱及共用表。空运、陆运、散装船和头程的作业明细待流程确认后再建。若派送可单独委托，允许录入外部放行证明后从运输指令开始，无需伪造内部申报。

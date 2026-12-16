# LinkWin 订单表设计建议

## 业务边界

海运、空运、陆运共用 tb_Order_BaseInfo。一个订单代表一次客户委托，有一个客户、一个主运输方式、一组约定服务。订单号用于接单、查单、对账和利润归集。提单号用于申报，柜号用于现场作业，三者分别编号。

| 维度 | 示例 | 落表位置 |
|---|---|---|
| 主运输方式 | 海运、空运、陆运 | BaseInfo.ServKindId |
| 业务子类型 | 集装箱、散装船、整车、零担 | BaseInfo.ServTypeId |
| 销售产品 | 清派、全程等 | BaseInfo.ServNameId，每单一个产品 |
| 实际服务 | 头程、清关、派送 | 按订单 ServNameId 查 tb_Base_Services 的 ServItemId |
| 谁来做 | 自营、委外、客户安排 | 清关方式与代理记在提单，提货方式记在柜，承运商记在运输记录 |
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
    Serv1Kind ||--o{ Serv2Type : types
    Serv1Kind ||--o{ Serv3Name : products
    Serv1Kind ||--o{ Serv4Item : items
    Serv3Name ||--o{ Services : composition
    Serv4Item ||--o{ Services : component
    Serv1Kind ||--o{ BaseInfo : kind
    Serv2Type o|--o{ BaseInfo : subtype
    Serv3Name ||--o{ BaseInfo : product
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
| BaseInfo | Id, OrderNo, OrderDate, CustomerId, CustomerRefNo, ServKindId, ServTypeId?, ServNameId, XsBjInfoId?, SalesId, OperatorId, Statusi, ClosedAt, Remark | OrderNo 全局唯一，报价可选，Statusi 只表达草稿、执行中、完结、取消 |
| SeaInfo | OrderId, BookingNo, OriginPortId, DestPortId | OrderId 同时是主键和订单外键。订舱号若按票不同则移到 Waybill |
| AirInfo | OrderId, OriginAirportId, DestAirportId | 预留。后续 AirWaybill 按票记录主分运单号、航班及时间 |
| RoadInfo | OrderId, OriginCityId, DestCityId | 预留。后续 RoadTrip 按车次记录车辆、司机、装卸和签收 |

#### 基础表与订单的映射

| 订单字段 | 引用或来源 | 下单规则 |
|---|---|---|
| BaseInfo.ServKindId | tb_Base_Serv1Kind.Id | 业务类型。决定海运、空运、陆运扩展表，提交时只允许一条匹配的扩展 |
| BaseInfo.ServTypeId | tb_Base_Serv2Type.Id | 业务子类型。HY、LY 必填，空运暂无子类型可空。选中行的 ServKindId 须与订单一致 |
| BaseInfo.ServNameId | tb_Base_Serv3Name.Id | 产品须属于同一业务类型，已启用且允许销售。子类型与产品平行选择 |
| Attachment.ServItemAttnId | tb_Base_Serv4ItemAttn.Id | 经 ServItemId 取得附件要求，保留来源 |
| Fee.ServItemCostId | tb_Base_Serv4ItemCost.Id | 经 ServItemId 取得费用配置，手工费用、套餐应收可空 |

#### 产品组成和历史订单

1. 每单固定一个产品，无需建立 tb_Order_Service。新单可用 ServicesService.ExpandAsync(servKindId, servNameId, servTypeId) 校验并读取组成。通过 tb_Base_Services 或 vw_Base_Services 查 ServItemId、SortIndex，用于判断应执行的环节。执行顺序不代表整单串行。
2. 建议首次正式下单后锁定订单的产品及该产品组成，包括基础服务、顺序与组成行启停。组合变化时新建产品。旧产品可停止销售，历史查询仍须读到原组成，不调用仅接受在售产品的下单校验。此约束需在实施时覆盖配置修改、删除和批量操作。
3. 子类型、产品分别校验与订单的 ServKindId 一致。清关按提单的 ClearanceMode、BrokerId 执行，派送按 Transport.SupplierId 执行。服务进度从实际作业汇总。清派一票三柜，A 柜可派送、B 柜可查验、C 柜可待还柜。头程如需单独追踪，用实际头程作业或完成事件判断。
4. 附件要求按产品组成读取 tb_Base_Serv4ItemAttn，费用提示可取 tb_Base_Serv4ItemCost。建议为模板指定适用对象，建单、建票、建柜时按对应粒度生成要求并保留已生成记录。查验等条件性费用在实际发生时录入。模板不决定采购价格。

#### 销售和采购均按产品报价

- 销售 tb_FinsXs_BjItem 和采购 tb_FinsCg_BjItem 都有 ServNameId、ServTypeId。按各自报价的客户或供应商、业务类型、子类型、产品、费用项、有效期及计价条件选取报价行。应收的销售产品取订单 ServNameId，应付的采购产品取所选采购报价行的 ServNameId。若允许清派分开采购，清关和派送也须分别是可采购产品。
- 订单头 XsBjInfoId 可选。Fee 每行按方向引用 XsBjItemId 或 CgBjItemId，手工录费可均为空。确认时保存成交单价、数量、税率、金额和币种。按费用实际对象和计价单位计费，禁止按产品组成行数复制报价。清派整单销售一次、整单采购一次时只有一笔应收和一笔应付。

#### 核心列类型建议

| 列 | SQL Server 类型和约束 |
|---|---|
| Id、各类外键 | bigint，普通 Id 自增，扩展表用 OrderId 作主键 |
| OrderNo、CustomerRefNo | nvarchar(64)，OrderNo 必填且唯一，客户参考号可空 |
| OrderDate、ClosedAt | datetime2(3)，委托时间必填，其余随业务写入 |
| Statusi | int。订单建议 0 草稿、10 执行中、90 完结、99 取消 |
| Remark、RowVer | nvarchar(1000) 可空、rowversion。审计字段沿用 IAuditEntity |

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
| Attachment | Id, OrderId, WaybillId?, ContainerId?, ServItemAttnId?, DocType, OssFileId?, IsRequired, NeAudit, AuditResult, AuditorId, AuditTime, AuditMemo, VersionNo | 按 tb_Base_Serv4ItemAttn 生成资料要求，待传文件可为空。提单、箱单、发票、授权、报关单按票，提柜卡、放行单、签收及还柜凭证按柜 |
| Fee | Id, OrderId, WaybillId?, ContainerId?, ServItemCostId?, Direction, FeeItemId, CustomerId?, SupplierId?, XsBjItemId?, CgBjItemId?, Quantity, UnitPrice, Currency, TaxRate, Amount, Statusi | 每笔应收或应付一行，方向决定结算对象。引用现有 FeeItem 实体对应的 tb_Finis_FeeItem。报价仅作来源，保存成交价与币种快照 |
| Track | Id, OrderId, WaybillId?, ContainerId?, EventCode, FromStatus, ToStatus, OccurredAt, OperatorId, Source, RequestId, Remark | 只追加，包含退回、补录、改约、签收和异常终止。一个操作影响多柜时每柜独立留痕 |

问号表示可空。订单级只填 OrderId，票级同时填 WaybillId，柜级三者均填。用组合外键保证归属一致，Waybill 建唯一键 (OrderId, Id)，Container 建唯一键 (WaybillId, Id)，另加 CHECK 要求填柜必填票。资料、费用分别聚合后再关联列表，防止一票多柜重复计算整票费用。需要柜级利润时增加 FeeAllocation(FeeId, ContainerId, Amount)，分摊合计须等于原金额，原费用只入账一次。

## 流程与结单规则

### 提单切换到货柜

1. 建委托时生成订单、提单草稿和资料清单。集装箱可从箱单预录，但柜状态为“未启动”，不进入柜操作待办。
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
- 建议三个入口。vw_Order_List 每订单一行，vw_Order_Clearance 每票一行，vw_Order_ContainerTask 每柜一行。按基础服务筛选用 EXISTS 关联 tb_Base_Services.ServNameId。分别从提单和柜进入作业，订单详情可下钻全部记录。
- 首期实现海运集装箱及共用表。空运、陆运、散装船和头程的作业明细待流程确认后再建。若派送可单独委托，允许录入外部放行证明后从运输指令开始，无需伪造内部申报。

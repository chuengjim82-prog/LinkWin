# LinkWin 订单设计 · 海运第一期

本文保留海运第一期设计。现行字段、逻辑关系和状态流转见[订单表结构](OrderStructure.md)与[海运状态配置](SeaOrderConfiguredFlow.md)。早期建表脚本包含旧版物理外键，新建表和加字段按[建表与字段变更](../../rule/Database.md#建表与字段变更)执行。

## 数据关系

~~~mermaid
erDiagram
    tb_Order_BaseInfo ||--o| tb_Order_Waybill : waybill
    tb_Order_BaseInfo ||--o| tb_Order_Invoice : invoice
    tb_Order_BaseInfo ||--o{ tb_OdrHy_Container : containers
    tb_Order_BaseInfo ||--o{ tb_OdrHy_GoodsInfo : goods
    tb_Order_Invoice o|--o{ tb_OdrHy_GoodsInfo : lines
    tb_OdrHy_Container o|--o{ tb_OdrHy_GoodsInfo : loads
    tb_Order_BaseInfo ||--o{ tb_Order_ServiceAttn : documents
    tb_Order_BaseInfo ||--o{ tb_Order_ServiceCost : charges
    tb_Order_BaseInfo ||--o{ tb_Order_TrackingInfo : events
~~~

所有子表以 OrderId 引用 tb_Order_BaseInfo.Id。海运一单一票，待确认订单可暂缺提单。订单发票一对一，待确认订单允许暂缺。柜、商品按实际数量录入。费用和轨迹可附加 ContainerId 定位某柜，柜级凭证按上传轨迹关联。

SQL Server 普通订单主键 Id 为 bigint IDENTITY。关联字段类型跟随目标键，编号 nvarchar(64)，名称 nvarchar(200)，地址及备注 nvarchar(500)，日期 date，时间 datetime2(3)，金额和数量 decimal(19,4)，单价 decimal(19,6)，币种 char(3)，状态 int，标志 bit。沿用 IAuditEntity 和软删除规范，主表与货柜增加 RowVer rowversion。跟踪记录只追加。未发生的时间、尚未决定的标志留 NULL。下文问号标明可选关联。

## 1. tb_Order_BaseInfo · 订单主表

| 分组 | 字段 | 约束 |
|---|---|---|
| 委托 | Id, OrderNo, OrderDate, CustomerId | OrderNo 按 OrderNoHY 规则生成，当前主表无订单号唯一索引，CustomerId 引用 tb_Base_Customer |
| 产品 | ServKindId, ServTypeId, ServNameId | 分别关联 tb_Base_Serv1Kind、tb_Base_Serv2Type、tb_Base_Serv3Name。子类型与产品平行，均须归属所选业务类型。海运业务子类必填，新增和编辑均需选择有效子类 |
| 清关 | CustAgentId, DeclarationNo?, ClearanceTime?, DeclareDocNo? | 清关代理必填，从 vw_Base_SuppCustAgent 选择 |
| 运输 | BookingNo?, TransAgentId?, TransAgentDept?, NeedDelivery? | BookingNo 为预约订单号，与提单订舱号分开。保存订单基础信息时按产品是否包含 HYPS 确定 NeedDelivery |
| 报价与人员 | XsBjInfoId?, SaleManId?, OperatorId? | 采购按费用行选择供应商和报价 |
| 状态 | Status1Id?, Status1i, Status2Id?, Status2i?, ClosedAt?, Remark? | 一级为订单管理状态，二级为业务阶段，各存定义 ID 和业务值 |

页面分组见 [订单状态交接](SeaOrderStatusHandoff.md)。当前状态流转见[配置说明](SeaOrderConfiguredFlow.md)。历史流程 Status1i 取 10 待确认、20 待审核、30 执行中、40 已退回、90 已完成、99 已取消。海运 Status2i 取 0 待确认、10 资料待审、20 待申报、30 清关中、40 第三方操作、50 分柜处理中、90 完成。进入分柜后单柜状态变化不覆盖整单阶段。

### 产品组成和历史订单

1. 每单固定一个产品，无需建立 tb_Order_Service。新单可用 ServicesService.ExpandAsync(servKindId, servNameId, servTypeId) 校验并读取组成。通过 tb_Base_Services 或 vw_Base_Services 查 ServItemId、SortIndex，用于判断应执行的环节。执行顺序不代表整单串行。
2. 建议首次正式下单后锁定订单的产品及该产品组成，包括基础服务、顺序与组成行启停。组合变化时新建产品。旧产品可停止销售，历史查询仍须读到原组成，不调用仅接受在售产品的下单校验。此约束需在实施时覆盖配置修改、删除和批量操作。
3. 子类型、产品分别校验与订单的 ServKindId 一致。清关按提单的 ClearanceMode、BrokerId 执行，派送按 货柜上的 DeliverySupplierId 执行。服务进度从实际作业汇总。清派一票三柜，A 柜可派送、B 柜可查验、C 柜可待还柜。头程如需单独追踪，用实际头程作业或完成事件判断。
4. 附件要求按产品组成读取 tb_Base_Serv4ItemAttn，费用提示可取 tb_Base_Serv4ItemCost。建议为模板指定适用对象，建单、建票、建柜时按对应粒度生成要求并保留已生成记录。查验等条件性费用在实际发生时录入。模板不决定采购价格。

### 销售和采购均按产品报价

- 销售和采购报价从主表 tb_FinsXs_BjInfo、tb_FinsCg_BjInfo 读取 ServTypeId，从明细表 tb_FinsXs_BjItem、tb_FinsCg_BjItem 读取 ServNameId。按各自报价的客户或供应商、业务类型、子类型、产品、费用项、有效期及计价条件选取报价行。应收的销售产品取订单 ServNameId，应付的采购产品取所选采购报价行的 ServNameId。若允许清派分开采购，清关和派送也须分别是可采购产品。
- 订单头 XsBjInfoId 可选。ServiceCost 每行按方向引用 XsBjItemId 或 CgBjItemId，手工录费可均为空。确认时保存成交单价、数量、税率、金额和币种。按费用实际对象和计价单位计费，禁止按产品组成行数复制报价。清派整单销售一次、整单采购一次时只有一笔应收和一笔应付。


## 2. tb_Order_Waybill · 提单及当前申报

Id 为 bigint 自增主键，OrderId 关联订单，过滤唯一索引限制每个订单最多一份未删除提单。申报按最后一次有效结果展示，重复申报写轨迹。提单不另设业务状态。

| 分组 | 字段 |
|---|---|
| 运输 | Id, OrderId, WaybillNo, BookingNo, CarrierId, Vessel, VoyageNo, OriginPortName, DestPortName, CustomsPortId, CustomsId, BrokerAuthCode |
| 时间 | ETD, ETA, ArrivedAt, DischargedAt, ManifestConfirmedAt, SplitAt |
| 收发货 | ShipperName, ShipperAddress, ConsigneeId, ConsigneeName |
| 提单申报总量 | Packages, GrossWeight, Volume |
| 清关 | ClearanceMode, BrokerId, MasarSeenAt, DeadlineAt, DeclarationNo, ExternalRefNo, SubmittedAt, AcceptedAt, FailureReason, Remark |

CarrierId 为可空 int，船公司从 vw_Base_SuppShipping 选择，保存时校验所选 Id 仍在视图中，清空时存 NULL。ConsigneeId 引用 tb_Base_Consignee。到港提醒按 DeadlineAt 调度，起算事件待业务确认。申报总量按原始提单保存，可与柜合计及商品合计核对。

## 3. tb_Order_Invoice · 订单商业发票

参考 AdvShip 的 Invoice，按清关用商业发票设计。每单一张，OrderId 全表唯一。待确认订单可暂缺，补录或作废后恢复时更新原行，禁止重复插入。字段包括 Id、OrderId、InvoiceNo、InvoiceDate、Exporter、BussType、TransType、DealDetails、Currency、TtlAmount、IsPaymentVoucher、Remark。原件通过 ServiceAttn.InvoiceId 关联。发票金额保留原值，按发票核对商品金额，商品币种须与发票一致。物流服务应收、应付单独记入 ServiceCost。

## 4. tb_OdrHy_GoodsInfo · 海运商品

| 分组 | 字段 |
|---|---|
| 归属 | Id, OrderId, InvoiceId?, ContainerId?, LineNo |
| 申报 | GoodsName, GoodsSpec, HsCode, OriginCountryId?, CountryName, SaberNo |
| 数量金额 | Unit, Quantity, Price, Amount, Currency |
| 重量体积 | NWeight, GWeight, Measurement, Remark |

每行表示一项商品在一个柜中的实际份额。未装柜或散装船可空柜号。一个发票行跨两柜时保留同一 LineNo，拆成两行分摊数量、金额和重量，移除原未分配行或仅保留剩余量。例：100 件、金额 500 分为 60 件 300 和 40 件 200。发票关联后币种应一致。商品属于订单，可直接录入，待收到发票再关联。

## 5. tb_OdrHy_Container · 货柜与全部柜级作业

一柜次一行。一个物理柜下次运输创建新行。以下分组均为本表字段。

| 分组 | 字段 |
|---|---|
| 柜资料 | Id, OrderId, ContainerNo, SizeType, SealNo, Packages, GrossWeight, Volume |
| 业务状态 | Status2Id?, Status2i, ClosedAt, CloseReason, Remark |
| 最近查验 | NeedInspection, InspectionNo, InspectionTime, InspectionResult, InspectionRemark |
| 异常与放行 | HoldTime, HoldReason, GuaranteeNo, ResolvedTime, Resolution, ReturnedPortTime, ReleasedAt |
| 运输指令 | InstructedAt, PickupMode, CsReceiverId, DeliveryAddress, ReceiverName, ReceiverPhone |
| 提柜 | PickupSupplierId, PickupBookingNo, PickupAppointmentAt, PickupPlate, PickupDriver, PickupPhone, PickedUpAt |
| 暂存 | YardId, StorageInTime, StorageOutTime, StorageRemark |
| 派送 | DeliverySupplierId, DeliveryBookingNo, DeliveryAppointmentAt, DeliveryPlate, DeliveryDriver, DeliveryPhone, DeliveryStartTime, DeliveryArrivedAt |
| 签收 | SignedTime, SignedBy, SignedRemark, SignedUserId, SignedUserNic |
| 还柜运输 | ReturnSupplierId, ReturnBookingNo, ReturnAppointmentAt, ReturnPlate, ReturnDriver, ReturnPhone |
| 还柜结果 | NeedReturn, LastReturnDay, ReturnYardId, ReturnedTime, ReturnedRemark |

- CsReceiverId 引用 tb_Base_CsReceiver，派送地址和收件人保留下单快照。各段供应商关联 tb_Base_Supplier。三段可分别用车，直送时可复用提柜车辆信息。更改派送车辆不覆盖提柜车辆。
- 查验保留最近结果，提柜、派送、还柜分别保留最后确认的安排。每次复查、改约、换车、取消或补录前后值均保存到 TrackingInfo。该设计适合查当前状态及追溯历史。若需按每趟车独立调度、对账或统计每次查验时长，需从事件还原，查询成本更高。
- 每柜最多一次暂存、一次最终签收、一次还柜。暂存可跳过，出场时间不得早于入场时间。暂存与还柜堆场分别保存。NeedInspection、NeedReturn 为 NULL 时表示尚未确定。退港 ReturnedPortTime 与还空柜 ReturnedTime 含义不同。
- 柜状态建议 0 未启动、10 待查验或放行、20 查验中、25 异常、30 已放行、40 已下指令、50 已预约、55 暂存中、60 派送中、80 待还柜、95 已退港、100 已完成。终止时写 ClosedAt 和 CloseReason。签收、还柜为操作节点，时间字段记录事实。当前待办以状态值筛选，已终止柜不进入待办。

## 6. tb_Order_ServiceAttn · 订单附件

建单时，按业务类型、子类及产品的有效基础服务筛选 tb_Base_Serv4ItemAttn，关联 tb_Base_Serv5Attn 读取定义。按[业务附件规则](Serv5Attn.md)生成订单快照，保存 ServItemAttnId、ServAttnId、ServStatusId、AttnType、IsNeedful、NeAudit 和 NeExtract。接口按当前语言返回显示名称 AttnName。待上传记录的 FormFileId 为 0，IsUpload、IsAudit、IsExtract、IsQuoted 初始为 0。更换产品或子类时保留已上传及引用的资料，不再适用的文件标记为 IsApplicable=0，移除无用空行并补齐缺少的规则。

首次上传回填 FormFileId、FileNameO、FileNameN、IsUpload、UploadTime。补传保留旧文件并新增记录。审核更新 IsAudit、AuditResult、AuditerId、AuditTime、AuditMemo。柜级凭证从 tb_Order_TrackingInfo 的 file 事件按 OrderId 和 AfterJson.Id 取得 ContainerId，签收和还柜只接受本柜凭证。

## 7. tb_Order_ServiceCost · 订单费用

Id、OrderId、ContainerId?、ServItemCostId?、Direction、FeeItemId、CustomerId?、SupplierId?、XsBjItemId?、CgBjItemId?、Quantity、Unit、UnitPrice、Currency、TaxRate、Amount、Statusi、Remark。沿用原方案统一记录应收与应付，Direction 为 1 应收、2 应付。FeeItemId 对应现有 tb_Finis_FeeItem，ServItemCostId 指向 tb_Base_Serv4ItemCost。整票费用不填柜，柜级费用必须填柜。按方向和币种汇总，避免重复计算套餐价。

## 8. tb_Order_TrackingInfo · 操作轨迹与变更历史

Id、OrderId、ContainerId?、EventCode、LegType、FromStatus、ToStatus、OccurredAt、OperatorId、Source、RequestId、BeforeJson、AfterJson、Remark。事件编码与操作时间必填。LegType 区分提柜、派送和还柜。前后值用 nvarchar(max) 保存本次变化字段，状态未变也记录。例：派送换车时记录原车牌、司机和新车牌、司机，提柜记录不变。历史事件只追加，纠错写新事件，按 OccurredAt、Id 排序。

## 9. vw_Order_BaseInfoHy · 海运订单列表

SQL Server 已部署视图见 ../sql/vw_Order_BaseInfoHy.sql。按 tb_Base_Serv1Kind.Code = HY 筛选，每张有效海运订单一行，含无提单信息和无柜散装船。关联客户、业务分类、产品和提单。发票按 OrderId 左连接，输出 InvoiceId、InvoiceNo、InvoiceDate、InvoiceCurrency、InvoiceAmount。柜和商品先分别按 OrderId 聚合，未产生明细时数量显示 0。费用按币种及方向另查。柜号、商品名或发票号搜索用 EXISTS，避免改变整单计数。

海运页面一级标签按 Status1i 筛选。二级标签在待申报及之前按 Status2i 查订单视图，从清关中开始按 Container.Status2i 查货柜并关联该视图。前者统计单数，后者统计柜数。展示已签收等累计数量时按时间事实计数，待办数量按当前状态计数。

## 流程与结单规则

### 提单切换到货柜

1. 建委托时生成订单、提单信息和资料清单。集装箱可从箱单预录，但柜状态为“未启动”，不进入柜操作待办。
2. 自办按票执行资料审核 → MASAR 跟踪与提醒 → Fasha 申报 → 正在清关。申报号和申报文件只记一次。正在清关仍由提单负责。
3. 收到查验通知或直接放行结果时，在事务内确认提单、柜清单和目标柜，首次写入 SplitAt，将 BaseInfo.Status2i 切到“分柜处理中”。仅对通知涉及的柜执行查验或放行，其余柜待结果。整票通知可批量操作，但每柜分别记轨迹。柜清单未确认或为空时禁止自动完结。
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

海运订单列表显示“已放行数、签收数、待还数、退港数、总柜数”，放行与签收按时间事实累计。有退港时标记异常结果。全部有效柜和其他已购服务（例如头程）都结束后，订单才可完结。业务完结与费用结算分开。作废记录不参与汇总，已启动后补柜须重新打开相关汇总状态并记录原因。

### 验收示例

海运清派订单对应提单 BL01，含 A、B、C 三柜。BL01 申报一次，整票报关费 300，B 柜查验费 80，均为同币种应付。

| 柜 | 实际结果 | 待办 |
|---|---|---|
| A | 免查放行，签收，无需还柜 | 已完成 |
| B | 查验扣货 | 跟进异常，禁止下达运输指令 |
| C | 放行后暂存，再派送签收，需要还柜 | 待还柜 |

BL01 应显示放行 2/3、签收 2/3、待还 1、完成 1/3。A 柜暂存字段为空，C 柜保留入场及出场时间。订单处于分柜处理中，应付合计 380。B 后续确认退港、C 完成还柜且凭证齐全后，订单可带异常结果完结。把 A 改作仅清关且我方约车的独立测试时，预约成功即完成，无需填写签收和还柜。


## 约束和验收补充

- 有效柜唯一 (OrderId, ContainerNo)，柜号先标准化。写入商品、凭证、费用及轨迹时，后端校验所引用货柜或发票属于当前订单，禁止跨单关联。OrderNo 全局唯一。
- 列表索引建议 BaseInfo(ServKindId, Status1i, Status2i, OrderDate)、Container(OrderId, Status2i)、Invoice(OrderId, InvoiceNo)、GoodsInfo(OrderId, InvoiceId)、ServiceCost(OrderId, Direction, Currency)、TrackingInfo(OrderId, ContainerId, OccurredAt)。
- 状态、业务字段及轨迹同事务提交，使用 RowVer 检查并发。回调按 Source、RequestId、EventCode、OrderId、ContainerId 去重。并发完成最后两柜时按订单串行校验完结条件。
- 测试一单三柜、一张发票、四行商品，视图应只返回一行且柜数为 3、商品行数为 4。第二张发票应触发唯一约束。再对同一柜复查两次、改约一次，核对当前结果及事件前后值。验证无柜待确认订单仍显示，删除柜不参与汇总，非海运订单不进入视图。

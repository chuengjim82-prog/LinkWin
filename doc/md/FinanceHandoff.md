# LinkWin 财务系统设计交接：费用申请、应收确认、应付确认

核对日期 2027-01-02。适用于 LinkWin 海运订单及第一版业务费用确认。本文可单独交给另一个设计会话。第 1～6 节描述已实现的行为，第 7～9 节是待设计的问题和建议，尚未建表或落地。

## 1. 先读这四条

1. **费用申请是业务办理记录。** 一笔费用可在应付确认之前就登记付款。客缴也会显示已付款，实际付款人是客户。
2. **应收和应付确认的是结算金额。** AR 面向订单客户，AP 面向实际供应商。两者各自审批。一个方向按订单整体审批，再按往来单位和币种拆出多张结算单。
3. **只有每个订单、每个方向的最新版本处于已确认时，才有当前有效的确认结果。** 保存、提交、审批、退回、撤回、反确认都会新增版本及对应结算单。仅过滤已确认状态会把已反确认的旧版本算进去。
4. **业务登记的已付金额不能直接当作财务实付或银行流水。** 业务端没有资金账户、银行交易号、核销分配等付款证据。后续要让早于 AP 的实际付款能够认领到对应费用，避免再次付款或再次扣减余额。

### 系统边界

| 系统 | 当前职责 | 财务设计需要保留的关联 |
|---|---|---|
| LinkWinBzss 业务库 | 订单、提单、货柜、产品、客户、供应商、报价、缴费、AR/AP 确认 | 订单、费用、确认版本、结算单、往来单位及币种 |
| LinkWinBase 基础库 | 应用、用户、角色、权限、币种、国家、选项、多语言 | 用户 ID、币种 Code、国家 ID、选项 ItemCode |
| LinkWinFmis 财务库 | 开发库此次核对到一张业务表 `tb_Base_AccountFund`，维护资金账户 | 资金账户 ID、币种、开账余额、人员和审核参数 |

项目使用 SQL Server，跨表及跨库均采用逻辑关联，禁止新建物理外键。业务 ID 通常为自增 int。业务日期与报价有效期按日历日期处理，操作时间点按 UTC 记录。金额使用 decimal，禁止跨币种直接加总。

```mermaid
flowchart TD
    O[海运订单及货柜] --> C[订单缴费与费用申请]
    O --> R[应收确认 AR]
    O --> P[应付确认 AP]
    X[有效销售报价] --> R
    G[有效采购报价] --> P
    C -->|代缴及符合规则的实报| R
    C -->|代缴和成本，携带付款登记| P
    R --> RB[客户及币种结算单]
    P --> PB[供应商及币种结算单]
    RB -.已确认版本.-> AR[财务应收]
    PB -.已确认版本.-> AP[财务应付]
    C -.先付款后确认.-> CP[付款申请及实付]
    AR -.核销.-> RC[实收]
    AP -.核销.-> CP
    RC -.-> L[账户收付记录]
    CP -.-> L
    L -.勾对.-> B[银行或钱包外部流水]
```

实线为现有业务链路，虚线为拟议财务衔接。图中没有把客缴接到公司账户。

## 2. 订单、产品与费用来源

| 业务对象 | Bzss 表 | 关键字段与含义 |
|---|---|---|
| 订单 | `tb_Order_BaseInfo` | `Id, OrderNo, OrderDate, CustomerId, ServKindId, ServTypeId, ServNameId, XsBjInfoId, NeedDelivery, Status1i, Status2i, RowVer` |
| 提单 | `tb_Order_Waybill` | `OrderId, WaybillNo`。提单号用于查询，不能代替订单主键 |
| 海运货柜 | `tb_OdrHy_Container` | `Id, OrderId, ContainerNo`，提柜、派送、还柜分别用 `PickupSupplierId, DeliverySupplierId, ReturnSupplierId` |
| 往来单位 | `tb_Base_Customer`、`tb_Base_Supplier` | 客户和供应商分表，即使 ID 相同也不能视为同一单位 |
| 产品组成 | `tb_Base_Serv3Name → tb_Base_Services → tb_Base_Serv4Item` | 产品由多项基础服务组成。当前海运产品有清关、清派 |
| 收支项目 | `tb_Finis_FeeItem`、`tb_Finis_FeeUnit` | 费用项目、默认单位、销售/采购适用性、供应商类别 |
| 业务收支定义 | `tb_Finis_FeeItemX`、`tb_Finis_FeeItemXs` | 基础服务和费用项目的关联及适用业务子类。计费规则引用前者的 Id |
| 订单缴费规则 | `tb_Base_Serv4ItemCost` | `PayType, FeeItemId, ServItemId, ServStatusId, IsRequired`。决定办理什么费用、什么时候检查必缴 |
| 确认计费规则 | `tb_Finis_ChargeRule` | `Side, FeeItemXId, Basis, SupplierId`。按方向和收支定义取最大 Id，决定计费对象、数量和供应商来源 |

**两种规则用途不同。** 订单缴费规则在建单或更换产品时随订单轨迹保存，后续新增柜取当时的规则。确认计费规则在试算时读取当前配置。一个项目可能同时出现在两处，需要按费用来源去重。

当前开发库已核对 14 项业务收支定义，其中 13 项有关联缴费规则。运输费单独配置 AR、AP 双向 `delivery`，均按柜，每柜一条；应收取订单客户，应付取本柜实际派送供应商。派送未签收、缺少有效报价或派送计价单价为零等情况会阻止提交。未登记供应商时，AP 先提示缺少派送供应商。模板零价只占位。本次业务验证没有填造真实价格或正式确认单。

## 3. 费用申请与付款登记

### 3.1 申请单存在哪里

入口位于海运订单详情的费用页。自动生成、人工登记、申请、审核、退回及确认付款共用 `LinkWinBzss.dbo.tb_Order_ServiceCost`。一次费用办理以该表 `Id` 标识，尚无独立的财务付款申请主单和付款明细。

| 字段 | 类型 | 用途 |
|---|---|---|
| Id、OrderId | int | 费用记录主键、所属订单 ID |
| ObjType、ObjectId | tinyint、int | 1 为提单级，ObjectId 存订单 Id，**不存提单表 Id**。2 为柜级，存本单货柜 Id |
| ServItemCostId、ServStatusId | int | 来源缴费规则、适用业务阶段。手工费用分别写 0，历史规则 ID 也可能为空 |
| FeeItemId、SuppType、SupplierId | int、varchar(50)、int | 费用项目、供应商类别、实际供应商。办理时按类别核验 |
| PayFeeType、CostStatusi、IsRequired | tinyint、tinyint、bit | 缴费类型、办理状态、是否必缴 |
| Currency、Amount | varchar(50)、decimal(18,2) | 办理时为三字母币种、正数金额，最多两位小数。自动生成的空白费用初始供应商为 0、币种为空、金额为 0 |
| Remark、IsDeleted | varchar(255)、bit | 备注及软删除标记。正常业务过滤 IsDeleted=0 |
| CreatorId、CreateTime、UpdaterId、UpdateTime 等 | 审计字段 | 首次生成及最近修改信息。申请、审核、付款人员和时间应查相应轨迹 |

### 3.2 动作和状态

接口为 `POST /bzss/api/order/sea-order/command`。命令有 `RequestId, Action, OrderId, RowVer, ContainerId, ContainerVersion, ItemId, Values`。已有费用以 ItemId 指定费用记录，柜级操作核对订单归属和货柜版本。

| Action | 允许的原状态 → 新状态 | 约束 |
|---|---|---|
| fee | 新建 → 0 待申请 | 手工登记项目、缴费类型、供应商、币种、金额和备注 |
| feeApply | 0 待申请或 4 已退回 → 1 待审核 | 代缴或成本，填报实际金额和供应商 |
| feeApprove | 1 待审核 → 2 付款中 | 海运审核权限，复核供应商、币种、金额 |
| feeReturn | 1 待审核 → 4 已退回 | 海运审核权限，原因必填，最多 500 字 |
| feePaid | 2 付款中 → 3 已付款 | 海运审核权限，登记整笔已付款，不触发银行划款 |
| feeCustomer | 0 或 4 → 3 已付款 | 客缴，操作员登记客户已付，无公司资金动作 |

现有单笔费用没有部分付款、拆账户付款或付款撤销的独立记录。业务阶段检查必缴时，以状态 3 为缴清。若财务以后接管付款，应事先定义什么事件可以回写状态 3，以免订单误放行或卡住。

轨迹表 `tb_Order_TrackingInfo` 记录 `OrderId, ContainerId, EventCode, Source, RequestId, OperatorId, OccurredAt, FromStatus, ToStatus, BeforeJson, AfterJson, Remark`。上述费用动作写入 `Source='BZSS'`，事件名对应 Action，`AfterJson.Id` 指向费用记录，退回原因在轨迹 Remark。前后 JSON 为变更字段，不能假定每条都含金额。关联时同时检查订单、事件类型、来源及费用 ID。业务操作时间与银行入账时间应分开保存。

### 3.3 三种缴费类型与财务影响

| PayFeeType | 应收确认 AR | 应付确认 AP | 公司资金含义 |
|---|---|---|---|
| 1 代缴 | 已付后按实际金额生成客户应收，保留来源费用 ID | 已付后按实际供应商及金额计入应付，带上业务已付金额 | 公司已登记代付，后续向客户收回。客户是否已还款要另查实收及核销 |
| 2 客缴 | 同对象同项目不再自动收费 | 不生成公司应付 | 客户直接付第三方。即使状态为 3，也不能生成公司的实收或实付 |
| 3 成本 | 按销售计费规则与报价决定是否收费。实报项需对应一条已付记录 | 已付成本进入应付，若已和报价行匹配则不重复追加 | 成本可能已先付款。与客户售价可不同 |

正常匹配按订单、费用项目和业务对象核对，采购还要核对供应商。已匹配的成本用 `costId` 追踪。多笔已付成本可能逐笔列示。相同费用名称、相同金额或同一柜号都不足以单独判断重复。

## 4. 应收确认与应付确认

| 项目 | 应收 AR | 应付 AP |
|---|---|---|
| 页面 | `/finsxs/receivable` | `/finscg/payable` |
| 网关 API 前缀 | `/bzss/api/finsxs/receivable` | `/bzss/api/finscg/payable` |
| 报价表 | `tb_FinsXs_BjInfo / BjItem` | `tb_FinsCg_BjInfo / BjItem` |
| PartyId | `tb_Base_Customer.Id`，当前取本单 CustomerId | `tb_Base_Supplier.Id`，一单可对应多个供应商 |
| 已付字段 Paid | 现有 AR 行写 0，不反映客户实际收款 | 汇总同一结算单行中业务已登记的付款金额 |
| 金额汇总 | 订单 × 客户 × 币种 | 订单 × 供应商 × 币种 |

### 4.1 试算及来源

海运订单通过资料审核后进入候选列表。当前配置流程取二级状态 30～89，另兼容无二级状态定义且一级状态为 30 或 90 的旧单。已有历史版本的订单仍可查看。**列表中的待确认可能尚无数据库记录**，打开详情时动态试算。

- 报价按订单日期、往来单位、业务类型、适用子类及产品匹配。订单指定销售报价优先。相同优先级有多份则需选择。结算方式供选择时参考，现阶段每个往来单位选一份报价。
- `tb_Finis_QuoteReview` 用 `Side + BjInfoId` 取最新审核记录，要求 IsActive 且 VersionCode 与报价内容一致。确认计费审核与原报价头 Statusi 分开管理，不能直接把报价编辑页状态当成计费许可。
- 价格来源有实报、固定价、数量阶梯、路线价。路线和站点由经办人选择。按柜阶梯按同一规则、同一结算对象的适用柜数选整档单价，再逐柜计算。
- 常规行按数量乘单价，四舍五入至两位小数。采购有匹配的已付成本时，实际金额可覆盖报价计算值。手工调整保留原因，已登记付款的行不得调整到已付金额以下。人工增项可有负数，财务端需明确冲减规则。
- 含税标记及税率保留在报价明细中。当前没有统一换汇或额外计税。报价原币、资金账户币种和未来本位币的金额需要分开。

### 4.2 状态机与权限

两个方向各有四个 POST 入口。下表的 action 指请求体字段。权限编码前缀分别为 `receivable` 和 `payable`。

| 入口 | action | 业务结果 |
|---|---|---|
| view | list、detail | 查询列表及详情，待审批和已确认查看已存快照 |
| edit | preview | 1 待确认或 4 已退回时试算，不写库 |
| edit | save、submit | 1 或 4 → 1 保存，或 → 2 待审批。保存可保留异常，提交必须无异常 |
| edit | withdraw | 2 → 1 撤回 |
| approve | approve、reject | 2 → 3 已确认，或 → 4 已退回，退回须填原因 |
| approve | reopen | 3 → 1 反确认，须填原因。当前没有下游财务占用检查 |
| configure | config、rule、activate、disable | 维护计费规则、审核报价版本或停用 |

同一订单的 AR 和 AP 可独立流转。**目前一张订单下的多个供应商一起提交、审批或反确认**，未按各供应商独立审批。审核时服务端使用已提交输入重新计算，内容与提交快照不一致则拒绝通过。写操作核对最新 revision，保存和提交还要核对试算 version。这两个值分别标识确认记录版本和试算结果，不是银行业务号。

## 5. 确认结果如何落库

### 5.1 主表和结算单

| 表 | 关键字段 | 记录粒度 |
|---|---|---|
| `tb_Finis_Confirmation` | `Id int, Side char(2), OrderId int, PreviousId int NULL, Statusi tinyint, Operation varchar(16), Reason nvarchar(500)` | 一次状态操作一个新版本。PreviousId 指上一个版本，首次为空 |
| 同上 | `InputJson, SnapshotJson` 均为 nvarchar(max) | 选择与调整输入、计算结果快照 |
| `tb_Finis_ConfirmBill` | `Id int, ConfirmationId int, PartyId int, Currency char(3)` | 每个版本按往来单位及币种拆单。唯一组合为 ConfirmationId、PartyId、Currency |
| 同上 | `Amount decimal(20,2), Paid decimal(20,2), LinesJson nvarchar(max)` | 最终确认额、业务登记已付合计、该单明细数组 |

两表均有 `CreatorId, CreatorNic, CreateTime`，同一业务事务写入。界面显示的 AR/AP 加结算单 Id 属于**某个版本**。审批、反确认后即使金额没变，结算单 Id 也会改变。当前没有可直接用于长期核销的独立费用行主键。

### 5.2 JSON 中的财务关键字段

| 所在位置 | 内容 |
|---|---|
| InputJson | `quotes` 按往来单位选报价，`routes` 按行选路线，`changes` 保存调整额和原因，`extras` 保存手工增项 |
| SnapshotJson | `lines` 为该方向全部行，`issues` 为异常列表。ConfirmBill.LinesJson 是拆分后对应的行子集，不能两处重复计入 |
| 行身份 | `key, feeId, fee, subject, partyId, currency, basis`。subject 通常为订单号或柜号展示文本 |
| 金额 | `qty, price, rateQuantity, calculated, actual, amount, paid, reason`。calculated 是计算值，actual 为关联实付来源金额，amount 是调整后的确认额，paid 为本行带入的付款登记 |
| 来源 | `costId` 指向订单缴费 Id，`serviceId` 指基础服务，`quoteId, code, version, item, rateId` 保存报价及命中费率信息。不是每行都有这些字段 |

当前行 key 的形式为 `r{收支定义Id}-{对象Id}`、`c{订单缴费Id}`、`e{手工行序号}`。手工行重排、规则变化和重新确认可能改变对应关系。应在财务接入时保留来源版本、账单、行 key 和明细快照，若要跨版本追踪同一笔明细，需新增稳定标识或明确冲销重建策略。

### 5.3 读取当前已确认结算单的参考查询

以下为 Bzss 只读查询。先在所有状态中选最新版本，再过滤状态 3。适合核对当前候选单；增量同步还要处理撤回、反确认和已入账的旧单。

```sql
WITH revisions AS (
    SELECT Id, OrderId, Side, Statusi, CreateTime, CreatorId,
           ROW_NUMBER() OVER (PARTITION BY OrderId, Side ORDER BY Id DESC) AS rn
    FROM dbo.tb_Finis_Confirmation
)
SELECT h.OrderId, h.Side, h.Id AS ConfirmationId,
       h.CreateTime AS ConfirmedAt, h.CreatorId AS ApproverId,
       b.Id AS ConfirmBillId, b.PartyId, b.Currency,
       b.Amount, b.Paid AS BusinessPaid, b.LinesJson
FROM revisions h
JOIN dbo.tb_Finis_ConfirmBill b ON b.ConfirmationId = h.Id
WHERE h.rn = 1 AND h.Statusi = 3;
```

当前 AP 界面显示剩余待付为 `Amount - Paid`，仅反映业务登记。财务接入后，同一笔预先付款若已作为实付核销，就不能再扣一次 Paid。应收未收额也不能由本表 Paid 推算。

## 6. FMIS 已有资金账户

现有表 `LinkWinFmis.dbo.tb_Base_AccountFund`。前端 `/bzss/account-fund`，网关 `/fmis/api/bzss/account-fund`。该表归属 FMIS。

| 字段 | 现有含义 |
|---|---|
| Id、ShortName、AccountType、AccountName、AccountNum、AccountBank | 账户标识、简称、类型、户名、账号、开户机构 |
| CountryId、Currency、AllowMinus | 国家、账户币种、是否允许负余额 |
| MakerId、NeedApprove、ApproveType、ApproverId、ReconcilerId | 制单、是否需要外部付款审核、外部付款审核方式、审核、对账人员 |
| OpenAmount、CalcAmount、TranAmount、FrozenAmount | 开账余额、计算余额、流水余额、冻结金额，均为 decimal(20,2) |
| LastBankDate、LastPostingTime、LastReconcileDate | 最后银行流水日期、最后资金入账时间（UTC）、上次对账业务日期 |
| Statusi、CompanyId、OpenDate、RowVer | 账户状态、结算主体（基础库 tb_Basc_Company）、开账日期、并发版本 |

账户类型选项 FundAcctType 有 1 存款账户、2 电子钱包、3 现金保管、4 员工备用金。FundAprvType 有 1 需要登录、2 无需登录。现有选项名称尚不能确定实际资金审核流程。

新增时计算余额、流水余额均初始化为开账余额。普通编辑不负责更新两项余额和最后流水日期。当前库中未见独立的应收应付、实收实付、核销或银行流水业务表。现有账户资料可复用，仍需设计资金动账和勾对机制。

## 7. 下一阶段建议分开的业务对象

以下是设计输入，表名、服务边界、审批及入账时点待定。

| 对象 | 需要回答的问题 | 可能的上游与关联 |
|---|---|---|
| 财务应收、应付 | 谁欠谁、金额、币种、到期日、剩余多少 | 当前有效 AR/AP 结算单及费用行。保留业务来源版本，不修改历史快照 |
| 客户、供应商对账单 | 哪些订单和费用进入哪个账期，谁确认过 | 可跨订单汇总，支持争议、部分确认及调整 |
| 收款或付款申请 | 谁请求办理、计划从哪个账户支付、谁批准 | 订单费用申请、应付余额、预付或非订单支出。允许先付款后有 AP |
| 实收、实付 | 公司实际收到或付出了多少钱，何时、给谁、凭什么 | 收付款单、付款人/收款人、外部凭证、交易时间、经办与审批 |
| 核销分配 | 某一笔实收或实付冲了哪些应收或应付 | 多对多，可部分核销，剩余保留预收、预付或未认领款 |
| 账户收付记录 | 哪个内部账户因哪一张已执行单据发生了多少变动 | 资金账户、方向、原币金额、入账时间、来源单据。内部转账产生配对记录 |
| 银行或钱包流水 | 外部机构实际记了什么 | 外部交易号、账户、交易日、入账日、借贷方向、金额、余额、摘要、导入批次及去重依据 |
| 流水勾对 | 哪些外部流水匹配哪些内部账户记录 | 支持一对多、多对一、手续费、在途、重复导入及无法认领。现金和备用金另定盘点方式 |

**核销与勾对解决不同问题。** 核销建立实收实付与往来债权债务的关系，勾对建立内部资金记录与外部流水的关系。客户汇入一笔未认领款时，可以先勾对银行流水，待找到应收再核销。

## 8. 优先确定的接口和控制点

1. **先付款后确认。** 确定业务 feeApprove 是发起财务付款申请，还是另走财务流程。若由 FMIS 执行，建议回传稳定的实付 ID 和分配到 ServiceCost.Id 的金额。累计达到要求且满足业务条件后才回写 feePaid。客缴保留单独路径。
2. **历史付款认领。** 对状态 3 的代缴和成本先核验实际付款主体、账户、凭证和是否已包含在开账余额中。未核实前标记待核验，防止再次付款，也防止将历史付款重复记入开户后的资金记录。
3. **确认版本同步。** 同一来源结算单重复接收只能产生一次财务结果。仅轮询最新已确认单无法发现其后的反确认。建议保留来源系统、方向、订单、确认版本、结算单、事件标识及处理结果，支持重试与对账。
4. **反确认和冲销。** 业务现有 reopen 未检查下游。决定哪些环节占用后必须拒绝反确认，哪些可撤销核销、红冲或生成差额单。旧的财务记录和已完成资金交易不能随业务版本消失。
5. **账期和多币种。** 区分订单日、业务确认日、财务入账日、到期日、资金执行日和银行记账日。确定结算主体、账期、汇率来源、换算方向、尾差、税额和手续费处理。确认单金额为 decimal(20,2)，现有账户余额为 decimal(20,2)，需检查累计金额边界。
6. **权限和职责。** 业务审核、财务付款审批、资金执行和流水对账分别控制。需要决定制单与审批能否同人、分公司或账户数据范围、负余额校验时点、已动账账户的删除或变更限制。
7. **单独验证多供应商。** 目前 AP 整单审批。确认财务是否要按供应商独立接收或允许分批结算，是否要先改业务端审批粒度。不得因为某一供应商已结清就把整张订单视为已结清。

### 验收情形

| 场景 | 应核对结果 |
|---|---|
| 公司代缴，客户尚未归还 | 客户应收保留，供应商付款只认领一次。后续收到客户款只核销对应应收 |
| 客户直接缴费 | 订单可满足必缴检查，公司账户无资金变动 |
| 先付成本，后出现 AP | 通过费用 ID 认领既有付款，不重复生成付款，不同时扣减 Paid 和核销额 |
| 一笔收款对应多票订单，一票又分次收款 | 分配合计不超过可用实收，各笔应收余款可追溯 |
| 两柜由不同供应商派送 | AP 分供应商、分币种；核销其中一方不影响另一方余额 |
| 银行流水重复导入、净额到账含手续费 | 不重复动账，手续费差异可解释，保留外部原始流水 |
| 已确认版本被反确认后重提 | 旧版本不重复计入，已核销或已动账时按既定策略拦截或冲销 |
| 账户间转账、现金或员工备用金 | 内部转账不制造客户应收或供应商应付，非银行账户有可核实的资金记录 |

## 9. 可直接交给下一会话的设计任务

> 请基于本文已核实的 LinkWinBzss 费用申请、AR/AP 确认版本及 LinkWinFmis 资金账户，设计财务应收应付、客户及供应商对账、实收实付、预收预付、核销分配、账户收付记录、银行流水导入和勾对。先说明每个对象的职责、主从关系和数据归属，再给出状态机、字段及唯一约束、菜单和权限、业务财务接口、幂等与冲销规则。重点走通代缴先付后收、客缴、已付成本后补 AP、多柜多供应商、部分核销、重复导入及反确认。明确哪些数据复用、哪些要新增、哪些旧流程要改，列出需要业务方决定的问题。遵守项目数据库规范，禁止新建物理外键。

## 10. 代码和文档索引

- [海运订单缴费说明](SeaOrders.md) · [订单、缴费及轨迹字段清单](OrderStructure.md) · [费用办理服务](../../src/LinkWin.Serv.Bzss/Order/SeaOrderService.Costs.cs) · [命令及轨迹写入](../../src/LinkWin.Serv.Bzss/Order/SeaOrderService.Commands.cs)
- [确认部署和操作](Settlement.md) · [确认表结构](../sql/Settlement.sql) · [双向运输费规则](../sql/SettlementDelivery.sql) · [菜单与权限](../sql/SettlementMenu.sql)
- [确认业务状态和版本](../../src/LinkWin.Serv.Bzss/Finis/SettlementService.cs) · [计费及明细定义](../../src/LinkWin.Serv.Bzss/Finis/SettlementPricing.cs) · [来源查询](../../src/LinkWin.Repo.Bzss/Order/Sea/SeaRepository.Settlement.cs)
- [应收接口](../../src/LinkWin.Api.Bzss/Controllers/FinsXs/ReceivableController.cs) · [应付接口](../../src/LinkWin.Api.Bzss/Controllers/FinsCg/PayableController.cs) · [确认请求](../../src/LinkWin.Dtos.Bzss/Finis/Settlement/SettlementRequest.cs) · [计算输入](../../src/LinkWin.Dtos.Bzss/Finis/Settlement/SettlementInput.cs)
- [财务系统入口](Fmis.md) · [资金账户实体](../../src/LinkWin.Ent.Fmis/Bzss/AccountFund.cs) · [资金账户服务](../../src/LinkWin.Serv.Fmis/Bzss/AccountFundService.cs) · [数据库规范](../../rule/Database.md) · [权限](../../rule/Permission.md) · [日期与时区](../../rule/DateTime.md)

# LinkWin 海运、空运、陆运订单管理与产品服务设计方案

整理日期 2026-12-27 · 业务库 LinkWinBzss · 多语言库 LinkWinBase

2027-01-01 更新。下文涉及应收应付和报价行的内容保留为设计建议。现行 tb_Order_ServiceCost 记录提单和货柜的缴费过程，详见[订单缴费](SeaOrders.md#订单缴费)。

本文按开发库和工作区代码区分**已实现、已配置、建议方案**。海运集装箱作为现有实现参考。空运、陆运仅核实到业务类型，以下订单扩展、产品和流程属于设计建议。本文不要求重新建库、导入旧状态或迁移订单。

## 1. 总体决策

**共用一个订单主表，按业务扩展作业明细。** 客户买了什么记在订单上，产品包含哪些工作由服务目录定义，具体做到哪一步由订单和作业对象记录。海运订单中的拖车派送仍属于海运订单，单独接受的公路运输委托才建立陆运订单。

| 问题 | 设计决定 |
|---|---|
| 三类业务如何分表 | 共用 `tb_Order_BaseInfo`、商业发票、附件、费用、轨迹。海运使用已有提单、货柜和商品表，空运和陆运新增专用明细 |
| 子类型与产品如何选择 | 先选业务类型，再并列选择业务子类型与产品服务。子类型说明运输方式，产品服务说明委托范围 |
| 产品是否要列出全部排列组合 | 只维护实际销售或采购的产品，用基础服务组成。创建订单选择一个产品，不在订单里重新勾选基础服务 |
| 是否保存订单服务明细 | 不增加 `tb_Order_Service`。订单保存产品 ID，实际资料、费用、轨迹各自落表。已使用的组合发生实质变化时新建产品版本 |
| 报价按什么配置 | 销售报价和采购成本都按产品服务配置。基础服务定义可能涉及的费用项目，实际应收应付落订单费用 |
| 列表如何安排 | 建议三个业务入口复用同一套列表组件。海运已落地。可增设跨业务只读总览，统一按单统计 |
| 状态如何管理 | 两级导航。一级看整单，二级按配置显示当前操作对象。提单与订单共享进度，多柜可独立推进 |

## 2. 产品服务如何组织

```mermaid
flowchart LR
  K["业务类型 Serv1Kind"] --> T["子类型 Serv2Type"]
  K --> P["产品服务 Serv3Name"]
  K --> I["基础服务 Serv4Item"]
  P --> M["产品组成 Services"]
  M --> I
  I --> A["资料要求 Serv4ItemAttn"]
  I --> C["费用项目 Serv4ItemCost"]
  I -. "可选适用范围" .-> S["业务状态 Serv6Status"]
  T --> O["订单 BaseInfo"]
  P --> O
  P --> Q["销售报价 / 采购成本"]
  Q -. "匹配价格" .-> F["订单费用 ServiceCost"]
  O --> F
  A -. "生成资料清单" .-> D["订单附件 ServiceAttn"]
  O --> D
```

### 2.1 三类业务对照

| 业务 | 子类型 | 对外产品 | 可复用基础服务 | 执行对象 |
|---|---|---|---|---|
| 海运 HY | 集装箱 JZX、散装船 XZC。目录另有滚装船 GZC、特种船 TZC | 已配清关 HYCG、清派 HYCP。规划头程、派送、全程 | 已配头程 HYTC、清关 HYCG、派送 HYPS | 提单随订单；集装箱逐柜办理，散装船建议按货批 |
| 空运 KY | 暂无细分需求，建议配置一个「普通空运」默认子类 | 清关、派送；有组合报价时再开清派 | 空运清关、空运派送 | 空运单，必要时按分运单或配送批次 |
| 陆运 LY | 整车运输、零担运输 | 建议先建「国内运输」或「公路运输」一个通用产品，再按实际销售范围拆分 | 提货、干线、派送，按承接范围选用 | 运单、运输任务及签收点 |

**子类型与产品是两个维度。** 集装箱/散装船和整车/零担都属于子类型。整车、零担价格不同，可分别报价，仍可共用同一个公路运输产品。空运主表的 `ServTypeId` 目前必填，若只有一个启用子类，页面自动带出。不要将状态定义中的通用值 0 直接写入订单。

### 2.2 产品组成示例

| 海运产品 | 头程 | 清关 | 派送 | 开发库现状 |
|---|:---:|:---:|:---:|---|
| 头程 | ✓ | | | 只有基础服务 |
| 清关 | | ✓ | | 已配置 |
| 派送 | | | ✓ | 只有基础服务 |
| 清派 | | ✓ | ✓ | 已配置 |
| 全程 | ✓ | ✓ | ✓ | 待配置及开发 |

清派订单保存 `ServNameId=清派产品的 Id`。系统从组成查到清关和派送，合并资料与费用要求，设置 `NeedDelivery=1`。只清关则为 0。海运产品与基础服务都可能叫 HYCG，关联必须用各自表的 ID。

当前开发库清派组合排序是派送 1、清关 2。**组合排序与状态流转分开管理**。实际执行先后由业务动作及状态分支决定。如要求资料按清关在前展示，可另行调整组合排序。

### 2.3 配置表与约束

| 表 | 关键字段 | 作用 |
|---|---|---|
| `tb_Base_Serv1Kind` | Id、Code、NameLtId | 海运、空运、陆运 |
| `tb_Base_Serv2Type` | ServKindId、Code | 运输子类型 |
| `tb_Base_Serv3Name` | ServKindId、Code、IsSale、IsBuy | 可销售、可采购的产品 |
| `tb_Base_Serv4Item` | ServKindId、Code | 基础操作，如海运清关 |
| `tb_Base_Services` | ServNameId、ServItemId、SortIndex、IsActived | 产品与基础服务多对多，查询用 `vw_Base_Services` |
| `tb_Base_Serv5Attn` | ServKindId、AttnType、NameLtId、FileType、NeExtract、OcrAction | 通用或指定业务类型的附件定义 |
| `tb_Base_Serv4ItemAttn` | ServKindId、ServTypeId、ServItemId、ServAttnId、ServStatusId、IsNeedful、NeAudit | 适用范围、上传状态、必传与审核要求 |
| `tb_Base_Serv4ItemCost` | ServItemId、FeeItemId、PayType、IsRequired | 可选和必要费用，关联 `tb_Finis_FeeItem` |
| `tb_Base_Serv6Status` | ServKindId、ServTypeId、ServItemId、ParentId、StatusLevel、ObjectType、Statusi、Statuss | 状态及适用范围，查询用 `vw_Base_Serv6Status` |

同一产品内不重复添加同一基础服务。服务、产品、子类型的业务类型必须一致。新单只选有效且可销售的产品。历史单保留原引用及业务事实。名称走 `NameLtId`，中文为默认值，英、阿文从语言明细解析。条件判断使用 ID 或稳定编码，不使用翻译后的名称。

**维护建议**：改显示名称可以保留 ID。增加头程、删除派送等改变履约范围的调整，复制生成新产品，旧产品停止用于新单。停用前验证在途订单的状态分支、附件和费用仍可使用。此规则需要维护端校验，不能只依赖操作人员记忆。

## 3. 销售报价、采购成本与订单收支

| 环节 | 销售 | 采购 |
|---|---|---|
| 模板主表 | `tb_FinsXs_BjTplInfo` | `tb_FinsCg_BjTplInfo` |
| 模板明细 | `tb_FinsXs_BjTplItem` | `tb_FinsCg_BjTplItem` |
| 报价主表 | `tb_FinsXs_BjInfo`，客户 CustomerId | `tb_FinsCg_BjInfo`，供应商 SupplierId |
| 报价明细 | `tb_FinsXs_BjItem` | `tb_FinsCg_BjItem` |
| 订单引用 | 主表 XsBjInfoId，费用行 XsBjItemId | 费用行 CgBjItemId，允许不同费用来自不同供应商 |
| 订单费用 | Direction=1，应收 | Direction=2，应付，必须选择供应商 |

两侧模板和报价主表均有 `ServKindId + ServTypeId + ServNameId`。明细定义 FeeItemId、数量区间、单价、费用单位、币种、含税及税率。单位由 `tb_Finis_FeeUnit` 维护。

**建议取价流程**：按客户或供应商、业务类型、子类型、产品、有效期、可用状态寻找报价，再按费用项目、单位、数量区间确认单价。无匹配时提示人工录入，多条匹配时提供选择。确认后将数量、单位、单价、币种、税率和金额存入订单费用，保留报价行引用。后续报价变化不覆盖已确认费用。当前已核实报价表、费用表和手工录费入口，未将自动取价、自动结算列为已完成功能。

例如一票清派有两个柜。若清关服务费按票、拖车费按柜，前者生成一笔订单费用，后者可分别关联 A 柜、B 柜及不同车队。商业发票金额代表货值，不能计入物流收入。利润按币种分别汇总，跨币种需明确折算日、汇率及税额口径。

## 4. 订单数据模型

### 4.1 当前数据库

```mermaid
erDiagram
  tb_Order_BaseInfo ||--o| tb_Order_Waybill : OrderId
  tb_Order_BaseInfo ||--o| tb_Order_Invoice : OrderId
  tb_Order_BaseInfo ||--o{ tb_Order_ServiceAttn : OrderId
  tb_Order_BaseInfo ||--o{ tb_Order_ServiceCost : OrderId
  tb_Order_BaseInfo ||--o{ tb_Order_TrackingInfo : OrderId
  tb_Order_BaseInfo ||--o{ tb_OdrHy_Container : OrderId
  tb_Order_BaseInfo ||--o{ tb_OdrHy_GoodsInfo : OrderId
  tb_Order_Invoice |o--o{ tb_OdrHy_GoodsInfo : InvoiceId
  tb_OdrHy_Container |o--o{ tb_OdrHy_GoodsInfo : ContainerId
  tb_OdrHy_Container |o--o{ tb_Order_ServiceCost : ContainerId
  tb_OdrHy_Container |o--o{ tb_Order_TrackingInfo : ContainerId
```

图表示逻辑归属。订单主表 `tb_Order_BaseInfo` 一次客户委托一行，主键 Id。订单与提单业务上一体，允许分步录入。提单、商业发票各自以 Id 为主键、OrderId 唯一，一单最多各一张。这里的商业发票不承担给客户开具物流收费发票的职责。

| 主表字段组 | 当前字段 |
|---|---|
| 业务标识 | OrderNo、OrderDate、ServKindId、ServTypeId、ServNameId |
| 客户与负责人 | CustomerId、SaleManId、OperatorId |
| 业务资料 | CustAgentId、DeclarationNo、ClearanceTime、DeclareDocNo、BookingNo、TransAgentId、TransAgentDept |
| 报价与履约 | XsBjInfoId、NeedDelivery、Status1Id、Status1i、Status2Id、Status2i、ClosedAt |
| 并发、审计 | RowVer、Remark、IsDeleted 及创建、修改、删除记录 |

| 表 | 基数 | 当前用途和边界 |
|---|---|---|
| `tb_Order_Waybill` | 0..1 | 海运提单、船名航次、港口船期、收发货人、清关授权码 BrokerAuthCode、清关申报。现有字段偏海运，不能假定空陆运必须写此表 |
| `tb_Order_Invoice` | 0..1 | 商业发票、出口方、成交条件、币种和总货值 |
| `tb_Order_ServiceAttn` | 0..N | 订单资料清单、上传、提取、审核、引用情况；当前按订单关联，没有 ContainerId 或 InvoiceId |
| `tb_Order_ServiceCost` | 0..N | 实际应收应付，可通过 ContainerId 细分到柜 |
| `tb_Order_TrackingInfo` | 0..N | 事件编码、前后状态、操作人、时间、RequestId、变更内容，可定位柜 |
| `tb_OdrHy_Container` | 0..N | 独立柜状态、查验异常、放行、预约、提柜、暂存、派送、签收、还柜及 RowVer |
| `tb_OdrHy_GoodsInfo` | 0..N | 商品行，按需绑定 InvoiceId、ContainerId，记录品名、HS 编码、原产地、数量、重量、体积和货值 |
| `vw_Order_BaseInfoHy` | 每单一行 | 海运列表读取订单、提单、商业发票、柜统计。柜级查询再关联货柜明细 |

**新业务复用边界**。通用表名不代表全部字段通用。主表与提单都有 DeclarationNo，当前申报命令会同步申报号。后续要明确每个字段由哪一处维护，避免双向编辑。新增空陆运专属信息优先放在扩展表。所有跨表引用需验证同一订单归属。

### 4.2 空运与陆运扩展建议（未建表）

| 建议表 | 关系 | 关键字段与用途 |
|---|---|---|
| `tb_OdrKy_Waybill` | 每单一份空运主信息，OrderId 唯一 | 主运单号 MAWB、航空公司、航班、起降机场、预计及实际时间、件数、毛重、计费重 |
| `tb_OdrKy_HouseWaybill` | 有拆分需求才启用，一单多分单 | HAWB、收货人、件重、放行时间、分单进度。若客户按分单独立委托，优先一分单一订单 |
| `tb_OdrLy_Waybill` | 每单一份托运信息，OrderId 唯一 | 托运单号、发货及收货地址快照、提送货时间窗、件重体积、车型要求 |
| `tb_OdrLy_Trip` | 一行代表一次实际车次 | 车次号、承运商、车辆、司机、发车到达时间、车次状态 |
| `tb_OdrLy_TripOrder` | 车次与订单多对多 | TripId、OrderId、运输段、分配件重体积、签收时间和结果，支持零担拼车、拆车和中转 |

整车可先用一单一车次，零担用一个车次关联多单。车辆到站不代表每单已签收。若一单需多站配送，再新增站点明细。空运、陆运先沿用订单级附件和费用，确需细分时用专用关联表定位分单、车次或签收点，不能把这些 ID 写进 ContainerId。商品明细是否抽取为通用表，等空运与陆运字段及数据迁移范围确认后决定。

## 5. 状态、业务动作和列表

### 5.1 当前海运的配置模型

以 `tb_Base_Serv6Status` 为准。旧文档中的 `tb_Order_DefStatus`、`tb_Base_Serv4ItemStatus` 及前端固定映射属于历史方案。**不要用旧初始化脚本覆盖当前库。**

- `ParentId` 指向一级定义的 Id。订单头分别保存一级 Status1Id、Status1i 及二级汇总 Status2Id、Status2i。提单沿用订单头进度。各柜另存自己的 Status2Id、Status2i。
- `ObjectType=1` 按订单（提单）处理，`2` 在现有海运实现中按柜处理。空运分单、陆运车次不能直接套用柜操作。
- `NxStatusiY/N` 是同层级目标状态值，0 表示无该分支。CanCancel、IsFinished、IsActived、IsVisibled 分别控制可取消、终态、启用与展示。定义字段为 int，订单状态字段是 tinyint，当前有效流转值须在 1–255 之间。
- `ServTypeId=0` 为通用子类型，`ServItemId=0` 为通用服务。正数限定一个基础服务。当前 17 条定义都属于 HY，且两项均为 0。适用条件控制状态能否使用，不会自动绕过不适用的目标，也不能直接表达多个基础服务的任意组合。

| 一级值与名称 | 二级值与名称 | 当前对象 |
|---|---|---|
| 1 待确认 | 10 待确认 | 订单 |
| 2 待审核 | 20 待审核 | 订单 |
| 3 待申报 | 30 待申报 | 订单 |
| 4 执行中 | 40 清关中 → 41 查验中 → 42 待提柜 → 43 暂存中 → 44 出派中 → 45 已签收 | 货柜 |
| 8 已完成 | 80 已还柜 | 货柜 |
| 9 已取消 | 90 已取消 | 订单定义 |

这是当前开发库的 **6 个一级、11 个二级**。生效名称仍为「已取消」。此前讨论的「已退回」与当前配置存在差异。当前审核退回资料用 `returnDocs`，从 2/20 回到 1/10，保留附件与审核结果。取消是另一条终止分支，不宜仅改名将两种结果合并。如果业务仍需专门的已退回列表，可按退回事件及后续重提情况筛选，或另行定义可重提状态。

### 5.2 海运流程与已知缺口

**当前实现**。创建 → 确认提交 → 资料审核通过 → 待申报 → 登记 MASAR 时间及申报资料 → 申报成功后初始化所有有效货柜至 40。此后按柜提交，提单显示共同进度。A 柜 42、B 柜 40 时，订单仍为 4/40。B 柜进到 41 后，订单变为 4/41。全部还柜时为 8/80。分支不一致且无法汇总时保留最后共同进度。

**与原始业务流程对照**。原流程要求清关中仍按提单办理，从查验或货物放行起逐柜操作。当前代码在进入清关中时已经初始化柜。若按原流程验收，需将 40 调整为订单对象，并把激活货柜推迟到首次柜级分支，同时验证无需查验的直接放行。仅修改状态名称无法改变操作对象。

| 场景 | 目标流程 | 当前需要补齐 |
|---|---|---|
| 集装箱清关 | 查验可选，放行、指令后，客户自提确认或我方预约完成即可结柜 | 当前通用 Y 路径仍经过暂存、出派、签收和还柜，需要按产品明确不同终点 |
| 集装箱清派 | 预约提柜 → 可选暂存 → 出派 → 签收 → 按需还柜 | 当前路径连续经过暂存和还柜，需支持跳过暂存、无需还柜及退港异常 |
| 散装船 | 以提单或货批完成清关和交接，无空柜归还 | 现有产品检查允许 XZC，但进入柜级要求有柜，旧 bulkClose 仅匹配旧状态值。需提供无柜路径 |
| 头程、纯派送、全程 | 由所购服务选择起点与终点 | 当前保存只接受 JZX、XZC，要求包含 HYCG，且只允许 HYCG、HYPS。目录存在其他子类不代表可下单 |

**建议**。先明确是否沿用原图的分柜时点，再补按产品和条件分支。可优先按 NeedDelivery、是否查验、是否暂存、是否还柜选择目标，不同产品的终点要能独立验证。现有 Y/N 只能表达两条固定目标，新增条件时需同步服务端动作校验、前端按钮和测试。

### 5.3 三类业务的页面入口

| 页面 | 默认行单位 | 主要检索与列表字段 | 作业入口 |
|---|---|---|---|
| 海运订单，已实现 | 一单一行 | 订单号、提单号、柜号、口岸、船名航次、ETA、放行及结柜数 | 选择柜级二级状态后一柜一行，打开原单定位选中柜 |
| 空运订单，建议 | 一单一行 | 订单号、MAWB、HAWB、航班、起降机场、到达时间、计费重 | 对有分单的委托下钻分单，办理分批放行和交接 |
| 陆运订单，建议 | 一单一行 | 运单号、整车/零担、起讫地、承运商、车牌、提送货时间窗、签收结果 | 按车次调度，按订单与站点签收 |
| 跨业务总览，建议 | 一单一行 | 业务类型、子类型、产品、客户、日期、负责人、管理状态 | 跳转相应业务页，按权限展示收支 |

同一业务页使用两组标签。切换一级时重置二级选择，保留普通查询条件。一级按订单计数，二级根据对象计单或计柜，明确显示单位。搜索柜号在订单模式返回所属订单，在柜模式仅返回命中柜。例：一单三柜分别为查验中、待提柜、出派中，一级执行中为 1 单，二级三个标签各 1 柜。严禁相加得出 3 单。

**建议统一详情结构**：委托信息、业务单证、商业发票、货物、业务作业、附件、费用、轨迹。空运替换提单与货柜为航空运单及分单；陆运替换为托运信息、配载及签收。用户无权查看的报价或采购成本，接口、列表、导出都应限制。状态变化由后端校验，操作携带请求标识和版本信息，避免重复操作或覆盖其他操作员的修改。

### 5.4 建议的空运与陆运状态路径

- **空运清关**：待确认 → 待审核 → 待申报 → 清关中 → 放行交接 → 完成。需要查验时增加查验分支。纯派送从接货开始，无需经过我方申报；清派在放行后衔接出派与签收。
- **陆运整车**：待确认 → 待调度 → 已派车 → 已提货 → 运输中 → 到达 → 签收完成。按一个订单对应一个车次先实施。
- **陆运零担**：待确认 → 待集货 → 待配载 → 在途 → 到站分拨 → 派送 → 签收。部分签收、短少和拒收按单记录，所有应交付部分完成后才结单。

以上为业务节点示例，尚未分配状态码。三类可以统一用待确认、待审核、执行中、已完成、已取消等管理语义。待申报只给有申报服务的路径。各业务配置独立作用域，跨业务报表按统一语义映射，不能直接假定同一数字在三类业务中的含义一致。

## 6. 从下单到结单的验收示例

| 样例 | 下单选择 | 核心验收结果 |
|---|---|---|
| 海运 A | 集装箱 + 清关 | 读取清关资料、费用，NeedDelivery 为否。仅清关可按提货责任结束，无需生成我方派送任务 |
| 海运 B | 集装箱 + 清派 | 一票多柜可处于不同状态，改单柜不覆盖其他柜。订单与柜分别计数，柜费用可追溯至相应报价行 |
| 海运 C | 散装船 + 清关 | 不得要求填写虚拟柜号。完成清关后能按无柜路径结单 |
| 空运 D | 普通空运 + 派送 | 默认填入子类，按航空运单查询。只收派送资料，不阻塞在清关申报 |
| 陆运 E、F | 零担运输 + 公路运输 | 两单拼同一车次。E 已签收、F 拒收，只有 E 可结单，不能把整车所有订单同时签收 |

### 建议实施顺序

1. **核准海运规则**。确认分柜时点、资料退回与取消、清关直放、纯清关完结、无需还柜和散装船路径。增加覆盖各产品的状态可达性测试。
2. **稳定通用能力**。对产品组成、附件去重、报价匹配及费用来源制定校验。抽取订单头、附件、收支、轨迹和列表公共能力，保持现有海运接口可用。
3. **接入空运**。先落地一单一运单的清关及派送，再按实际业务增加分运单。核实主分单与客户委托的对应关系。
4. **接入陆运**。先整车，再零担拼车和拆单。确认运费按票、重量、体积还是车次计价，以及拼车应付费用如何分摊。
5. **跨业务验收**。核对同子类不同产品、同产品不同子类、不同客户和供应商报价隔离。验证中英阿显示、重复提交、并发修改、旧订单追溯、权限和导出。

## 7. 开发查阅入口

| 内容 | 当前入口 |
|---|---|
| 产品服务、资料、费用、业务附件定义、业务状态 | `/base/services`、`/base/serv4-item-attn`、`/base/serv4-item-cost`、`/base/serv5-attn`、`/base/serv6-status` |
| 销售与采购 | `/finsxs/bj-info`、`/finscg/bj-info`，模板页对应 `bj-tpl-info` |
| 海运页面 | [页面源码](../../web/LinkWinBzss/src/pages/Order/SeaOrderPage/index.tsx) · [客户端 API](../../web/LinkWinBzss/src/api/Order/SeaOrder.ts) · `/order/sea-order` |
| 海运接口 | [SeaOrderController](../../src/LinkWin.Api.Bzss/Controllers/Order/SeaOrderController.cs) · `/bzss/api/order/sea-order` 下提供 options、search、详情、save、submit-review、attachment、command |
| 业务校验 | [订单动作](../../src/LinkWin.Serv.Bzss/Order/SeaOrderService.Commands.cs) · [状态推进](../../src/LinkWin.Serv.Bzss/Order/SeaOrderService.Flow.cs) · [配置流程说明](SeaOrderConfiguredFlow.md) |
| 数据访问 | [查询与计数](../../src/LinkWin.Repo.Bzss/Order/Sea/SeaRepository.Queries.cs) · [产品与状态读取](../../src/LinkWin.Repo.Bzss/Order/Sea/SeaRepository.Commands.cs) |
| 历史业务需求 | [清关与清派原流程](OrderHyUI.md) · [早期表结构](OrderStructure.md)。原图用于业务核对，旧状态表、字段、路由与历史 SQL 不作为当前部署依据 |

后续开发请先查看当前库和最新代码。不要从旧文档恢复 `tb_Order_Service`、旧状态关联表或旧的固定状态列表。本文提出的空运、陆运扩展是待评审方案，没有执行建表或状态初始化。

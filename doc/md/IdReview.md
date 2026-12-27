# LinkWin 主键与关联字段评估

2026-12-19 · 本文和 CSV 记录迁移前的四库快照，使用 LinkWin.Api.Base 开发连接。执行与回退步骤见[迁移说明](./MixedIds.md)。

## 决策建议

第一批将 282 个字段改为 int，第二批补齐 LinkWinBzss 的 11 个关联字段，第三批迁移报价模板的 4 个主键和 4 个引用字段，第四批迁移正式报价的 4 个主键和 5 个引用字段。四批共 310 列，包含 45 个主键和 265 个关联字段。

| 数据库 | 表数 | bigint → int 主键 | 保留 bigint 主键 | 已是 int 主键 | 第一批其他字段 | 第二批其他字段 | 第三批其他字段 | 第四批其他字段 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| LinkWinBase | 20 | 19 | 1 | 0 | 78 | 0 | 0 | 0 |
| LinkWinBzss | 34 | 26 | 8 | 0 | 150 | 11 | 4 | 5 |
| LinkWinFile | 5 | 0 | 3 | 2 | 7 | 0 | 0 | 0 |
| LinkWinLogs | 5 | 0 | 5 | 0 | 10 | 0 | 0 | 0 |
| 合计 | 64 | 45 | 17 | 2 | 245 | 11 | 4 | 5 |

- 共 61 个 bigint 主键和 2 个 int 主键使用自增。运单表 tb_Order_Waybill 以非自增 OrderId 作主键，跟随订单主键。
- [字段明细 CSV](./IdFieldReview.csv) 覆盖 351 个整数标识和 21 个其他标识，按字段名以 Id 结尾或名为 Language 识别。可按“混用方案”或“候选关联目标”筛选。非整数字段未取值。复合文本、JSON、动态 SQL 里的隐式引用不在统计内。
- 当前账号在四库可见的物理外键为 0。关联由代码、视图、注释和命名推断。对 75 个有正值且有推定目标的字段做了反关联检查，未发现未匹配项。空表、NULL、零值无法证明关系，ID 相同也可能巧合。
- 351 个整数字段当前最小值和最大值均未越过 int 范围。282 个缩窄候选的现有最大值及自增末值都不超过 91。按快照行数和每字段 4 字节粗算，节省约 44.7 KiB，不含索引、页分配和压缩。每新增百万条日志，若同时缩窄 AppsId 和 UserId，理论上约省 7.6 MiB。
- tb_Finis_FeeItem.FeeUnitId 为 int，tb_Finis_FeeUnit.Id 为 bigint。SeaOrderService.cs 的 JOIN 已确认关系。完整方案将单位主键转 int。若保留统一 long 仓储，可单独将 FeeUnitId 扩为 bigint，同步实体和 DTO。当前值未超限，无需紧急变更。

## 各表主键及联动字段

“其他候选”包含审计列，具体列名见 CSV。“引用数”统计所有库中推定指向该表的字段，含自引用。自增末值可能大于表行数。— 表示无自增值。

### LinkWinBase

| 表 | 主键 | 行数 | 自增末值 | 当前 | 混用建议 | 其他候选 | 引用数 |
|---|---|---:|---:|---|---|---:|---:|
| tb_Auth_AppsInfo | Id | 3 | 3 | bigint | int | 3 | 10 |
| tb_Auth_AppsUser | Id | 0 | — | bigint | int | 5 | 0 |
| tb_Auth_BaseRole | Id | 0 | — | bigint | int | 4 | 0 |
| tb_Auth_CrudInfo | Id | 0 | — | bigint | int | 4 | 3 |
| tb_Auth_CrudItem | Id | 0 | — | bigint | int | 5 | 1 |
| tb_Auth_AppsMenu | Id | 81 | 91 | bigint | int | 5 | 1 |
| tb_Auth_CrudRole | Id | 0 | — | bigint | int | 5 | 3 |
| tb_Auth_CrudRoleCrud | Id | 0 | — | bigint | int | 4 | 0 |
| tb_Auth_CrudRoleUser | Id | 0 | — | bigint | int | 4 | 0 |
| tb_Auth_User | Id | 1 | 1 | bigint | int | 4 | 168 |
| tb_Auth_UserSession | Id | 22 | 22 | bigint | bigint | 1 | 0 |
| tb_Basc_Codex | Id | 0 | — | bigint | int | 3 | 0 |
| tb_Basc_LangArea | Id | 0 | — | bigint | int | 5 | 2 |
| tb_Basc_LangText | Id | 0 | — | bigint | int | 4 | 1 |
| tb_Basc_LangTextItem | Id | 0 | — | bigint | int | 5 | 0 |
| tb_Basc_Language | Id | 3 | 3 | bigint | int | 3 | 2 |
| tb_Base_City | Id | 1 | 1 | bigint | int | 4 | 0 |
| tb_Base_Company | Id | 0 | — | bigint | int | 4 | 0 |
| tb_Base_Country | Id | 2 | 2 | bigint | int | 3 | 7 |
| tb_Base_Currency | Id | 1 | 1 | bigint | int | 3 | 0 |

### LinkWinBzss

| 表 | 主键 | 行数 | 自增末值 | 当前 | 混用建议 | 其他候选 | 引用数 |
|---|---|---:|---:|---|---|---:|---:|
| tb_Basc_OptionItem | Id | 10 | 10 | bigint | int | 4 | 0 |
| tb_Basc_OptionKind | Id | 2 | 2 | bigint | int | 3 | 1 |
| tb_Basc_Parameter | Id | 0 | — | bigint | int | 3 | 0 |
| tb_Base_Consignee | Id | 1 | 1 | bigint | int | 4 | 3 |
| tb_Base_ConsigneeCr | Id | 4 | 4 | bigint | int | 4 | 0 |
| tb_Base_ConsigneeNo | Id | 1 | 1 | bigint | int | 5 | 0 |
| tb_Base_CsReceiver | Id | 0 | — | bigint | int | 5 | 1 |
| tb_Base_Customer | Id | 1 | 1 | bigint | int | 4 | 4 |
| tb_Base_Serv1Kind | Id | 3 | 3 | bigint | int | 3 | 8 |
| tb_Base_Serv2Type | Id | 2 | 2 | bigint | int | 4 | 6 |
| tb_Base_Serv3Name | Id | 2 | 2 | bigint | int | 4 | 6 |
| tb_Base_Serv4Item | Id | 3 | 3 | bigint | int | 4 | 3 |
| tb_Base_Serv4ItemAttn | Id | 0 | — | bigint | int | 4 | 1 |
| tb_Base_Serv4ItemCost | Id | 0 | — | bigint | int | 5 | 1 |
| tb_Base_Services | Id | 1 | 1 | bigint | int | 5 | 0 |
| tb_Base_Supplier | Id | 4 | 4 | bigint | int | 4 | 7 |
| tb_Finis_FeeItem | Id | 1 | 1 | bigint | int | 3 | 6 |
| tb_Finis_FeeUnit | Id | 1 | 1 | bigint | int | 3 | 1 |
| tb_FinsCg_BjInfo | Id | 0 | — | bigint | int | 5 | 1 |
| tb_FinsCg_BjItem | Id | 0 | — | bigint | int | 4 | 1 |
| tb_FinsCg_BjTplInfo | Id | 1 | 1 | bigint | int | 5 | 2 |
| tb_FinsCg_BjTplItem | Id | 0 | — | bigint | int | 4 | 0 |
| tb_FinsXs_BjInfo | Id | 0 | — | bigint | int | 5 | 2 |
| tb_FinsXs_BjItem | Id | 0 | — | bigint | int | 5 | 1 |
| tb_FinsXs_BjTplInfo | Id | 0 | — | bigint | int | 5 | 2 |
| tb_FinsXs_BjTplItem | Id | 0 | — | bigint | int | 4 | 0 |
| tb_OdrHy_Container | Id | 0 | — | bigint | bigint | 8 | 4 |
| tb_OdrHy_GoodsInfo | Id | 0 | — | bigint | bigint | 4 | 0 |
| tb_Order_BaseInfo | Id | 1 | 1 | bigint | bigint | 7 | 7 |
| tb_Order_Invoice | Id | 0 | — | bigint | bigint | 3 | 2 |
| tb_Order_ServiceAttn | Id | 0 | — | bigint | bigint | 5 | 0 |
| tb_Order_ServiceCost | Id | 0 | — | bigint | bigint | 7 | 0 |
| tb_Order_TrackingInfo | Id | 1 | 1 | bigint | bigint | 3 | 0 |
| tb_Order_Waybill | OrderId | 0 | — | bigint | bigint | 5 | 0 |

### LinkWinFile

| 表 | 主键 | 行数 | 自增末值 | 当前 | 混用建议 | 其他候选 | 引用数 |
|---|---|---:|---:|---|---|---:|---:|
| tb_File_Bucket | Id | 1 | 5 | int | int | 3 | 2 |
| tb_File_FileArea | Id | 2 | 2 | int | int | 3 | 1 |
| tb_File_FormFile | Id | 4 | 8 | bigint | bigint | 1 | 3 |
| tb_File_UploadChunk | Id | 0 | — | bigint | bigint | 0 | 0 |
| tb_File_UploadSession | Id | 0 | — | bigint | bigint | 0 | 1 |

### LinkWinLogs

| 表 | 主键 | 行数 | 自增末值 | 当前 | 混用建议 | 其他候选 | 引用数 |
|---|---|---:|---:|---|---|---:|---:|
| tb_Logs_Access | Id | 4698 | 4698 | bigint | bigint | 2 | 0 |
| tb_Logs_DataChange | Id | 42 | 42 | bigint | bigint | 2 | 0 |
| tb_Logs_Exception | Id | 38 | 38 | bigint | bigint | 2 | 0 |
| tb_Logs_Login | Id | 271 | 271 | bigint | bigint | 2 | 0 |
| tb_Logs_Operation | Id | 291 | 291 | bigint | bigint | 2 | 0 |

## 第二批已改为 int 的 11 个字段

以下字段均在 LinkWinBzss，列宽为 int，可空性不变。上方逐表的“其他候选”按第一批统计。

| 表 | 字段 | 取值说明 |
|---|---|---|
| tb_Base_Customer | SaleManId | 客户业务员，订单销售人员的来源 |
| tb_Base_Customer | MercherId | 客户跟单员，订单操作人员的来源 |
| tb_OdrHy_Container | YardId | 暂存堆场，按供应商选择 |
| tb_OdrHy_Container | ReturnYardId | 还柜堆场，按供应商选择 |
| tb_Order_BaseInfo | SalesId | 由客户 SaleManId 带入 |
| tb_Order_BaseInfo | OperatorId | 由客户 MercherId 带入 |
| tb_Order_TrackingInfo | OperatorId | 当前登录用户 |
| tb_Order_Waybill | CarrierId | 船公司，按供应商选择 |
| tb_Order_Waybill | OriginPortName | 起运港名称，文本输入 |
| tb_Order_Waybill | DestPortName | 目的港名称，文本输入 |
| tb_Order_Waybill | CustomsPortId | 清关口岸，与 tb_Base_ConsigneeNo.CustPortId 同取 tb_Base_CustPort.Id |

文件 OwnerId 可指向多类单据，继续保留 bigint。认证会话 SessionId 是 GUID，分片 SessionId 指向上传会话的 bigint 主键。

## 实施顺序与代码影响

1. 先在副本备份和试迁移。复核 CSV 中的候选关系、零值约定、索引、默认约束、视图及自增种子，重新检查范围和引用。应用启动不执行迁移。
2. 公共层已采用泛型主键。[IEntity<TKey>](../../src/LinkWin.Core/Entities/IEntity.cs) 和 [RepositoryBase<TEntity, TKey>](../../src/LinkWin.Repository/RepositoryBase.cs) 支持 int 和 long。[IAuditEntity<TKey>](../../src/LinkWin.Core/Entities/IAuditEntity.cs) 的审计用户标识使用 int。菜单与功能层级事务使用 int，实体基类的选用见[应用兼容性](./MixedIds.md#应用兼容性)。
3. 先试费用单位，再按国家与城市、服务与费用、客户与供应商等关联组推进。同步刷新受影响视图，核实订单直接 SQL、文件关联、报价与日志反序列化。
4. 用户及应用最后处理。用户 Id 有 168 处推定引用，应用 Id 有 10 处。跨库同步检查审计列、会话、授权、日志写入与查询。检查 SsoSessions、LanguageStore、LanguageWriteSession 的 GetInt64 等强类型读取，按实际返回类型更新。
5. 两个前端的 int 可继续用 number。现有 bigint 自增值仍在安全整数范围。若引入超大 ID，统一调整 API 和前端为字符串，检查路由、下拉框、表格行键与比较逻辑。
6. 切换前暂停相关写入，保留回退备份与旧版应用。验证行数、自增连续性、关联、登录授权、菜单、增删改、订单、文件和五类日志。异常时按依赖组回退。

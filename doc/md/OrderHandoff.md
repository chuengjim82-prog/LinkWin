# LinkWin 订单设计交接

> 2026-12-27 更新。请先读 [三类业务订单管理与产品服务设计方案](OrderManagementPlan.md) 和 [海运配置流程](SeaOrderConfiguredFlow.md)。下文及 [早期状态交接](SeaOrderStatusHandoff.md) 保留为历史参考。现行状态定义使用 tb_Base_Serv6Status。

订单表方案见同目录 OrderDesign.md。基础表名称已按用户提供的命名核对，2026-12-17 已在 LinkWinBzss 建表并部署视图。请先读 [海运订单 UI 与两条流程图](OrderHyUI.md)，再结合 [数据设计](OrderDesign.md)、[实际建表脚本](../sql/OrderSchema.sql) 和 [视图](../sql/vw_Order_BaseInfoHy.sql) 开发。无需重新建表。销售与采购均按产品服务报价。

## 当前模型

- tb_Base_Serv1Kind 为业务类型。tb_Base_Serv2Type 子类型、tb_Base_Serv3Name 产品、tb_Base_Serv4Item 基础服务均按 ServKindId 归属业务类型。子类型和产品平行。订单头存 ServKindId、ServTypeId、ServNameId。HY 和 LY 子类型必填。
- tb_Base_Services 通过 ServNameId、ServItemId、SortIndex 配置产品组成，查询视图 vw_Base_Services。产品组成固定，不建 tb_Order_Service。下单可用 ServicesService.ExpandAsync 校验，进度按实际作业汇总。清派含清关和派送，全程另含头程。附件与费用配置分别取 tb_Base_Serv4ItemAttn、tb_Base_Serv4ItemCost。
- 销售、采购报价及其模板均在主表用 ServTypeId 表示业务子类，在明细表用 ServNameId 表示产品。基础服务费用模板仅提示费用项目。费用按实际成交保存。建议已使用产品的组成锁定，调整组合新建产品，停售后仍可查历史组成。

## 海运集装箱流程

直到“正在清关”均按提单操作。从查验或直接放行开始按货柜独立操作。同票不同柜可以同时处于扣货、派送和待还柜等状态。订单按柜汇总进度，不能阻塞已放行柜先行派送。仅清关按是否我方约车分别在指令确认或预约完成时结束。清派还涉及暂存、签收、按需还柜，第三方分支可直接回传签收。

海运一单一提单，tb_Order_Waybill 以 Id 为自增主键，每个 OrderId 仅允许一份有效提单，并保存当前申报信息。tb_Order_BaseInfo 存一级 Status1Id、Status1i 和二级 Status2Id、Status2i，tb_OdrHy_Container 通过 OrderId 关联订单并独立维护 Status2Id、Status2i。查验、提柜、暂存、派送、签收和还柜全部合并到货柜。复查、改约、换车等变更前后值在同一事务追加到 tb_Order_TrackingInfo。

订单商业发票 tb_Order_Invoice 与订单一对一，OrderId 唯一，允许待确认订单暂缺，海运商品 tb_OdrHy_GoodsInfo。附件 tb_Order_ServiceAttn、费用 tb_Order_ServiceCost 以订单为归属，可细分到柜。海运订单列表 vw_Order_BaseInfoHy 一单一行，分柜后从货柜表查待办。海运单页采用两级状态标签，订单级按单计数，柜级按柜计数。

## 参考位置

- 详细设计 doc/md/OrderDesign.md 供参考提单、柜、作业明细、费用、附件及验收场景。
- 原图 D:/GAGD/LWXT/Document/需求资料/海运业务-清关.jpg 和 海运业务-清关派送.jpg。
- 旧系统 D:/OSOO/Code/AdvShip/Backend/AdvShip.Models/Order。
- 现有项目 src/LinkWin.Ent.Bzss/Base、FinsXs、FinsCg 及 web/LinkWinBzss。

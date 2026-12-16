# LinkWin 订单设计交接

订单表方案见同目录 OrderDesign.md。基础表名称已按用户提供的命名核对，订单表仍为设计稿。销售与采购均按产品服务报价。

## 当前模型

- tb_Base_Serv1Kind 为业务类型。tb_Base_Serv2Type 子类型、tb_Base_Serv3Name 产品、tb_Base_Serv4Item 基础服务均按 ServKindId 归属业务类型。子类型和产品平行。订单头存 ServKindId、ServTypeId、ServNameId。HY 和 LY 子类型必填。
- tb_Base_Services 通过 ServNameId、ServItemId、SortIndex 配置产品组成，查询视图 vw_Base_Services。产品组成固定，不建 tb_Order_Service。下单可用 ServicesService.ExpandAsync 校验，进度按实际作业汇总。清派含清关和派送，全程另含头程。附件与费用配置分别取 tb_Base_Serv4ItemAttn、tb_Base_Serv4ItemCost。
- 销售、采购报价明细均用 ServNameId 表示产品，ServTypeId 表示子类型。基础服务费用模板仅提示费用项目。费用按实际成交保存。建议已使用产品的组成锁定，调整组合新建产品，停售后仍可查历史组成。

## 海运集装箱流程

直到“正在清关”均按提单操作。从查验或直接放行开始按货柜独立操作。同票不同柜可以同时处于扣货、派送和待还柜等状态。订单与服务状态汇总进度，不能阻塞已放行柜先行派送。仅清关按是否我方约车分别在指令确认或预约完成时结束。清派还涉及暂存、签收、按需还柜，第三方分支可直接回传签收。

初版暂按一单多票、一票多柜设计。是否存在多票共柜尚未确认，会影响票柜关系及放行粒度。陆运默认“运输”产品、空运及散装船作业细节也需以实际需求为准。

## 参考位置

- 详细设计 doc/md/OrderDesign.md 供参考提单、柜、作业明细、费用、附件及验收场景。
- 原图 D:/GAGD/LWXT/Document/需求资料/海运业务-清关.jpg 和 海运业务-清关派送.jpg。
- 旧系统 D:/OSOO/Code/AdvShip/Backend/AdvShip.Models/Order。
- 现有项目 src/LinkWin.Ent.Bzss/Base、FinsXs、FinsCg 及 web/LinkWinBzss。

# 海运订单管理

## 启用

菜单入口为「订单管理 → 海运订单」。重复执行菜单脚本会复用已有目录，并将旧版一级海运菜单移入该目录。

- 发布 LinkWin.Api.Bzss 和 web/LinkWinBzss。页面路径为 /sea-orders，网关接口为 /bzss/api/sea-orders。侧栏及首页读取动态菜单，在 LinkWinBase 执行 [SeaOrdersMenu.sql](../sql/SeaOrdersMenu.sql)。现有 LinkWinBzss 订单表与视图直接使用，不执行 OrderSchema.sql。
- BZSS 有效会话可查询和处理海运委托。管理审批及待审批退回默认仅管理员可操作。可在 Bzss 配置 SeaOrders:Approvers 数组，追加审批用户 ID。资料审核是独立的作业操作。
- Bzss 连接需能只读查询同实例 LinkWinBase.dbo.tb_Auth_User 和 LinkWinFile.dbo.vw_File_FormFile。文件通过现有文件服务上传，存储桶必须可用。AppName 为 LinkWin，AreaName 为 bzss，OwnerKey 为 sea-order，OwnerId 为订单 ID。
- 启用客户、供应商、清关口岸和费用项目。HY 下子类型 JZX、XZC 与产品分别选择。仅清关产品包含 HYCG，清派产品同时包含 HYCG 和 HYPS。配置销售产品时确保基础服务启用且排序唯一。已有订单引用的产品保留组成，调整流程新建产品。含其他服务的组合暂不开放建单。

## 操作

1. 新增委托保存草稿。订单号为 HY 加创建请求的 UUID（无连字符）。可在详情补齐提单、发票、商品和柜清单。提交委托、确认、审批后才进入业务待办。退回委托可编辑重提。
2. 上传整票资料并提交审核。提单、箱单、发票、SCOC、Fasha 授权及产品资料清单供人工核对。可在 SeaOrders:RequiredDocuments 配置审核通过时强制校验的整票资料名称数组，与上传类型逐字对应。退回补件后重新提交。
3. 自办按 MASAR 获取时间加 24 小时显示提醒。Fasha 为人工登记，先上传整票报关单，再登记申报号和时间。外包只做清关时回到查验或放行，整段外包直接逐柜回传签收。
4. 首次柜操作前核对全部柜号。多柜同一通知可在查验或放行时追加目标柜。确认后清单锁定，其余柜转待处理。分柜后按柜办理，订单在全部柜终止后汇总完结。无柜散装船单独填写完结依据。
5. 仅清关在客户自提确认或我方完成预约时结束。清派提柜后可直接发车或先暂存。派送后可打印签收单。先按柜上传签收凭证，再登记签收人和还柜责任。需还柜的柜先上传还柜凭证，再登记实际还柜。退港独立记为异常终止。
6. 费用按实际发生手工登记，应收和应付按币种汇总，商业发票金额单独展示。申报、签收和还柜凭证的资料类型分别为报关单、签收凭证和还柜凭证。

## 验证

在 web/LinkWinBzss 运行 npm run build 和 npx playwright test sea.spec.mjs。没有 Playwright 内置 Chromium 时可在 PowerShell 设置 $env:PLAYWRIGHT_CHANNEL='msedge'。浏览器用例模拟接口，检查不同粒度的计数、筛选切换及单柜提交参数。业务验收场景见 [OrderHyUI.md](OrderHyUI.md)。

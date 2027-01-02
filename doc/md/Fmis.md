# 财务系统

- 前端在 web/LinkWinFmis 执行 `npm ci`、`npm run dev`，访问 http://127.0.0.1:6690 。Vite 将接口请求转至本机 6600 网关。
- 在仓库根目录执行 `dotnet run --project src/LinkWin.Api.Fmis`，服务监听 http://localhost:6605 。使用更新后的 Gateway 和 Base 服务。开发环境未显式配置时沿用同级 Bzss 项目的开发 SQL 实例、凭据和 JWT 签名配置，数据库切至 LinkWinFmis。
- 发布时配置 Db__Fmis、Jwt__SecretKey、Sso__BaseUrl 和前端 VITE_API_BASE_URL。签名配置需与 Base 和网关一致。跨域部署时同步配置网关允许来源，应用跳转地址按实际部署域名维护。
- 基础库需要 FMIS 应用和 FundAcctType、FundAprvType 两组选项。执行 [菜单和权限脚本](../sql/FmisAccountFund.sql)，在管理后台分配应用和查询、新增、编辑、删除功能。脚本不分配账号。
- 页面 /base/account-fund 调用 /fmis/api/base/account-fund。记录按选项 ItemCode、币种 Code、国家 Id 和有效用户 Id 保存。所有人员与外部付款审核方式均为必填。结算主体使用 LinkWinBase.dbo.tb_Basc_Company 中已启用且未删除的公司。状态 0 未启用时结算主体和开账日期可空，1 正常、2 冻结、3 停用、4 销户时两项必填。新增使用开账余额初始化计算和流水余额，普通编辑不更新余额和最后流水日期。
- 金额按 decimal(20,2) 保存，JSON 使用十进制字符串。OpenDate 和 LastReconcileDate 使用 YYYY-MM-DD。修改时在请求体中传 rowVer，删除时通过查询参数传 URL 编码后的 rowVer。版本冲突返回 409，刷新后重新操作。
- 资金账户表为 `LinkWinFmis.dbo.tb_Base_AccountFund`。旧版 tb_Bzss_AccountFund 先执行 [首次表名迁移](../sql/FmisAccountFundRename.sql)。从 tb_Fins_FundAccount 或旧版 Bzss 路由升级时，停止旧版 FMIS，在财务库执行 [资金账户及路由迁移](../sql/FmisAccountFundBase.sql)，再核对 [资金账户结构脚本](../sql/FmisAccountFundSchema.sql)，再运行菜单和语言脚本。更新 API 与前端时需同步切换。
- 执行 `npm run check` 和 `npm run test:e2e`。未安装 Playwright Chromium 时可将 PLAYWRIGHT_CHANNEL 设为 msedge。

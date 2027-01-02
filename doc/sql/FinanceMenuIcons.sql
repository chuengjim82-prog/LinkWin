-- 在财务各菜单初始化后执行。仅替换旧版默认图标，保留管理员自选图标。
USE LinkWinBase;
SET XACT_ABORT ON;
BEGIN TRAN;
DECLARE @icons TABLE(MenuCode varchar(50) PRIMARY KEY,IconName varchar(50));
INSERT @icons VALUES
    ('fmis.base','DatabaseOutlined'),
    ('fmis.fins','DashboardOutlined'),
    ('fmis.recs','ImportOutlined'),
    ('fmis.pays','ExportOutlined'),
    ('fmis.fund','WalletOutlined'),
    ('fmis.bank','TransactionOutlined'),
    ('fmis.report','BarChartOutlined'),
    ('fmis.company','SettingOutlined'),
    ('fmis.party-info','TeamOutlined'),
    ('fmis.fund-item','TagsOutlined'),
    ('fmis.exchange-rate','LineChartOutlined'),
    ('fmis.fund-journal','BookOutlined'),
    ('fmis.fund-transfer','SwapOutlined'),
    ('fmis.fund-exchange','MoneyCollectOutlined'),
    ('fmis.fund-other','DollarOutlined'),
    ('fmis.fund-inventory','CalculatorOutlined'),
    ('fmis.pays-payable','FileTextOutlined'),
    ('fmis.pays-supplierstatement','ReconciliationOutlined'),
    ('fmis.pays-payment','CreditCardOutlined'),
    ('fmis.pays-paywriteoff','FileDoneOutlined'),
    ('fmis.pays-supplierledger','SolutionOutlined'),
    ('fmis.pays-employeeadvance','IdcardOutlined'),
    ('fmis.recs-receivable','FileTextOutlined'),
    ('fmis.recs-customerstatement','ReconciliationOutlined'),
    ('fmis.recs-receipt','AccountBookOutlined'),
    ('fmis.recs-recwriteoff','FileDoneOutlined'),
    ('fmis.recs-customerledger','SolutionOutlined'),
    ('fmis.bank-transaction','OrderedListOutlined'),
    ('fmis.bank-reconcile','CheckSquareOutlined'),
    ('fmis.bank-adjustment','SlidersOutlined'),
    ('fmis.report-arbalance','FundProjectionScreenOutlined'),
    ('fmis.report-apbalance','FundViewOutlined'),
    ('fmis.report-arage','ClockCircleOutlined'),
    ('fmis.report-apage','HistoryOutlined'),
    ('fmis.report-cashflow','StockOutlined'),
    ('fmis.report-daily','CalendarOutlined'),
    ('fmis.report-margin','RiseOutlined'),
    ('fmis.report-outlay','PieChartOutlined'),
    ('fmis.fins-desk','AlertOutlined');
UPDATE m SET IconName=i.IconName
FROM dbo.tb_Auth_AppsMenu m
JOIN dbo.tb_Auth_AppsInfo a ON a.Id=m.AppsId AND a.AppsCode='FMIS' AND a.IsDeleted=0
JOIN @icons i ON i.MenuCode=m.MenuCode
WHERE m.IsDeleted=0 AND ISNULL(m.IconName,'') IN ('','AppstoreOutlined','ProfileOutlined','BankOutlined');
SELECT @@ROWCOUNT AS Updated;
COMMIT;

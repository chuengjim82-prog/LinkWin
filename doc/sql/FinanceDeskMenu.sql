-- 仅配置财务菜单、资源和功能，不授予角色。
SET XACT_ABORT ON;
SET NOCOUNT ON;
BEGIN TRAN;
USE LinkWinBase;
DECLARE @lock int;
EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',@LockMode='Exclusive',
    @LockOwner='Transaction',@LockTimeout=10000;
IF @lock<0 THROW 51501,'Language configuration busy',1;

DECLARE @app int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='FMIS' AND IsDeleted=0),
    @en int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0),
    @ar int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0),
    @uid int,@nic nvarchar(50),@now datetime=SYSUTCDATETIME();
SELECT TOP(1) @uid=Id,@nic=NickName FROM dbo.tb_Auth_User
WHERE IsAdmin=1 AND IsActived=1 AND IsDeleted=0 ORDER BY Id;
DECLARE @parent int;
IF @app IS NULL OR @uid IS NULL OR @en IS NULL OR @ar IS NULL
    THROW 51502,'Missing FMIS application, admin or languages',1;


DECLARE @seed TABLE(Seq int PRIMARY KEY,Area varchar(50),Code varchar(50),SortIndex int,
    Zh nvarchar(100),En nvarchar(150),Ar nvarchar(150),ParentSeq int,Route varchar(100),RowId int,TextId int);
INSERT @seed(Seq,Area,Code,SortIndex,Zh,En,Ar,ParentSeq,Route) VALUES
(1,'Auth.AppsMenu','fmis.pays',15,N'应付管理',N'Payables',N'الذمم الدائنة',NULL,NULL),
(2,'Auth.CrudInfo','pays-payable.view',1,N'查询应付单',N'View Payable items',N'عرض المستحقات',NULL,NULL),
(3,'Auth.AppsMenu','fmis.pays-payable',1,N'应付单',N'Payable items',N'المستحقات',1,'/pays/payable'),
(4,'Auth.CrudInfo','pays-supplierstatement.view',2,N'查询供应商对账',N'View Supplier statements',N'عرض كشوف الموردين',NULL,NULL),
(5,'Auth.CrudInfo','pays-supplierstatement.statementap',1,N'新增供应商对账',N'New statement',N'كشف جديد',4,NULL),
(6,'Auth.CrudInfo','pays-supplierstatement.replyap',1,N'确认供应商反馈',N'Record reply',N'تأكيد الرد',4,NULL),
(7,'Auth.AppsMenu','fmis.pays-supplierstatement',2,N'供应商对账',N'Supplier statements',N'كشوف الموردين',1,'/pays/supplier-statement'),
(8,'Auth.CrudInfo','pays-payment.view',3,N'查询付款管理',N'View Payments',N'عرض المدفوعات',NULL,NULL),
(9,'Auth.CrudInfo','pays-payment.payrequest',1,N'申请付款',N'Request payment',N'طلب الدفع',8,NULL),
(10,'Auth.CrudInfo','pays-payment.prepay',1,N'申请预付',N'Request advance',N'طلب دفعة مقدمة',8,NULL),
(11,'Auth.CrudInfo','pays-payment.approve',1,N'审批并冻结',N'Approve and reserve',N'اعتماد وحجز',8,NULL),
(12,'Auth.CrudInfo','pays-payment.release',1,N'释放冻结',N'Release reserve',N'إلغاء الحجز',8,NULL),
(13,'Auth.CrudInfo','pays-payment.pay',1,N'登记实付',N'Record payment',N'تسجيل الدفع',8,NULL),
(14,'Auth.CrudInfo','pays-payment.return',1,N'取消申请',N'Cancel request',N'إلغاء الطلب',8,NULL),
(15,'Auth.AppsMenu','fmis.pays-payment',3,N'付款管理',N'Payments',N'المدفوعات',1,'/pays/payment'),
(16,'Auth.CrudInfo','pays-paywriteoff.view',4,N'查询应付核销',N'View Payment allocations',N'عرض تسوية المدفوعات',NULL,NULL),
(17,'Auth.CrudInfo','pays-paywriteoff.payapply',1,N'付款核销',N'Allocate payment',N'تسوية دفع',16,NULL),
(18,'Auth.CrudInfo','pays-paywriteoff.offset',1,N'往来互抵',N'Offset',N'مقاصة',16,NULL),
(19,'Auth.CrudInfo','pays-paywriteoff.undo',1,N'撤销核销',N'Reverse allocation',N'إلغاء التسوية',16,NULL),
(20,'Auth.AppsMenu','fmis.pays-paywriteoff',4,N'应付核销',N'Payment allocations',N'تسوية المدفوعات',1,'/pays/pay-write-off'),
(21,'Auth.CrudInfo','pays-supplierledger.view',5,N'查询供应商往来账',N'View Supplier ledger',N'عرض حساب المورد',NULL,NULL),
(22,'Auth.AppsMenu','fmis.pays-supplierledger',5,N'供应商往来账',N'Supplier ledger',N'حساب المورد',1,'/pays/supplier-ledger'),
(23,'Auth.CrudInfo','pays-employeeadvance.view',6,N'查询员工垫付及报销',N'View Staff advances',N'عرض سلف الموظفين',NULL,NULL),
(24,'Auth.CrudInfo','pays-employeeadvance.advance',1,N'核实员工垫付',N'Verify advance',N'تأكيد السلفة',23,NULL),
(25,'Auth.AppsMenu','fmis.pays-employeeadvance',6,N'员工垫付及报销',N'Staff advances',N'سلف الموظفين',1,'/pays/employee-advance'),
(26,'Auth.AppsMenu','fmis.recs',10,N'应收管理',N'Receivables',N'الذمم المدينة',NULL,NULL),
(27,'Auth.CrudInfo','recs-receivable.view',1,N'查询应收单',N'View Receivable items',N'عرض الفواتير المستحقة',NULL,NULL),
(28,'Auth.AppsMenu','fmis.recs-receivable',1,N'应收单',N'Receivable items',N'الفواتير المستحقة',26,'/recs/receivable'),
(29,'Auth.CrudInfo','recs-customerstatement.view',2,N'查询客户对账',N'View Customer statements',N'عرض كشوف العملاء',NULL,NULL),
(30,'Auth.CrudInfo','recs-customerstatement.statementar',1,N'新增客户对账',N'New statement',N'كشف جديد',29,NULL),
(31,'Auth.CrudInfo','recs-customerstatement.replyar',1,N'确认客户反馈',N'Record reply',N'تأكيد الرد',29,NULL),
(32,'Auth.AppsMenu','fmis.recs-customerstatement',2,N'客户对账',N'Customer statements',N'كشوف العملاء',26,'/recs/customer-statement'),
(33,'Auth.CrudInfo','recs-receipt.view',3,N'查询收款管理',N'View Receipts',N'عرض المقبوضات',NULL,NULL),
(34,'Auth.CrudInfo','recs-receipt.receive',1,N'登记收款',N'Record receipt',N'تسجيل القبض',33,NULL),
(35,'Auth.CrudInfo','recs-receipt.claim',1,N'认领收款',N'Claim receipt',N'تحديد العميل',33,NULL),
(36,'Auth.AppsMenu','fmis.recs-receipt',3,N'收款管理',N'Receipts',N'المقبوضات',26,'/recs/receipt'),
(37,'Auth.CrudInfo','recs-recwriteoff.view',4,N'查询应收核销',N'View Receipt allocations',N'عرض تسوية المقبوضات',NULL,NULL),
(38,'Auth.CrudInfo','recs-recwriteoff.receiveapply',1,N'收款核销',N'Allocate receipt',N'تسوية قبض',37,NULL),
(39,'Auth.CrudInfo','recs-recwriteoff.offset',1,N'往来互抵',N'Offset',N'مقاصة',37,NULL),
(40,'Auth.CrudInfo','recs-recwriteoff.undo',1,N'撤销核销',N'Reverse allocation',N'إلغاء التسوية',37,NULL),
(41,'Auth.AppsMenu','fmis.recs-recwriteoff',4,N'应收核销',N'Receipt allocations',N'تسوية المقبوضات',26,'/recs/rec-write-off'),
(42,'Auth.CrudInfo','recs-customerledger.view',5,N'查询客户往来账',N'View Customer ledger',N'عرض حساب العميل',NULL,NULL),
(43,'Auth.AppsMenu','fmis.recs-customerledger',5,N'客户往来账',N'Customer ledger',N'حساب العميل',26,'/recs/customer-ledger'),
(44,'Auth.AppsMenu','fmis.bank',30,N'流水管理',N'Banking',N'البنك',NULL,NULL),
(45,'Auth.CrudInfo','bank-transaction.view',1,N'查询银行流水',N'View Bank transactions',N'عرض حركات البنك',NULL,NULL),
(46,'Auth.CrudInfo','bank-transaction.import',1,N'导入流水',N'Import',N'استيراد',45,NULL),
(47,'Auth.CrudInfo','bank-transaction.verifybank',1,N'核实无编号流水',N'Verify entry',N'تأكيد الحركة',45,NULL),
(48,'Auth.AppsMenu','fmis.bank-transaction',1,N'银行流水',N'Bank transactions',N'حركات البنك',44,'/bank/transaction'),
(49,'Auth.CrudInfo','bank-reconcile.view',2,N'查询流水勾对',N'View Bank matching',N'عرض المطابقة البنكية',NULL,NULL),
(50,'Auth.CrudInfo','bank-reconcile.match',1,N'勾对',N'Match',N'مطابقة',49,NULL),
(51,'Auth.CrudInfo','bank-reconcile.unmatch',1,N'取消勾对',N'Unmatch',N'إلغاء المطابقة',49,NULL),
(52,'Auth.AppsMenu','fmis.bank-reconcile',2,N'流水勾对',N'Bank matching',N'المطابقة البنكية',44,'/bank/reconcile'),
(53,'Auth.CrudInfo','bank-adjustment.view',3,N'查询余额调节表',N'View Balance reconciliation',N'عرض تسوية الأرصدة',NULL,NULL),
(54,'Auth.AppsMenu','fmis.bank-adjustment',3,N'余额调节表',N'Balance reconciliation',N'تسوية الأرصدة',44,'/bank/adjustment'),
(55,'Auth.AppsMenu','fmis.report',40,N'财务报表',N'Reports',N'التقارير',NULL,NULL),
(56,'Auth.CrudInfo','report-arbalance.view',1,N'查询应收余额表',N'View AR balances',N'عرض أرصدة العملاء',NULL,NULL),
(57,'Auth.AppsMenu','fmis.report-arbalance',1,N'应收余额表',N'AR balances',N'أرصدة العملاء',55,'/report/ar-balance'),
(58,'Auth.CrudInfo','report-apbalance.view',2,N'查询应付余额表',N'View AP balances',N'عرض أرصدة الموردين',NULL,NULL),
(59,'Auth.AppsMenu','fmis.report-apbalance',2,N'应付余额表',N'AP balances',N'أرصدة الموردين',55,'/report/ap-balance'),
(60,'Auth.CrudInfo','report-arage.view',3,N'查询应收账龄表',N'View AR aging',N'عرض أعمار الديون المدينة',NULL,NULL),
(61,'Auth.AppsMenu','fmis.report-arage',3,N'应收账龄表',N'AR aging',N'أعمار الديون المدينة',55,'/report/ar-age'),
(62,'Auth.CrudInfo','report-apage.view',4,N'查询应付账龄表',N'View AP aging',N'عرض أعمار الديون الدائنة',NULL,NULL),
(63,'Auth.AppsMenu','fmis.report-apage',4,N'应付账龄表',N'AP aging',N'أعمار الديون الدائنة',55,'/report/ap-age'),
(64,'Auth.CrudInfo','report-cashflow.view',5,N'查询资金收支表',N'View Cash movement',N'عرض حركة الأموال',NULL,NULL),
(65,'Auth.AppsMenu','fmis.report-cashflow',5,N'资金收支表',N'Cash movement',N'حركة الأموال',55,'/report/cash-flow'),
(66,'Auth.CrudInfo','report-daily.view',6,N'查询资金日报表',N'View Daily cash',N'عرض يومية الأموال',NULL,NULL),
(67,'Auth.AppsMenu','fmis.report-daily',6,N'资金日报表',N'Daily cash',N'يومية الأموال',55,'/report/daily'),
(68,'Auth.CrudInfo','report-margin.view',7,N'查询订单毛利表',N'View Order margin',N'عرض هامش الطلب',NULL,NULL),
(69,'Auth.AppsMenu','fmis.report-margin',7,N'订单毛利表',N'Order margin',N'هامش الطلب',55,'/report/margin'),
(70,'Auth.CrudInfo','report-outlay.view',8,N'查询代缴资金占用表',N'View Unrecovered outlays',N'عرض المدفوعات بالنيابة',NULL,NULL),
(71,'Auth.AppsMenu','fmis.report-outlay',8,N'代缴资金占用表',N'Unrecovered outlays',N'المدفوعات بالنيابة',55,'/report/outlay'),
(72,'Auth.AppsMenu','fmis.fins',5,N'工作台',N'Workspace',N'لوحة العمل',NULL,NULL),
(73,'Auth.CrudInfo','fins-desk.view',1,N'查询异常跟进',N'View exception follow-up',N'عرض متابعة الاستثناءات',NULL,NULL),
(74,'Auth.AppsMenu','fmis.fins-desk',1,N'异常跟进',N'Exception follow-up',N'متابعة الاستثناءات',72,'/fins/desk'),
(75,'Auth.CrudInfo','recs-receipt.customerrefund',3,N'申请客户退款',N'Request customer refund',N'طلب رد مبلغ للعميل',33,NULL),
(76,'Auth.CrudInfo','recs-receipt.supplierrefund',4,N'登记供应商退款',N'Record supplier refund',N'تسجيل استرداد من المورد',33,NULL),
(77,'Auth.CrudInfo','fins-desk.followup',1,N'记录异常跟进',N'Record follow-up',N'تسجيل المتابعة',73,NULL);
DECLARE @seq int=1,@area int,@code varchar(50),@sort int,@zh nvarchar(100),@id int,@text int,
    @view int,@route varchar(100),@crud bit;
WHILE @seq<=77
BEGIN
    SELECT @area=NULL,@id=NULL,@text=NULL,@view=NULL;
    SELECT @code=s.Code,@sort=s.SortIndex,@zh=s.Zh,@area=a.Id,@parent=ISNULL(p.RowId,0),@route=s.Route,
        @crud=IIF(s.Area='Auth.CrudInfo',1,0)
    FROM @seed s LEFT JOIN @seed p ON p.Seq=s.ParentSeq
    JOIN dbo.tb_Basc_LangArea a ON a.AppsId=0 AND a.AreaType=3 AND a.AreaCode=s.Area AND a.IsDeleted=0
    WHERE s.Seq=@seq;
    IF @route IS NOT NULL
        SELECT @view=RowId FROM @seed WHERE Code=SUBSTRING(@code,6,45)+'.view';
    IF @route IS NOT NULL AND @view IS NULL THROW 51507,'Missing menu binding',1;
    IF @area IS NULL THROW 51504,'Missing shared data language area',1;
    IF @crud=1
        SELECT @id=Id,@text=NameLtId FROM dbo.tb_Auth_CrudInfo WITH(UPDLOCK,HOLDLOCK)
        WHERE AppsId=@app AND CrudCode=@code AND IsDeleted=0;
    ELSE
        SELECT @id=Id,@text=NameLtId FROM dbo.tb_Auth_AppsMenu WITH(UPDLOCK,HOLDLOCK)
        WHERE AppsId=@app AND MenuCode=@code AND IsDeleted=0;
    IF @id IS NULL
    BEGIN
        INSERT dbo.tb_Basc_LangItem(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
        VALUES(@area,CONCAT('Pending.',NEWID()),@code,@zh,@sort,0,@uid,@nic,@now);
        SET @text=SCOPE_IDENTITY();
        IF @crud=1
            INSERT dbo.tb_Auth_CrudInfo(AppsId,ParentId,CrudCode,NameLtId,NameLtCn,CrudType,DataInfoId,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
            VALUES(@app,@parent,@code,@text,@zh,IIF(@parent=0,2,3),0,@sort,0,@uid,@nic,@now);
        ELSE
            INSERT dbo.tb_Auth_AppsMenu(AppsId,ParentId,CrudInfoId,MenuCode,NameLtId,NameLtCn,MenuType,IconName,RoutePath,
                SortIndex,IsHided,AllowAny,IsDeleted,CreatorId,CreatorNic,CreateTime)
            VALUES(@app,@parent,@view,@code,@text,@zh,
                IIF(@parent=0,'dir','menu'),IIF(@parent=0,'AppstoreOutlined','BankOutlined'),
                IIF(@parent=0,NULL,@route),@sort,0,IIF(@parent=0,1,0),0,@uid,@nic,@now);
        SET @id=SCOPE_IDENTITY();
        UPDATE dbo.tb_Basc_LangItem SET TextCode=CONCAT('Name.',@id) WHERE Id=@text;
    END;
    IF NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangItem WHERE Id=@text AND AreaId=@area AND IsDeleted=0)
        THROW 51505,'Unexpected language reference',1;


    UPDATE @seed SET RowId=@id,TextId=@text WHERE Seq=@seq;
    SET @seq+=1;
END;


DECLARE @api TABLE(Seq int,Verb varchar(8),Act varchar(32),ApiPath varchar(100));
INSERT @api VALUES
(2,'GET','query','/api/pays/payable'),
(4,'GET','query','/api/pays/supplier-statement'),
(4,'GET','query','/api/pays/supplier-statement/choices'),
(5,'POST','statementap','/api/pays/supplier-statement/statementap'),
(6,'POST','replyap','/api/pays/supplier-statement/replyap'),
(8,'GET','query','/api/pays/payment'),
(8,'GET','query','/api/pays/payment/choices'),
(9,'POST','payrequest','/api/pays/payment/payrequest'),
(10,'POST','prepay','/api/pays/payment/prepay'),
(11,'POST','approve','/api/pays/payment/approve'),
(12,'POST','release','/api/pays/payment/release'),
(13,'POST','pay','/api/pays/payment/pay'),
(14,'POST','return','/api/pays/payment/return'),
(16,'GET','query','/api/pays/pay-write-off'),
(16,'GET','query','/api/pays/pay-write-off/choices'),
(17,'POST','payapply','/api/pays/pay-write-off/payapply'),
(18,'POST','offset','/api/pays/pay-write-off/offset'),
(19,'POST','undo','/api/pays/pay-write-off/undo'),
(21,'GET','query','/api/pays/supplier-ledger'),
(23,'GET','query','/api/pays/employee-advance'),
(23,'GET','query','/api/pays/employee-advance/choices'),
(24,'POST','advance','/api/pays/employee-advance/advance'),
(27,'GET','query','/api/recs/receivable'),
(29,'GET','query','/api/recs/customer-statement'),
(29,'GET','query','/api/recs/customer-statement/choices'),
(30,'POST','statementar','/api/recs/customer-statement/statementar'),
(31,'POST','replyar','/api/recs/customer-statement/replyar'),
(33,'GET','query','/api/recs/receipt'),
(33,'GET','query','/api/recs/receipt/choices'),
(34,'POST','receive','/api/recs/receipt/receive'),
(35,'POST','claim','/api/recs/receipt/claim'),
(37,'GET','query','/api/recs/rec-write-off'),
(37,'GET','query','/api/recs/rec-write-off/choices'),
(38,'POST','receiveapply','/api/recs/rec-write-off/receiveapply'),
(39,'POST','offset','/api/recs/rec-write-off/offset'),
(40,'POST','undo','/api/recs/rec-write-off/undo'),
(42,'GET','query','/api/recs/customer-ledger'),
(45,'GET','query','/api/bank/transaction'),
(45,'GET','query','/api/bank/transaction/choices'),
(46,'POST','import','/api/bank/transaction/import'),
(47,'POST','verifybank','/api/bank/transaction/verifybank'),
(49,'GET','query','/api/bank/reconcile'),
(49,'GET','query','/api/bank/reconcile/choices'),
(50,'POST','match','/api/bank/reconcile/match'),
(51,'POST','unmatch','/api/bank/reconcile/unmatch'),
(53,'GET','query','/api/bank/adjustment'),
(56,'GET','query','/api/report/ar-balance'),
(58,'GET','query','/api/report/ap-balance'),
(60,'GET','query','/api/report/ar-age'),
(62,'GET','query','/api/report/ap-age'),
(64,'GET','query','/api/report/cash-flow'),
(66,'GET','query','/api/report/daily'),
(68,'GET','query','/api/report/margin'),
(70,'GET','query','/api/report/outlay'),
(73,'GET','query','/api/fins/desk'),
(77,'POST','followup','/api/fins/desk/follow-up');
DECLARE @page int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=@app AND AreaType=1 AND AreaCode='Page.FinanceData' AND IsDeleted=0);
IF EXISTS(SELECT 1 FROM @api r JOIN @seed s ON s.Seq=r.Seq
    JOIN dbo.tb_Auth_CrudItem i ON i.Method=r.Verb AND i.ApiPath=r.ApiPath AND i.IsDeleted=0
    JOIN dbo.tb_Auth_CrudInfo f ON f.Id=i.CrudInfoId AND f.AppsId=@app AND f.IsDeleted=0
    WHERE f.Id<>s.RowId OR i.[Action]<>r.Act)
    THROW 51508,'Conflicting FinanceData API permissions',1;
INSERT dbo.tb_Auth_CrudItem(ParentId,CrudInfoId,Method,[Action],ApiPath,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT 0,s.RowId,r.Verb,r.Act,r.ApiPath,0,@uid,@nic,@now FROM @api r JOIN @seed s ON s.Seq=r.Seq
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudItem i WHERE i.CrudInfoId=s.RowId
    AND i.Method=r.Verb AND i.ApiPath=r.ApiPath AND i.IsDeleted=0);

DECLARE @labels TABLE(Code varchar(50) PRIMARY KEY,Zh nvarchar(150),En nvarchar(200),Ar nvarchar(200));
INSERT @labels VALUES
('Fieldcompany',N'公司',N'Company',N'الشركة'),
('party',N'往来方',N'Counterparty',N'الطرف'),
('id',N'编号',N'ID',N'الرقم'),
('orderNo',N'订单号',N'Order',N'الطلب'),
('fee',N'项目',N'Fee',N'البند'),
('dueDate',N'到期日',N'Due',N'الاستحقاق'),
('statementId',N'对账单号',N'Statement',N'الكشف'),
('billItemId',N'往来明细号',N'Bill line',N'بند المستحق'),
('confirmed',N'已确认',N'Confirmed',N'مؤكد'),
('disputed',N'争议',N'Disputed',N'متنازع عليه'),
('paid',N'已付',N'Paid',N'مدفوع'),
('frozen',N'冻结金额',N'Reserved',N'المحجوز'),
('freezeIds',N'冻结号 / 余额',N'Reserve ID / balance',N'رقم الحجز والرصيد'),
('status',N'状态',N'Status',N'الحالة'),
('allocationId',N'核销单号',N'Allocation',N'التسوية'),
('reimbursement',N'报销单号',N'Reimbursement',N'التعويض'),
('externalId',N'交易号',N'Transaction ID',N'رقم الحركة'),
('unmatched',N'未勾对',N'Unmatched',N'غير مطابق'),
('Fieldreview',N'核实状态',N'Verification',N'التحقق'),
('bankId',N'银行流水号',N'Bank entry',N'القيد البنكي'),
('journalId',N'日记账号',N'Journal entry',N'رقم القيد'),
('matchId',N'勾对单号',N'Match ID',N'رقم المطابقة'),
('bankBalance',N'流水余额',N'Bank balance',N'الرصيد البنكي'),
('difference',N'差额',N'Difference',N'الفرق'),
('internalOpen',N'内部未达',N'Pending internal',N'داخلي معلق'),
('externalOpen',N'外部未达',N'Pending bank',N'بنكي معلق'),
('applied',N'已核销',N'Allocated',N'المسوّى'),
('overdue',N'逾期天数',N'Days overdue',N'أيام التأخير'),
('revenue',N'确认应收',N'Receivables',N'المستحقات'),
('costs',N'确认应付',N'Payables',N'المدفوعات'),
('Fieldmargin',N'原币毛利',N'Margin',N'الهامش'),
('recovered',N'已收回',N'Recovered',N'مسترد'),
('pendingCount',N'付款中费用数',N'Pending fees',N'رسوم معلقة'),
('Unbound',N'待绑定公司',N'Choose company',N'اختر الشركة'),
('Pending',N'待审批',N'Pending',N'بانتظار الموافقة'),
('Active',N'有效',N'Active',N'نشط'),
('Review',N'待核实',N'Review',N'للمراجعة'),
('Reversed',N'已撤销',N'Reversed',N'ملغى'),
('Reserved',N'已冻结',N'Reserved',N'محجوز'),
('Complete',N'已完成',N'Completed',N'مكتمل'),
('Cancelled',N'已取消',N'Cancelled',N'ملغى'),
('refId',N'单据号',N'Reference',N'المرجع'),
('receivedValue',N'另一端金额',N'Counter amount',N'المبلغ المقابل'),
('sourceLine',N'应收明细号',N'AR line',N'بند المدين'),
('payLine',N'应付明细号',N'AP line',N'بند الدائن'),
('payNo',N'付款单号',N'Payment order',N'أمر الدفع'),
('reserveNo',N'冻结号',N'Reserve ID',N'رقم الحجز'),
('recNo',N'实收编号',N'Receipt ID',N'رقم القبض'),
('paidNo',N'实付编号',N'Payment ID',N'رقم الدفع'),
('orderId',N'订单编号',N'Order ID',N'رقم الطلب'),
('lines',N'明细',N'Lines',N'البنود'),
('addLine',N'添加一行',N'Add line',N'إضافة بند'),
('remove',N'移除',N'Remove',N'إزالة'),
('bankRows',N'流水文件',N'Statement file',N'ملف الحركات'),
('invalidFile',N'请核对流水列名、日期及金额',N'Check headers, dates and amounts',N'راجع الأعمدة والتاريخ والمبلغ'),
('statementLine',N'对账明细号',N'Statement line',N'بند الكشف'),
('paidAmount',N'核销金额',N'Applied amount',N'المبلغ المخصص'),
('replyAmount',N'累计确认金额',N'Confirmed total',N'إجمالي التأكيد'),
('Reimburse',N'员工报销',N'Reimbursement',N'تعويض'),
('Cost',N'业务费用',N'Order cost',N'مصروف الطلب'),
('AR',N'应收',N'Receivable',N'مدين'),
('AP',N'应付',N'Payable',N'دائن'),
('ReceiptEntry',N'实收',N'Receipt',N'قبض'),
('PaymentEntry',N'实付',N'Payment',N'دفع'),
('PayRequest',N'申请付款',N'Request payment',N'طلب الدفع'),
('Prepay',N'申请预付',N'Request advance',N'طلب دفعة مقدمة'),
('Approve',N'审批并冻结',N'Approve and reserve',N'اعتماد وحجز'),
('Release',N'释放冻结',N'Release reserve',N'إلغاء الحجز'),
('Pay',N'登记实付',N'Record payment',N'تسجيل الدفع'),
('Return',N'取消申请',N'Cancel request',N'إلغاء الطلب'),
('FieldAdvance',N'核实员工垫付',N'Verify advance',N'تأكيد السلفة'),
('Receive',N'登记收款',N'Record receipt',N'تسجيل القبض'),
('CustomerRefund',N'客户退款申请',N'Customer refund request',N'طلب رد مبلغ للعميل'),
('SupplierRefund',N'供应商退款',N'Supplier refund',N'استرداد من المورد'),
('Claim',N'认领收款',N'Claim receipt',N'تحديد العميل'),
('ReceiveApply',N'收款核销',N'Allocate receipt',N'تسوية قبض'),
('PayApply',N'付款核销',N'Allocate payment',N'تسوية دفع'),
('Undo',N'撤销核销',N'Reverse allocation',N'إلغاء التسوية'),
('Offset',N'往来互抵',N'Offset',N'مقاصة'),
('StatementAR',N'新增客户对账',N'New statement',N'كشف جديد'),
('StatementAP',N'新增供应商对账',N'New statement',N'كشف جديد'),
('ReplyAR',N'确认客户反馈',N'Record reply',N'تأكيد الرد'),
('ReplyAP',N'确认供应商反馈',N'Record reply',N'تأكيد الرد'),
('Import',N'导入流水',N'Import',N'استيراد'),
('VerifyBank',N'核实无编号流水',N'Verify entry',N'تأكيد الحركة'),
('Match',N'勾对',N'Match',N'مطابقة'),
('Unmatch',N'取消勾对',N'Unmatch',N'إلغاء المطابقة'),
('Payable',N'应付单',N'Payable items',N'المستحقات'),
('SupplierStatement',N'供应商对账',N'Supplier statements',N'كشوف الموردين'),
('Payment',N'付款管理',N'Payments',N'المدفوعات'),
('PayWriteOff',N'应付核销',N'Payment allocations',N'تسوية المدفوعات'),
('SupplierLedger',N'供应商往来账',N'Supplier ledger',N'حساب المورد'),
('EmployeeAdvance',N'员工垫付及报销',N'Staff advances',N'سلف الموظفين'),
('Receivable',N'应收单',N'Receivable items',N'الفواتير المستحقة'),
('CustomerStatement',N'客户对账',N'Customer statements',N'كشوف العملاء'),
('Receipt',N'收款管理',N'Receipts',N'المقبوضات'),
('RecWriteOff',N'应收核销',N'Receipt allocations',N'تسوية المقبوضات'),
('CustomerLedger',N'客户往来账',N'Customer ledger',N'حساب العميل'),
('Transaction',N'银行流水',N'Bank transactions',N'حركات البنك'),
('Reconcile',N'流水勾对',N'Bank matching',N'المطابقة البنكية'),
('Adjustment',N'余额调节表',N'Balance reconciliation',N'تسوية الأرصدة'),
('ArBalance',N'应收余额表',N'AR balances',N'أرصدة العملاء'),
('ApBalance',N'应付余额表',N'AP balances',N'أرصدة الموردين'),
('ArAge',N'应收账龄表',N'AR aging',N'أعمار الديون المدينة'),
('ApAge',N'应付账龄表',N'AP aging',N'أعمار الديون الدائنة'),
('CashFlow',N'资金收支表',N'Cash movement',N'حركة الأموال'),
('Daily',N'资金日报表',N'Daily cash',N'يومية الأموال'),
('Margin',N'订单毛利表',N'Order margin',N'هامش الطلب'),
('Outlay',N'代缴资金占用表',N'Unrecovered outlays',N'المدفوعات بالنيابة'),
('Desk',N'异常跟进',N'Exception follow-up',N'متابعة الاستثناءات'),
('openIssues',N'待跟进',N'Open issues',N'بانتظار المتابعة'),
('issueHistory',N'跟进记录',N'Follow-up history',N'سجل المتابعة'),
('issueReason',N'异常原因',N'Reason',N'سبب الاستثناء'),
('followUp',N'跟进',N'Follow up',N'متابعة'),
('issueNote',N'跟进内容',N'Follow-up note',N'ملاحظات المتابعة'),
('lastNote',N'最近跟进',N'Latest note',N'آخر متابعة'),
('handledBy',N'跟进人',N'Handled by',N'المتابع'),
('handledAt',N'跟进时间',N'Recorded at',N'وقت المتابعة'),
('issueUnbound',N'订单未绑定结算公司',N'No settlement company assigned',N'لم يتم ربط الطلب بشركة تسوية'),
('issueReview',N'业务已付金额大于财务已核销金额',N'Business payment exceeds allocated amount',N'المدفوع أكبر من المبلغ المسوّى'),
('followHint',N'记录跟进不会修改账款。原始数据修正后，异常自动移出待跟进列表。',N'Notes do not change balances. Correct the source data to clear the issue.',N'لا تؤثر الملاحظات على الأرصدة. يختفي الاستثناء بعد تصحيح البيانات.');
INSERT dbo.tb_Basc_LangItem(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT @page,l.Code,l.Code,l.Zh,0,0,@uid,@nic,@now FROM @labels l
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangItem t WHERE t.AreaId=@page AND t.TextCode=l.Code AND t.IsDeleted=0);

DECLARE @backend int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=@app AND AreaType=2
    AND AreaCode='Base.FinanceData' AND IsDeleted=0);
IF @backend IS NULL THROW 51509,'Missing backend language area',1;
DECLARE @errors TABLE(Code varchar(50) PRIMARY KEY,Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250));
INSERT @errors VALUES
('IssueChanged',N'异常状态或权限已变化，请刷新列表',N'Issue or access changed. Refresh the list.',N'تغيرت الحالة أو الصلاحية. حدّث القائمة.'),
('OperationFailed',N'操作未入账，请核对来源、金额、权限或重复记录（{0}）',N'Not posted. Check source, amount, permissions and duplicates ({0})',N'تعذر الترحيل، راجع المرجع والمبلغ والصلاحيات ({0})');
INSERT dbo.tb_Basc_LangItem(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT @backend,l.Code,l.Code,l.Zh,0,0,@uid,@nic,@now FROM @errors l
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangItem WHERE AreaId=@backend AND TextCode=l.Code AND IsDeleted=0);

WITH names AS (
    SELECT t.Id TextId,l.En,l.Ar FROM @errors l JOIN dbo.tb_Basc_LangItem t
        ON t.AreaId=@backend AND t.TextCode=l.Code AND t.IsDeleted=0
    UNION ALL
    SELECT TextId,En,Ar FROM @seed
    UNION ALL
    SELECT t.Id,l.En,l.Ar FROM @labels l JOIN dbo.tb_Basc_LangItem t
        ON t.AreaId=@page AND t.TextCode=l.Code AND t.IsDeleted=0
)
INSERT dbo.tb_Basc_LangText(LangItemId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT n.TextId,v.Lang,v.Val,0,@uid,@nic,@now FROM names n CROSS APPLY (VALUES(@en,n.En),(@ar,n.Ar)) v(Lang,Val)
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangText i WHERE i.LangItemId=n.TextId AND i.LanguageId=v.Lang AND i.IsDeleted=0);
-- 只替换工作台原始名称，保留人工维护的译文。
DECLARE @renamed TABLE(Id int PRIMARY KEY,Zh nvarchar(150),En nvarchar(200),Ar nvarchar(200));
INSERT @renamed SELECT TextId,Zh,En,Ar FROM @seed WHERE Seq IN(73,74)
UNION ALL SELECT t.Id,l.Zh,l.En,l.Ar FROM @labels l JOIN dbo.tb_Basc_LangItem t
    ON t.AreaId=@page AND t.TextCode=l.Code AND t.IsDeleted=0 WHERE l.Code='Desk';
UPDATE t SET DefaultVal=r.Zh FROM dbo.tb_Basc_LangItem t JOIN @renamed r ON r.Id=t.Id
WHERE t.DefaultVal IN(N'查询订单接入与异常',N'订单接入与异常');
UPDATE t SET LangTextVal=IIF(t.LanguageId=@en,r.En,r.Ar)
FROM dbo.tb_Basc_LangText t JOIN @renamed r ON r.Id=t.LangItemId WHERE t.IsDeleted=0 AND
((t.LanguageId=@en AND t.LangTextVal IN(N'View Order intake',N'Order intake')) OR
 (t.LanguageId=@ar AND t.LangTextVal IN(N'عرض ربط الطلبات',N'ربط الطلبات')));
UPDATE m SET NameLtCn=t.DefaultVal FROM dbo.tb_Auth_AppsMenu m JOIN dbo.tb_Basc_LangItem t ON t.Id=m.NameLtId
WHERE m.AppsId=@app AND m.MenuCode='fmis.fins-desk' AND m.IsDeleted=0 AND m.NameLtCn<>t.DefaultVal;
UPDATE m SET NameLtCn=t.DefaultVal FROM dbo.tb_Auth_CrudInfo m JOIN dbo.tb_Basc_LangItem t ON t.Id=m.NameLtId
WHERE m.AppsId=@app AND m.CrudCode='fins-desk.view' AND m.IsDeleted=0 AND m.NameLtCn<>t.DefaultVal;
DECLARE @deskName int=(SELECT NameLtId FROM dbo.tb_Auth_AppsMenu WITH(UPDLOCK,HOLDLOCK)
    WHERE AppsId=@app AND MenuCode='fmis.fins' AND IsDeleted=0);
UPDATE dbo.tb_Basc_LangItem SET DefaultVal=N'工作台'
WHERE Id=@deskName AND DefaultVal=N'财务工作台' AND IsDeleted=0;
UPDATE dbo.tb_Auth_AppsMenu SET NameLtCn=N'工作台'
WHERE AppsId=@app AND MenuCode='fmis.fins' AND NameLtId=@deskName AND IsDeleted=0
    AND NameLtCn=N'财务工作台' AND EXISTS(SELECT 1 FROM dbo.tb_Basc_LangItem WHERE Id=@deskName AND DefaultVal=N'工作台');
UPDATE t SET LangTextVal=IIF(l.LangCode='en',N'Workspace',N'لوحة العمل')
FROM dbo.tb_Basc_LangText t JOIN dbo.tb_Basc_Language l ON l.Id=t.LanguageId
WHERE t.LangItemId=@deskName AND t.IsDeleted=0 AND l.IsDeleted=0 AND
    ((l.LangCode='en' AND t.LangTextVal=N'Finance desk') OR (l.LangCode='ar' AND t.LangTextVal=N'لوحة المالية'));
COMMIT;
SELECT Code,RowId,TextId FROM @seed ORDER BY Seq;

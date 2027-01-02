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
(1,'Auth.AppsMenu','fmis.fund',20,N'资金管理',N'Funds',N'إدارة الأموال',NULL,NULL),
(2,'Auth.CrudInfo','fund-journal.view',1,N'查询资金日记账',N'View Cash journal',N'عرض دفتر النقدية',NULL,NULL),
(3,'Auth.AppsMenu','fmis.fund-journal',1,N'资金日记账',N'Cash journal',N'دفتر النقدية',1,'/fund/journal'),
(4,'Auth.CrudInfo','fund-transfer.view',2,N'查询账户转账',N'View Transfers',N'عرض التحويلات',NULL,NULL),
(5,'Auth.CrudInfo','fund-transfer.create',1,N'新增账户转账',N'Add Transfers',N'إضافة التحويلات',4,NULL),
(6,'Auth.AppsMenu','fmis.fund-transfer',2,N'账户转账',N'Transfers',N'التحويلات',1,'/fund/transfer'),
(7,'Auth.CrudInfo','fund-exchange.view',3,N'查询货币兑换',N'View Currency exchange',N'عرض صرف العملات',NULL,NULL),
(8,'Auth.CrudInfo','fund-exchange.create',1,N'新增货币兑换',N'Add Currency exchange',N'إضافة صرف العملات',7,NULL),
(9,'Auth.AppsMenu','fmis.fund-exchange',3,N'货币兑换',N'Currency exchange',N'صرف العملات',1,'/fund/exchange'),
(10,'Auth.CrudInfo','fund-other.view',4,N'查询其他收支',N'View Other cash flows',N'عرض التدفقات الأخرى',NULL,NULL),
(11,'Auth.CrudInfo','fund-other.create',1,N'新增其他收支',N'Add Other cash flows',N'إضافة التدفقات الأخرى',10,NULL),
(12,'Auth.AppsMenu','fmis.fund-other',4,N'其他收支',N'Other cash flows',N'التدفقات الأخرى',1,'/fund/other'),
(13,'Auth.CrudInfo','fund-inventory.view',5,N'查询资金盘点',N'View Cash count',N'عرض جرد النقدية',NULL,NULL),
(14,'Auth.CrudInfo','fund-inventory.create',1,N'新增资金盘点',N'Add Cash count',N'إضافة جرد النقدية',13,NULL),
(15,'Auth.AppsMenu','fmis.fund-inventory',5,N'资金盘点',N'Cash count',N'جرد النقدية',1,'/fund/inventory');
DECLARE @seq int=1,@area int,@code varchar(50),@sort int,@zh nvarchar(100),@id int,@text int,
    @view int,@route varchar(100),@crud bit;
WHILE @seq<=15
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


DECLARE @api TABLE(Seq int,Verb varchar(8),Act varchar(10),ApiPath varchar(100));
INSERT @api VALUES
(2,'GET','query','/api/fund/journal'),
(4,'GET','query','/api/fund/transfer'),
(4,'GET','query','/api/fund/transfer/choices'),
(5,'POST','create','/api/fund/transfer'),
(7,'GET','query','/api/fund/exchange'),
(7,'GET','query','/api/fund/exchange/choices'),
(8,'POST','create','/api/fund/exchange'),
(10,'GET','query','/api/fund/other'),
(10,'GET','query','/api/fund/other/choices'),
(11,'POST','create','/api/fund/other'),
(13,'GET','query','/api/fund/inventory'),
(13,'GET','query','/api/fund/inventory/choices'),
(14,'POST','create','/api/fund/inventory');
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
('businessDate',N'业务日期',N'Business date',N'تاريخ العملية'),
('account',N'资金账户',N'Account',N'الحساب'),
('target',N'对应账户或项目',N'Target or category',N'الوجهة أو البند'),
('kind',N'业务类型',N'Source',N'المصدر'),
('currency',N'币种',N'Currency',N'العملة'),
('amount',N'金额',N'Amount',N'المبلغ'),
('balance',N'账面余额',N'Book balance',N'الرصيد الدفتري'),
('evidence',N'凭证号及摘要',N'Reference and notes',N'المرجع والبيان'),
('received',N'实际到账金额',N'Amount received',N'المبلغ المستلم'),
('accountId',N'资金账户',N'Account',N'الحساب'),
('targetId',N'转入账户',N'Destination',N'حساب الوجهة'),
('itemId',N'收支项目',N'Category',N'البند'),
('confirm',N'确认登记',N'Confirm entry',N'تأكيد العملية'),
('count',N'实盘金额',N'Counted amount',N'المبلغ الفعلي'),
('note',N'登记已发生的业务，提交后立即记账',N'Record completed transactions only. Posting is immediate.',N'سجّل العمليات المنفذة فقط، الترحيل فوري'),
('Journal',N'资金日记账',N'Cash journal',N'دفتر النقدية'),
('Transfer',N'账户转账',N'Transfers',N'التحويلات'),
('Exchange',N'货币兑换',N'Currency exchange',N'صرف العملات'),
('Other',N'其他收支',N'Other cash flows',N'التدفقات الأخرى'),
('Inventory',N'资金盘点',N'Cash count',N'جرد النقدية');
INSERT dbo.tb_Basc_LangItem(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT @page,l.Code,l.Code,l.Zh,0,0,@uid,@nic,@now FROM @labels l
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangItem t WHERE t.AreaId=@page AND t.TextCode=l.Code AND t.IsDeleted=0);

DECLARE @backend int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=@app AND AreaType=2
    AND AreaCode='Base.FinanceData' AND IsDeleted=0);
IF @backend IS NULL THROW 51509,'Missing backend language area',1;
DECLARE @errors TABLE(Code varchar(50) PRIMARY KEY,Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250));
INSERT @errors VALUES
('Posting',N'请核对账户权限、币种、日期、可用余额及凭证',N'Check account access, currency, date, balance and reference',N'تحقق من الحساب والعملة والتاريخ والرصيد والمرجع'),
('AccountUsed',N'账户已有资金记录或冻结，请保留原账户资料',N'Preserve details of accounts already in use',N'يجب الاحتفاظ ببيانات الحساب المستخدم');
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
COMMIT;
SELECT Code,RowId,TextId FROM @seed ORDER BY Seq;

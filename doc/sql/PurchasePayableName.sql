-- LinkWinBase。仅升级 BZSS 采购应付菜单及四个功能的默认名称，不覆盖人工译文。
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME()<>'LinkWinBase' THROW 51000,'Expected LinkWinBase',1;
BEGIN TRAN;
DECLARE @app int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BZSS' AND IsDeleted=0),
    @now datetime=SYSUTCDATETIME(),@actor varchar(50)='PurchasePayableName',@lock int;
EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',@LockMode='Exclusive',
    @LockOwner='Transaction',@LockTimeout=10000;
IF @lock<0 THROW 51001,'Language administration busy',1;

DECLARE @names TABLE(Id int PRIMARY KEY,OldZh nvarchar(250),NewZh nvarchar(250),
    OldEn nvarchar(200),NewEn nvarchar(200),OldAr nvarchar(200),NewAr nvarchar(200));
INSERT @names
SELECT NameLtId,N'应付确认',N'采购应付确认',N'Payables',N'Purchase Payables Confirmation',
    N'تأكيد المدفوعات',N'تأكيد مستحقات المشتريات'
FROM dbo.tb_Auth_AppsMenu WITH(UPDLOCK,HOLDLOCK)
WHERE AppsId=@app AND MenuCode='bzss.payable' AND RoutePath='/finscg/payable' AND IsDeleted=0;
IF @@ROWCOUNT<>1 THROW 51002,'Unexpected payable menu',1;
INSERT @names
SELECT c.NameLtId,N'BZSS · '+a.zh+N'应付确认',N'BZSS · '+a.zh+N'采购应付确认',
    a.en+N' payables',a.en+N' purchase payables',a.ar+N' المدفوعات',a.ar+N' مستحقات المشتريات'
FROM (VALUES('view',N'查看',N'View',N'عرض'),('edit',N'经办',N'Edit',N'تحرير'),
    ('approve',N'审批',N'Approve',N'اعتماد'),('configure',N'配置计费与报价审核·',N'Configure pricing for',N'إعداد تسعير'))a(op,zh,en,ar)
JOIN dbo.tb_Auth_CrudInfo c WITH(UPDLOCK,HOLDLOCK) ON c.AppsId=@app AND c.CrudCode='payable.'+a.op AND c.IsDeleted=0;
IF @@ROWCOUNT<>4 THROW 51003,'Unexpected payable permissions',1;

UPDATE t SET DefaultVal=n.NewZh,UpdaterId=0,UpdaterNic=@actor,UpdateTime=@now
FROM dbo.tb_Basc_LangItem t JOIN @names n ON n.Id=t.Id
WHERE t.IsDeleted=0 AND t.DefaultVal=n.OldZh;
UPDATE m SET NameLtCn=t.DefaultVal,UpdaterId=0,UpdaterNic=@actor,UpdateTime=@now
FROM dbo.tb_Auth_AppsMenu m JOIN @names n ON n.Id=m.NameLtId
JOIN dbo.tb_Basc_LangItem t ON t.Id=n.Id AND t.DefaultVal=n.NewZh AND t.IsDeleted=0
WHERE m.AppsId=@app AND m.MenuCode='bzss.payable' AND m.IsDeleted=0 AND ISNULL(m.NameLtCn,N'')<>n.NewZh;
UPDATE c SET NameLtCn=t.DefaultVal,UpdaterId=0,UpdaterNic=@actor,UpdateTime=@now
FROM dbo.tb_Auth_CrudInfo c JOIN @names n ON n.Id=c.NameLtId
JOIN dbo.tb_Basc_LangItem t ON t.Id=n.Id AND t.DefaultVal=n.NewZh AND t.IsDeleted=0
WHERE c.AppsId=@app AND c.CrudCode LIKE 'payable.%' AND c.IsDeleted=0 AND ISNULL(c.NameLtCn,N'')<>n.NewZh;
UPDATE d SET LangTextVal=CASE l.LangCode WHEN 'en' THEN n.NewEn ELSE n.NewAr END,
    UpdaterId=0,UpdaterNic=@actor,UpdateTime=@now
FROM dbo.tb_Basc_LangText d JOIN @names n ON n.Id=d.LangItemId
JOIN dbo.tb_Basc_LangItem t ON t.Id=n.Id AND t.DefaultVal=n.NewZh AND t.IsDeleted=0
JOIN dbo.tb_Basc_Language l ON l.Id=d.LanguageId AND l.IsDeleted=0
WHERE d.IsDeleted=0 AND ((l.LangCode='en' AND d.LangTextVal=n.OldEn)
    OR (l.LangCode='ar' AND d.LangTextVal=n.OldAr));
COMMIT;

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

INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT @app,0,v.Kind,v.Code,N'资金账户',45,0,@uid,@nic,@now
FROM (VALUES (1,'Page.AccountFund'),(2,'Base.AccountFund')) v(Kind,Code)
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea WHERE AppsId=@app AND AreaCode=v.Code AND IsDeleted=0);
DECLARE @page int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=@app AND AreaType=1 AND AreaCode='Page.AccountFund' AND IsDeleted=0);
IF @page IS NULL
    THROW 51503,'Unexpected AccountFund language area',1;

-- 名称按业务主键生成 Name.{Id}，与应用的多语言写入逻辑保持一致。
DECLARE @seed TABLE(Seq int PRIMARY KEY,Area varchar(50),Code varchar(50),SortIndex int,
    Zh nvarchar(100),En nvarchar(150),Ar nvarchar(150),RowId int,TextId int);
INSERT @seed(Seq,Area,Code,SortIndex,Zh,En,Ar) VALUES
(1,'Auth.CrudInfo','account-fund.view',1,N'FMIS · 查询资金账户',N'FMIS · View fund accounts',N'FMIS · عرض حسابات الأموال'),
(2,'Auth.CrudInfo','account-fund.create',2,N'FMIS · 新增资金账户',N'FMIS · Add fund accounts',N'FMIS · إضافة حسابات الأموال'),
(3,'Auth.CrudInfo','account-fund.edit',3,N'FMIS · 编辑资金账户',N'FMIS · Edit fund accounts',N'FMIS · تعديل حسابات الأموال'),
(4,'Auth.CrudInfo','account-fund.delete',4,N'FMIS · 删除资金账户',N'FMIS · Delete fund accounts',N'FMIS · حذف حسابات الأموال'),
(5,'Auth.AppsMenu','fmis.base',1,N'基础数据',N'Basic data',N'البيانات الأساسية'),
(6,'Auth.AppsMenu','fmis.account-fund',45,N'资金账户',N'Fund accounts',N'حسابات الأموال');

DECLARE @seq int=1,@area int,@code varchar(50),@sort int,@zh nvarchar(100),
    @id int,@text int,@view int,@route varchar(80)='/base/account-fund';
WHILE @seq<=6
BEGIN
    SELECT @area=NULL,@id=NULL,@text=NULL;
    SELECT @code=s.Code,@sort=s.SortIndex,@zh=s.Zh,@area=a.Id FROM @seed s
    JOIN dbo.tb_Basc_LangArea a ON a.AppsId=0 AND a.AreaType=3 AND a.AreaCode=s.Area AND a.IsDeleted=0
    WHERE s.Seq=@seq;
    IF @area IS NULL THROW 51504,'Missing shared data language area',1;
    IF @seq<=4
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
        IF @seq<=4
            INSERT dbo.tb_Auth_CrudInfo(AppsId,ParentId,CrudCode,NameLtId,NameLtCn,CrudType,DataInfoId,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
            VALUES(@app,IIF(@seq=1,0,@view),@code,@text,@zh,IIF(@seq=1,2,3),0,@sort,0,@uid,@nic,@now);
        ELSE
            INSERT dbo.tb_Auth_AppsMenu(AppsId,ParentId,CrudInfoId,MenuCode,NameLtId,NameLtCn,MenuType,IconName,RoutePath,
                SortIndex,IsHided,AllowAny,IsDeleted,CreatorId,CreatorNic,CreateTime)
            VALUES(@app,IIF(@seq=5,0,@parent),IIF(@seq=5,NULL,@view),@code,@text,@zh,
                IIF(@seq=5,'dir','menu'),IIF(@seq=5,'AppstoreOutlined','BankOutlined'),
                IIF(@seq=5,NULL,@route),@sort,0,IIF(@seq=5,1,0),0,@uid,@nic,@now);
        SET @id=SCOPE_IDENTITY();
        UPDATE dbo.tb_Basc_LangItem SET TextCode=CONCAT('Name.',@id) WHERE Id=@text;
    END;
    IF NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangItem WHERE Id=@text AND AreaId=@area AND IsDeleted=0)
        THROW 51505,'Unexpected language reference',1;
    IF @seq=5 SET @parent=@id;
    IF @seq=1 SET @view=@id;
    UPDATE @seed SET RowId=@id,TextId=@text WHERE Seq=@seq;
    SET @seq+=1;
END;

IF NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_AppsMenu WHERE Id=@parent AND ParentId=0 AND MenuType='dir' AND IsHided=0)
    THROW 51506,'Conflicting FMIS directory',1;
IF (SELECT COUNT(*) FROM dbo.tb_Auth_AppsMenu WHERE AppsId=@app AND RoutePath=@route AND IsDeleted=0)<>1
    OR NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_AppsMenu WHERE AppsId=@app AND ParentId=@parent AND CrudInfoId=@view
        AND MenuCode='fmis.account-fund' AND RoutePath=@route AND IsHided=0 AND AllowAny=0 AND IsDeleted=0)
    THROW 51507,'Conflicting AccountFund menu',1;

DECLARE @api TABLE(Seq int,Verb varchar(8),Act varchar(10),ApiPath varchar(100));
INSERT @api VALUES (1,'GET','query','/api/base/account-fund'),(1,'GET','query','/api/base/account-fund/{id}'),
    (1,'GET','query','/api/base/account-fund/choices'),
    (2,'POST','create','/api/base/account-fund'),(3,'PUT','edit','/api/base/account-fund/{id}'),
    (4,'DELETE','delete','/api/base/account-fund/{id}');
IF EXISTS(SELECT 1 FROM @api r JOIN @seed s ON s.Seq=r.Seq
    JOIN dbo.tb_Auth_CrudItem i ON i.Method=r.Verb AND i.ApiPath=r.ApiPath AND i.IsDeleted=0
    JOIN dbo.tb_Auth_CrudInfo f ON f.Id=i.CrudInfoId AND f.AppsId=@app AND f.IsDeleted=0
    WHERE f.Id<>s.RowId OR i.[Action]<>r.Act)
    THROW 51508,'Conflicting AccountFund API permissions',1;
INSERT dbo.tb_Auth_CrudItem(ParentId,CrudInfoId,Method,[Action],ApiPath,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT 0,s.RowId,r.Verb,r.Act,r.ApiPath,0,@uid,@nic,@now FROM @api r JOIN @seed s ON s.Seq=r.Seq
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudItem i WHERE i.CrudInfoId=s.RowId
    AND i.Method=r.Verb AND i.ApiPath=r.ApiPath AND i.IsDeleted=0);

DECLARE @labels TABLE(Code varchar(50) PRIMARY KEY,Zh nvarchar(150),En nvarchar(200),Ar nvarchar(200));
INSERT @labels VALUES
('statusi',N'账户状态',N'Account status',N'حالة الحساب'),
('inactive',N'未启用',N'Not activated',N'غير مفعّل'),
('normal',N'正常',N'Active',N'نشط'),
('frozen',N'冻结',N'Frozen',N'مجمّد'),
('disabled',N'停用',N'Disabled',N'معطّل'),
('closed',N'销户',N'Closed',N'مغلق'),
('companyId',N'结算主体',N'Settlement company',N'شركة التسوية'),
('openDate',N'开账日期',N'Opening date',N'تاريخ الافتتاح'),
('frozenAmount',N'冻结金额',N'Frozen amount',N'المبلغ المجمّد'),
('lastBankDate',N'最后银行流水日期',N'Last bank transaction',N'آخر معاملة بنكية'),
('lastPostingTime',N'最后资金入账时间',N'Last posting',N'آخر ترحيل'),
('lastReconcileDate',N'最近对账日期',N'Last reconciliation date',N'تاريخ آخر مطابقة'),
('externalApproval',N'需要外部付款审核',N'External approval required',N'مطلوب اعتماد خارجي للدفع'),
('externalMode',N'外部付款审核方式',N'External approval method',N'طريقة اعتماد الدفع الخارجي'),
('noCompany',N'暂无可用结算主体，请先维护公司或保存为未启用',N'Add an active company or save as not activated',N'أضف شركة نشطة أو احفظ الحساب دون تفعيل'),
('Title',N'资金账户',N'Fund accounts',N'حسابات الأموال'),
('App',N'财务系统',N'Finance',N'النظام المالي'),
('Create',N'新增资金账户',N'Add fund account',N'إضافة حساب'),
('Edit',N'编辑资金账户',N'Edit fund account',N'تعديل حساب'),
('shortName',N'账户简称',N'Short name',N'الاسم المختصر'),
('accountType',N'账户类型',N'Account type',N'نوع الحساب'),
('accountName',N'账户名称',N'Account name',N'اسم الحساب'),
('accountNum',N'账户账号',N'Account number',N'رقم الحساب'),
('accountBank',N'开户银行',N'Bank',N'البنك'),
('countryId',N'国家地区',N'Country or region',N'الدولة أو المنطقة'),
('currency',N'币种',N'Currency',N'العملة'),
('allowMinus',N'允许负数',N'Allow negative balance',N'السماح بالرصيد السالب'),
('makerId',N'制单人',N'Preparer',N'المعد'),
('approverId',N'审核人',N'Approver',N'المعتمد'),
('reconcilerId',N'对账人',N'Reconciler',N'مسؤول المطابقة'),
('openAmount',N'开账余额',N'Opening balance',N'الرصيد الافتتاحي'),
('calcAmount',N'计算余额',N'Calculated balance',N'الرصيد المحسوب'),
('tranAmount',N'流水余额',N'Transaction balance',N'رصيد المعاملات'),
('remark',N'备注',N'Notes',N'ملاحظات'),
('invalid',N'账户类型、审核模式、国家、币种或人员无效，请重新选择',N'Select valid types, country, currency and users',N'اختر أنواعًا ودولة وعملة ومستخدمين صالحين');
INSERT dbo.tb_Basc_LangItem(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT @page,l.Code,l.Code,l.Zh,0,0,@uid,@nic,@now FROM @labels l
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangItem t WHERE t.AreaId=@page AND t.TextCode=l.Code AND t.IsDeleted=0);

DECLARE @backend int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=@app AND AreaType=2
    AND AreaCode='Base.AccountFund' AND IsDeleted=0);
IF @backend IS NULL THROW 51509,'Missing backend language area',1;
DECLARE @errors TABLE(Code varchar(50) PRIMARY KEY,Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250));
INSERT @errors SELECT 'InvalidReference',Zh,En,Ar FROM @labels WHERE Code='invalid';
INSERT @errors VALUES
('InvalidCompany',N'请选择有效的结算主体',N'Select an active settlement company',N'اختر شركة تسوية نشطة'),
('VersionConflict',N'资金账户已变更，请刷新后重试',N'The account has changed. Refresh and try again.',N'تم تعديل الحساب. حدّث الصفحة وحاول مجددًا.');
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

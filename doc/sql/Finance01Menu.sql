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
SELECT @app,0,v.Kind,v.Code,N'财务基础资料',45,0,@uid,@nic,@now
FROM (VALUES (1,'Page.FinanceData'),(2,'Base.FinanceData')) v(Kind,Code)
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea WHERE AppsId=@app AND AreaCode=v.Code AND IsDeleted=0);
DECLARE @page int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=@app AND AreaType=1 AND AreaCode='Page.FinanceData' AND IsDeleted=0);
IF @page IS NULL
    THROW 51503,'Unexpected FinanceData language area',1;

-- 名称按业务主键生成 Name.{Id}，与应用的多语言写入逻辑保持一致。
SELECT @parent=Id FROM dbo.tb_Auth_AppsMenu WHERE AppsId=@app AND MenuCode='fmis.base' AND IsDeleted=0;
IF @parent IS NULL THROW 51506,'Missing FMIS base directory',1;
DECLARE @routes TABLE(Seq int,Route varchar(80));
INSERT @routes VALUES (1,'/fins/company'),(5,'/base/party-info'),(9,'/base/fund-item'),(13,'/base/exchange-rate');
DECLARE @seed TABLE(Seq int PRIMARY KEY,Area varchar(50),Code varchar(50),SortIndex int,
    Zh nvarchar(100),En nvarchar(150),Ar nvarchar(150),RowId int,TextId int);
INSERT @seed(Seq,Area,Code,SortIndex,Zh,En,Ar) VALUES
(1,'Auth.CrudInfo','company.view',1,N'查询 公司财务设置',N'View Company settings',N'عرض إعدادات الشركة'),
(2,'Auth.CrudInfo','company.create',2,N'新增 公司财务设置',N'Add Company settings',N'إضافة إعدادات الشركة'),
(3,'Auth.CrudInfo','company.edit',3,N'编辑 公司财务设置',N'Edit Company settings',N'تعديل إعدادات الشركة'),
(4,'Auth.AppsMenu','fmis.company',4,N'公司财务设置',N'Company settings',N'إعدادات الشركة'),
(5,'Auth.CrudInfo','party-info.view',5,N'查询 往来方管理',N'View Counterparties',N'عرض الأطراف'),
(6,'Auth.CrudInfo','party-info.create',6,N'新增 往来方管理',N'Add Counterparties',N'إضافة الأطراف'),
(7,'Auth.CrudInfo','party-info.edit',7,N'编辑 往来方管理',N'Edit Counterparties',N'تعديل الأطراف'),
(8,'Auth.AppsMenu','fmis.party-info',8,N'往来方管理',N'Counterparties',N'الأطراف'),
(9,'Auth.CrudInfo','fund-item.view',9,N'查询 资金收支项目',N'View Cash categories',N'عرض بنود التدفقات النقدية'),
(10,'Auth.CrudInfo','fund-item.create',10,N'新增 资金收支项目',N'Add Cash categories',N'إضافة بنود التدفقات النقدية'),
(11,'Auth.CrudInfo','fund-item.edit',11,N'编辑 资金收支项目',N'Edit Cash categories',N'تعديل بنود التدفقات النقدية'),
(12,'Auth.AppsMenu','fmis.fund-item',12,N'资金收支项目',N'Cash categories',N'بنود التدفقات النقدية'),
(13,'Auth.CrudInfo','exchange-rate.view',13,N'查询 汇率管理',N'View Exchange rates',N'عرض أسعار الصرف'),
(14,'Auth.CrudInfo','exchange-rate.create',14,N'新增 汇率管理',N'Add Exchange rates',N'إضافة أسعار الصرف'),
(15,'Auth.CrudInfo','exchange-rate.edit',15,N'编辑 汇率管理',N'Edit Exchange rates',N'تعديل أسعار الصرف'),
(16,'Auth.AppsMenu','fmis.exchange-rate',16,N'汇率管理',N'Exchange rates',N'أسعار الصرف');
DECLARE @seq int=1,@area int,@code varchar(50),@sort int,@zh nvarchar(100),
    @id int,@text int,@view int,@route varchar(80);
WHILE @seq<=16
BEGIN
    SELECT @route=Route FROM @routes WHERE Seq=@seq-((@seq-1)%4);
    SELECT @area=NULL,@id=NULL,@text=NULL;
    SELECT @code=s.Code,@sort=s.SortIndex,@zh=s.Zh,@area=a.Id FROM @seed s
    JOIN dbo.tb_Basc_LangArea a ON a.AppsId=0 AND a.AreaType=3 AND a.AreaCode=s.Area AND a.IsDeleted=0
    WHERE s.Seq=@seq;
    IF @area IS NULL THROW 51504,'Missing shared data language area',1;
    IF @seq%4<>0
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
        IF @seq%4<>0
            INSERT dbo.tb_Auth_CrudInfo(AppsId,ParentId,CrudCode,NameLtId,NameLtCn,CrudType,DataInfoId,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
            VALUES(@app,IIF(@seq%4=1,0,@view),@code,@text,@zh,IIF(@seq%4=1,2,3),0,@sort,0,@uid,@nic,@now);
        ELSE
            INSERT dbo.tb_Auth_AppsMenu(AppsId,ParentId,CrudInfoId,MenuCode,NameLtId,NameLtCn,MenuType,IconName,RoutePath,
                SortIndex,IsHided,AllowAny,IsDeleted,CreatorId,CreatorNic,CreateTime)
            VALUES(@app,@parent,@view,@code,@text,@zh,
                'menu','ProfileOutlined',
                @route,@sort,0,0,0,@uid,@nic,@now);
        SET @id=SCOPE_IDENTITY();
        UPDATE dbo.tb_Basc_LangItem SET TextCode=CONCAT('Name.',@id) WHERE Id=@text;
    END;
    IF NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangItem WHERE Id=@text AND AreaId=@area AND IsDeleted=0)
        THROW 51505,'Unexpected language reference',1;

    IF @seq%4=1 SET @view=@id;
    UPDATE @seed SET RowId=@id,TextId=@text WHERE Seq=@seq;
    SET @seq+=1;
END;


IF EXISTS(SELECT 1 FROM @routes r JOIN @seed s ON s.Seq=r.Seq+3 JOIN @seed v ON v.Seq=r.Seq
 JOIN dbo.tb_Auth_AppsMenu m ON m.Id=s.RowId WHERE m.RoutePath<>r.Route OR m.CrudInfoId<>v.RowId OR m.AllowAny=1)
 THROW 51507,'Unexpected menu binding',1;
DECLARE @api TABLE(Seq int,Verb varchar(8),Act varchar(10),ApiPath varchar(100));
INSERT @api VALUES
(1,'GET','query','/api/fins/company'),
(1,'GET','query','/api/fins/company/choices'),
(2,'POST','create','/api/fins/company'),
(3,'PUT','edit','/api/fins/company/{id}'),
(5,'GET','query','/api/base/party-info'),
(5,'GET','query','/api/base/party-info/choices'),
(7,'POST','edit','/api/base/party-info/sync'),
(5,'GET','query','/api/base/party-setting'),
(5,'GET','query','/api/base/party-setting/choices'),
(6,'POST','create','/api/base/party-setting'),
(7,'PUT','edit','/api/base/party-setting/{id}'),
(5,'GET','query','/api/base/party-account'),
(5,'GET','query','/api/base/party-account/choices'),
(6,'POST','create','/api/base/party-account'),
(7,'PUT','edit','/api/base/party-account/{id}'),
(5,'GET','query','/api/base/party-relation'),
(5,'GET','query','/api/base/party-relation/choices'),
(6,'POST','create','/api/base/party-relation'),
(7,'PUT','edit','/api/base/party-relation/{id}'),
(9,'GET','query','/api/base/fund-item'),
(9,'GET','query','/api/base/fund-item/choices'),
(10,'POST','create','/api/base/fund-item'),
(11,'PUT','edit','/api/base/fund-item/{id}'),
(13,'GET','query','/api/base/exchange-rate'),
(13,'GET','query','/api/base/exchange-rate/choices'),
(14,'POST','create','/api/base/exchange-rate'),
(15,'PUT','edit','/api/base/exchange-rate/{id}');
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
('companyId',N'公司',N'Company',N'الشركة'),
('baseCurrency',N'本位币',N'Base currency',N'العملة الأساسية'),
('openDate',N'启用日期',N'Start date',N'تاريخ البدء'),
('isActived',N'启用',N'Active',N'نشط'),
('partyType',N'身份',N'Role',N'الصفة'),
('sourceId',N'来源编号',N'Source ID',N'رقم المصدر'),
('code',N'编码',N'Code',N'الرمز'),
('name',N'名称',N'Name',N'الاسم'),
('nameEn',N'英文名称',N'English name',N'الاسم الإنجليزي'),
('nameAr',N'阿拉伯语名称',N'Arabic name',N'الاسم العربي'),
('partyId',N'往来方',N'Counterparty',N'الطرف'),
('currency',N'币种',N'Currency',N'العملة'),
('terms',N'结算方式',N'Terms',N'شروط التسوية'),
('creditDays',N'账期天数',N'Credit days',N'أيام الائتمان'),
('needStatement',N'付款前对账',N'Reconcile first',N'المطابقة قبل الدفع'),
('allowPrepay',N'允许预付',N'Allow advances',N'السماح بالدفع المسبق'),
('bank',N'银行或钱包',N'Bank or wallet',N'البنك أو المحفظة'),
('accountName',N'户名',N'Account holder',N'صاحب الحساب'),
('accountNum',N'账号',N'Account number',N'رقم الحساب'),
('isDefault',N'默认',N'Default',N'افتراضي'),
('customerPartyId',N'客户',N'Customer',N'العميل'),
('supplierPartyId',N'供应商',N'Supplier',N'المورد'),
('direction',N'收支方向',N'Direction',N'الاتجاه'),
('targetCurrency',N'目标币种',N'Target currency',N'عملة الهدف'),
('rateDate',N'汇率日期',N'Rate date',N'تاريخ السعر'),
('rate',N'汇率（每单位原币）',N'Rate per source unit',N'سعر الوحدة'),
('info',N'基本信息',N'Profile',N'المعلومات الأساسية'),
('sync',N'同步往来方',N'Sync parties',N'مزامنة الأطراف'),
('employee',N'员工',N'Employee',N'الموظف'),
('income',N'收入',N'Income',N'دخل'),
('expense',N'支出',N'Expense',N'مصروف'),
('cash',N'现结',N'Immediate',N'فوري'),
('monthly',N'月结',N'Monthly',N'شهري'),
('ticket',N'票结',N'Per shipment',N'لكل شحنة'),
('advance',N'预付',N'Advance',N'مسبق'),
('yes',N'是',N'Yes',N'نعم'),
('no',N'否',N'No',N'لا'),
('save',N'保存',N'Save',N'حفظ'),
('done',N'操作成功',N'Saved',N'تم الحفظ'),
('error',N'加载失败，请重试',N'Load failed. Retry.',N'تعذر التحميل، حاول مجددا'),
('Company',N'公司财务设置',N'Company settings',N'إعدادات الشركة'),
('PartyInfo',N'往来方管理',N'Counterparties',N'الأطراف'),
('PartySetting',N'结算设置',N'Settlement rules',N'إعدادات التسوية'),
('PartyAccount',N'收付款账户',N'Payment accounts',N'حسابات الدفع'),
('PartyRelation',N'客户供应商关联',N'Customer–supplier links',N'ربط العملاء بالموردين'),
('FundItem',N'资金收支项目',N'Cash categories',N'بنود التدفقات النقدية'),
('ExchangeRate',N'汇率管理',N'Exchange rates',N'أسعار الصرف');
INSERT dbo.tb_Basc_LangItem(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT @page,l.Code,l.Code,l.Zh,0,0,@uid,@nic,@now FROM @labels l
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangItem t WHERE t.AreaId=@page AND t.TextCode=l.Code AND t.IsDeleted=0);

DECLARE @backend int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=@app AND AreaType=2
    AND AreaCode='Base.FinanceData' AND IsDeleted=0);
IF @backend IS NULL THROW 51509,'Missing backend language area',1;
DECLARE @errors TABLE(Code varchar(50) PRIMARY KEY,Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250));
INSERT @errors VALUES
('Invalid',N'请核对财务资料必填项、日期及金额',N'Check required fields, date and amount',N'تحقق من الحقول والتاريخ والمبلغ'),
('Conflict',N'资料重复、引用已失效或无公司权限',N'Duplicate, inactive reference or no company access',N'بيانات مكررة أو مرجع غير صالح أو لا توجد صلاحية'),
('Stale',N'资料已更新，请刷新后重试',N'Refresh and try again',N'حدّث الصفحة وحاول مجددا');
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

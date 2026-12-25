-- LinkWinBase。只初始化基础资料、往来单位、产品服务与费用项目。不会分配用户角色。
-- 首次运行前检查普通账号；已有配置只校验，不覆盖、不恢复已撤销的授权。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51300,'Expected LinkWinBase',1;
BEGIN TRAN;
DECLARE @lock int;
EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
IF @lock<0 THROW 51301,'Language configuration busy',1;
DECLARE @uid int,@nic nvarchar(128),@now datetime=SYSUTCDATETIME(),
    @fa int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaType=3 AND AreaCode='Auth.CrudInfo' AND IsDeleted=0),
    @ra int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaType=3 AND AreaCode='Auth.CrudRole' AND IsDeleted=0),
    @en int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0),
    @ar int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0);
SELECT TOP(1) @uid=Id,@nic=NickName FROM dbo.tb_Auth_User WHERE IsAdmin=1 AND IsActived=1 AND IsDeleted=0 ORDER BY Id;
IF @uid IS NULL OR @fa IS NULL OR @ra IS NULL OR @en IS NULL OR @ar IS NULL THROW 51302,'Missing localization or admin',1;

DECLARE @modules TABLE(Code varchar(40) PRIMARY KEY,Menu varchar(64),Zh nvarchar(50),En nvarchar(60),Ar nvarchar(60),Shared bit);
INSERT @modules VALUES
('country','countries',N'国家',N'Countries',N'الدول',1),
('city','cities',N'城市',N'Cities',N'المدن',1),
('currency','currencies',N'币种',N'Currencies',N'العملات',1),
('customer','customers.info',N'客户',N'Customers',N'العملاء',0),
('supplier','suppliers.info',N'供应商',N'Suppliers',N'الموردون',0),
('receiver','customers.receivers',N'客户收件人',N'Customer receivers',N'مستلمو العملاء',0),
('consignee','customers.consignees',N'收货人',N'Consignees',N'المرسل إليهم',0),
('consignee-no','customers.consignee-nos',N'清关授权码',N'Clearance codes',N'رموز التخليص',0),
('service','serv-kinds',N'产品服务',N'Product services',N'خدمات المنتجات',0),
('service-attn','serv-attns',N'服务资料',N'Service documents',N'مستندات الخدمة',0),
('service-cost','serv-costs',N'服务成本',N'Service costs',N'تكاليف الخدمة',0),
('service-status','serv-statuses',N'产品服务状态',N'Service statuses',N'حالات الخدمة',0),
('fee','fee-items',N'费用项目',N'Fee items',N'بنود الرسوم',0),
('fee-link','fee-item-x',N'业务收支项目',N'Business fee items',N'بنود الإيرادات والمصروفات',0);
DECLARE @pages TABLE(AppId int,App varchar(10),Code varchar(40),MenuId int,Bound int,PRIMARY KEY(AppId,Code));
INSERT @pages
SELECT a.Id,a.AppsCode,d.Code,m.Id,ISNULL(m.CrudInfoId,0) FROM @modules d
JOIN dbo.tb_Auth_AppsInfo a ON a.IsDeleted=0 AND (a.AppsCode='BZSS' OR (a.AppsCode='BASE' AND d.Shared=1))
JOIN dbo.tb_Auth_AppsMenu m WITH(UPDLOCK,HOLDLOCK) ON m.AppsId=a.Id AND m.IsDeleted=0 AND m.MenuType='menu'
    AND m.MenuCode=CONCAT(IIF(a.AppsCode='BASE','bass.','bzss.'),d.Menu);
IF (SELECT COUNT(*) FROM @pages)<>(SELECT SUM(1+CONVERT(int,Shared)) FROM @modules)
    THROW 51303,'Missing or ambiguous menu',1;
DECLARE @fresh bit=IIF(EXISTS(SELECT 1 FROM @pages WHERE Bound=0),1,0);
IF @fresh=1 AND EXISTS(SELECT 1 FROM @pages WHERE Bound<>0) THROW 51304,'Review partial rollout',1;
IF @fresh=1 AND EXISTS(SELECT 1 FROM dbo.tb_Auth_AppsUser g JOIN dbo.tb_Auth_User u ON u.Id=g.UserId
    WHERE g.AppsId IN (SELECT AppId FROM @pages) AND g.IsDeleted=0 AND u.IsDeleted=0 AND u.IsAdmin=0)
    THROW 51305,'Review ordinary accounts before activation',1;

DECLARE @verbs TABLE(Seq int,Op varchar(16),Verb varchar(10),Act varchar(20),Suffix varchar(12),Zh nvarchar(10),En nvarchar(12),Ar nvarchar(16));
INSERT @verbs VALUES
(1,'view','GET','query','',N'查询',N'View',N'عرض'),
(2,'create','POST','create','',N'新增',N'Create',N'إضافة'),
(3,'edit','PUT','edit','/{id}',N'编辑',N'Edit',N'تعديل'),
(4,'delete','DELETE','delete','/{id}',N'删除',N'Delete',N'حذف');
-- 共享列表独立授权。目录和详情仍由所属模块的 view 控制。
DECLARE @resources TABLE(Module varchar(40),Segment varchar(60) PRIMARY KEY,ReadOnlyApi bit,LookupCode varchar(40));
INSERT @resources VALUES
('country','country',0,'country.lookup'),
('city','city',0,'city.lookup'),
('currency','currency',0,'currency.lookup'),
('customer','customer',0,'customer.lookup'),
('supplier','supplier',0,'supplier.lookup'),
('receiver','cs-receiver',0,NULL),
('consignee','consignee',0,'consignee.lookup'),
('consignee-no','consignee-no',0,NULL),
('service','serv1-kind',0,'serv1-kind.lookup'),
('service','serv2-type',0,'serv2-type.lookup'),
('service','serv3-name',0,'serv3-name.lookup'),
('service','serv4-item',0,'serv4-item.lookup'),
('service','services',0,NULL),
('service','serv2-type-view',1,NULL),
('service','serv3-name-view',1,NULL),
('service','services-view',1,NULL),
('service-attn','serv4-item-attn',0,NULL),
('service-cost','serv4-item-cost',0,NULL),
('service-cost','serv4-item-cost-view',1,NULL),
('service-status','serv4-item-status',0,NULL),
('service-status','serv4-item-status-view',1,NULL),
('fee','fee-item',0,'fee-item.lookup'),
('fee','fee-unit',0,NULL),
('fee-link','fee-item-x',0,NULL),
('fee-link','fee-item-x-view',1,'fee-item-x-view.lookup');
DECLARE @routes TABLE(Module varchar(40),Permission varchar(50),Verb varchar(10),Act varchar(20),ApiPath varchar(180),PRIMARY KEY(Verb,ApiPath));
INSERT @routes
SELECT r.Module,CASE WHEN v.Op='view' AND r.LookupCode IS NOT NULL THEN r.LookupCode ELSE CONCAT(r.Module,'.',v.Op) END,
    v.Verb,v.Act,CONCAT('/api/base/',r.Segment,v.Suffix)
FROM @resources r CROSS JOIN @verbs v WHERE v.Op='view' OR r.ReadOnlyApi=0;
INSERT @routes SELECT Module,Module+'.view','GET','query','/api/base/'+Segment+'/{id}' FROM @resources;
INSERT @routes VALUES
('consignee','consignee.edit','PUT','edit','/api/base/consignee/files/{id}'),
('consignee-no','consignee-no.edit','PUT','edit','/api/base/consignee-no/{id}/file'),
('consignee-no','consignee-no.view','GET','query','/api/base/supp-cust-port'),
('service','service.view','GET','query','/api/base/services/expand'),
('service','service.create','POST','create','/api/base/services/append/{id}'),
('service-cost','service-cost.create','POST','create','/api/base/serv4-item-cost/batch'),
('fee-link','fee-link.create','POST','create','/api/base/fee-item-x/batch'),
('fee-link','fee-link.view','GET','query','/api/base/fee-item-x-view/choices');

DECLARE @defs TABLE(AppId int,Module varchar(40),Code varchar(50),Seq int,Zh nvarchar(120),En nvarchar(150),Ar nvarchar(150),Func int,RoleId int,PRIMARY KEY(AppId,Code));
INSERT @defs(AppId,Module,Code,Seq,Zh,En,Ar)
SELECT p.AppId,p.Code,CONCAT(p.Code,'.',v.Op),v.Seq,CONCAT(p.App,' · ',v.Zh,d.Zh),CONCAT(p.App,' · ',v.En,' ',d.En),CONCAT(p.App,' · ',v.Ar,' ',d.Ar)
FROM @pages p JOIN @modules d ON d.Code=p.Code CROSS JOIN @verbs v;
INSERT @defs(AppId,Module,Code,Seq,Zh,En,Ar)
SELECT p.AppId,p.Code,r.LookupCode,5,CONCAT(p.App,N' · 列表引用 ',r.Segment),CONCAT(p.App,' · Lookup ',r.Segment),CONCAT(p.App,N' · قائمة ',r.Segment)
FROM @pages p JOIN @resources r ON r.Module=p.Code WHERE r.LookupCode IS NOT NULL;
DECLARE @links TABLE(AppId int,RoleCode varchar(50),Permission varchar(50),PRIMARY KEY(AppId,RoleCode,Permission));
INSERT @links
SELECT r.AppId,r.Code,f.Code FROM @defs r JOIN @defs f ON f.AppId=r.AppId AND f.Module=r.Module
    AND (f.Seq IN (1,5) OR f.Code=r.Code) WHERE r.Seq<=4;
-- 只添加页面所需的跨模块列表，不授予被引用页面、详情或写操作。
DECLARE @deps TABLE(Module varchar(40), ListCode varchar(50),WriteOnly bit);
INSERT @deps VALUES
('city','country.lookup',0),('company','country.lookup',1),('company','city.lookup',1),
('customer','country.lookup',0),('customer','city.lookup',1),('supplier','country.lookup',0),
('receiver','country.lookup',0),('consignee','country.lookup',0),('consignee-no','consignee.lookup',1),
('service-attn','serv1-kind.lookup',0),('service-attn','serv4-item.lookup',0),
('service-cost','serv1-kind.lookup',0),('service-cost','serv4-item.lookup',0),('service-cost','fee-item-x-view.lookup',0),
('service-status','serv1-kind.lookup',0),('service-status','serv4-item.lookup',0),('service-status','serv2-type.lookup',1),
('fee-link','serv1-kind.lookup',0),('fee-link','serv2-type.lookup',0),('fee-link','serv4-item.lookup',1);
INSERT @links
SELECT r.AppId,r.Code,d.ListCode FROM @defs r JOIN @deps d ON d.Module=r.Module
WHERE r.Seq<=4 AND (d.WriteOnly=0 OR r.Seq IN (2,3));
INSERT @links
SELECT r.AppsId,r.RoleCode,d.ListCode FROM dbo.tb_Auth_CrudRole r JOIN @deps d ON d.Module='company'
WHERE r.IsDeleted=0 AND r.RoleCode IN ('company.create','company.edit') AND r.AppsId IN (SELECT AppId FROM @pages);

IF @fresh=1
BEGIN
    IF EXISTS(SELECT 1 FROM @defs d JOIN dbo.tb_Auth_CrudInfo f ON f.AppsId=d.AppId AND f.CrudCode=d.Code AND f.IsDeleted=0)
        OR EXISTS(SELECT 1 FROM @defs d JOIN dbo.tb_Auth_CrudRole r ON r.AppsId=d.AppId AND r.RoleCode=d.Code AND r.IsDeleted=0)
        OR EXISTS(SELECT 1 FROM @routes t JOIN @pages p ON p.Code=t.Module
            JOIN dbo.tb_Auth_CrudInfo f ON f.AppsId=p.AppId AND f.IsDeleted=0
            JOIN dbo.tb_Auth_CrudItem i ON i.CrudInfoId=f.Id AND i.IsDeleted=0 AND i.Method=t.Verb AND i.ApiPath=t.ApiPath)
        THROW 51306,'Conflicting feature, role or route',1;
    DECLARE @app int,@module varchar(40),@code varchar(50),@seq int,@zh nvarchar(120),@english nvarchar(150),@arabic nvarchar(150),
        @parent int,@func int,@role int,@text int,@isRole int;
    WHILE EXISTS(SELECT 1 FROM @defs WHERE Func IS NULL)
    BEGIN
        SELECT TOP(1) @app=AppId,@module=Module,@code=Code,@seq=Seq,@zh=Zh,@english=En,@arabic=Ar
        FROM @defs WHERE Func IS NULL ORDER BY AppId,Module,Seq,Code;
        SET @parent=IIF(@seq=1,0,(SELECT Func FROM @defs WHERE AppId=@app AND Code=@module+'.view'));
        SET @isRole=0;
        SET @role=NULL;
        WHILE @isRole<=IIF(@seq=5,0,1)
        BEGIN
            INSERT dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
            VALUES(IIF(@isRole=0,@fa,@ra),CONCAT('Pending.',NEWID()),@code,@zh,@seq,0,@uid,@nic,@now);
            SET @text=SCOPE_IDENTITY();
            IF @isRole=0
            BEGIN
                INSERT dbo.tb_Auth_CrudInfo(AppsId,ParentId,NameLtId,CrudCode,CrudType,DataInfoId,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
                VALUES(@app,@parent,@text,@code,IIF(@seq=1,2,3),0,@seq,0,@uid,@nic,@now);
                SET @func=SCOPE_IDENTITY();
            END
            ELSE
            BEGIN
                INSERT dbo.tb_Auth_CrudRole(AppsId,ParentId,NameLtId,RoleCode,SortIndex,IsSystem,IsActived,IsDeleted,CreatorId,CreatorNic,CreateTime)
                VALUES(@app,0,@text,@code,@seq,0,1,0,@uid,@nic,@now);
                SET @role=SCOPE_IDENTITY();
            END;
            UPDATE dbo.tb_Basc_LangText SET TextCode=CONCAT('Name.',IIF(@isRole=0,@func,@role)) WHERE Id=@text;
            INSERT dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
            VALUES(@text,@en,@english,0,@uid,@nic,@now),(@text,@ar,@arabic,0,@uid,@nic,@now);
            SET @isRole+=1;
        END;
        UPDATE @defs SET Func=@func,RoleId=@role WHERE AppId=@app AND Code=@code;
    END;
    INSERT dbo.tb_Auth_CrudItem(CrudInfoId,ParentId,Method,[Action],ApiPath,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT f.Func,0,t.Verb,t.Act,t.ApiPath,0,@uid,@nic,@now FROM @routes t JOIN @defs f ON f.Code=t.Permission;
    INSERT dbo.tb_Auth_CrudRoleCrud(CrudRoleId,CrudInfoId,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT r.Id,f.Func,0,@uid,@nic,@now FROM @links l JOIN @defs f ON f.AppId=l.AppId AND f.Code=l.Permission
    JOIN dbo.tb_Auth_CrudRole r ON r.AppsId=l.AppId AND r.RoleCode=l.RoleCode AND r.IsDeleted=0;
    UPDATE m SET CrudInfoId=f.Func,AllowAny=0,UpdaterId=@uid,UpdaterNic=@nic,UpdateTime=@now
    FROM dbo.tb_Auth_AppsMenu m JOIN @pages p ON m.Id=p.MenuId JOIN @defs f ON p.AppId=f.AppId AND f.Code=p.Code+'.view';
END;

UPDATE d SET Func=f.Id,RoleId=r.Id FROM @defs d
LEFT JOIN dbo.tb_Auth_CrudInfo f ON f.AppsId=d.AppId AND f.CrudCode=d.Code AND f.IsDeleted=0
LEFT JOIN dbo.tb_Auth_CrudRole r ON r.AppsId=d.AppId AND r.RoleCode=d.Code AND r.IsDeleted=0;
IF EXISTS(SELECT 1 FROM @defs WHERE Func IS NULL OR (Seq<>5 AND RoleId IS NULL))
    OR EXISTS(SELECT 1 FROM @pages p JOIN dbo.tb_Auth_AppsMenu m ON m.Id=p.MenuId JOIN @defs f ON f.AppId=p.AppId AND f.Code=p.Code+'.view'
        WHERE ISNULL(m.CrudInfoId,0)<>f.Func OR m.AllowAny=1)
    OR EXISTS(SELECT 1 FROM @routes t JOIN @pages p ON p.Code=t.Module LEFT JOIN @defs f ON f.AppId=p.AppId AND f.Code=t.Permission
        WHERE (SELECT COUNT(*) FROM dbo.tb_Auth_CrudItem i WHERE i.CrudInfoId=f.Func AND i.Method=t.Verb AND i.ApiPath=t.ApiPath AND i.[Action]=t.Act AND i.IsDeleted=0)<>1)
    OR EXISTS(SELECT 1 FROM @links l WHERE (SELECT COUNT(*) FROM dbo.tb_Auth_CrudRoleCrud g
        JOIN dbo.tb_Auth_CrudRole r ON r.Id=g.CrudRoleId AND r.IsDeleted=0 AND r.AppsId=l.AppId AND r.RoleCode=l.RoleCode
        JOIN @defs f ON f.Func=g.CrudInfoId AND f.AppId=l.AppId AND f.Code=l.Permission WHERE g.IsDeleted=0)<>1)
    THROW 51307,'Binding, route or grant mismatch',1;
SELECT DISTINCT p.App,(SELECT COUNT(*) FROM @pages WHERE AppId=p.AppId) AS Pages,
    (SELECT COUNT(*) FROM @defs WHERE AppId=p.AppId AND RoleId IS NOT NULL) AS Roles,
    (SELECT COUNT(*) FROM @defs WHERE AppId=p.AppId) AS Functions,
    (SELECT COUNT(*) FROM @routes t JOIN @defs d ON t.Permission=d.Code WHERE d.AppId=p.AppId) AS Routes
FROM @pages p;
COMMIT;

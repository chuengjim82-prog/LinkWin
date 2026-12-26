-- 首次初始化岗位。仅为本次新建角色授权，重跑不会覆盖人工调整或重建已删除角色。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51500,'Expected LinkWinBase',1;
BEGIN TRY
    BEGIN TRAN;
    DECLARE @lock int;
    EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
    IF @lock<0 THROW 51501,'Language configuration busy',1;

    DECLARE @now datetime=SYSUTCDATETIME(), @actor nvarchar(32)=N'JobCrudRoles',
        @area int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaCode='Auth.CrudRole' AND AreaType=3 AND IsDeleted=0),
        @en int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0),
        @ar int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0);
    IF @area IS NULL OR @en IS NULL OR @ar IS NULL THROW 51502,'Missing localization setup',1;

    DECLARE @jobs TABLE(N int PRIMARY KEY,App varchar(10),Code varchar(40),Zh nvarchar(40),En nvarchar(80),Ar nvarchar(80),AppsId int,RoleId int);
    INSERT @jobs(N,App,Code,Zh,En,Ar) VALUES
    (1,'BASE','system.admin',N'系统管理员',N'System administrator',N'مسؤول النظام'),
    (2,'BASE','account.admin',N'账号管理员',N'Account administrator',N'مسؤول الحسابات'),
    (3,'BASE','permission.admin',N'权限管理员',N'Permission administrator',N'مسؤول الصلاحيات'),
    (4,'BASE','organization.admin',N'组织架构管理员',N'Organization administrator',N'مسؤول الهيكل التنظيمي'),
    (5,'BASE','master.admin',N'基础资料管理员',N'Master data administrator',N'مسؤول البيانات الأساسية'),
    (6,'BASE','audit.viewer',N'审计查看员',N'Audit viewer',N'مراجع سجلات التدقيق'),
    (11,'BZSS','sales.staff',N'业务员',N'Sales representative',N'مندوب المبيعات'),
    (12,'BZSS','sales.manager',N'业务主管',N'Sales manager',N'مدير المبيعات'),
    (13,'BZSS','operation.staff',N'操作员',N'Operations specialist',N'موظف العمليات'),
    (14,'BZSS','operation.manager',N'操作主管',N'Operations manager',N'مدير العمليات'),
    (15,'BZSS','customer.staff',N'客服人员',N'Customer service representative',N'موظف خدمة العملاء'),
    (16,'BZSS','purchase.staff',N'采购人员',N'Purchasing specialist',N'موظف المشتريات'),
    (17,'BZSS','product.admin',N'产品管理员',N'Product administrator',N'مسؤول المنتجات'),
    (18,'BZSS','master.admin',N'基础资料管理员',N'Master data administrator',N'مسؤول البيانات الأساسية'),
    (19,'BZSS','management.viewer',N'管理层查看员',N'Management viewer',N'مطلع الإدارة');
    UPDATE j SET AppsId=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode=j.App AND IsDeleted=0) FROM @jobs j;
    IF EXISTS(SELECT 1 FROM @jobs WHERE AppsId IS NULL) THROW 51503,'Missing application',1;

    -- V 查询，W 查询新增编辑，D 另含删除。仅列出本批已登记模块。
    DECLARE @modules TABLE(N int,Module varchar(40),LevelCode char(1),PRIMARY KEY(N,Module));
    INSERT @modules VALUES
    (1,'company','D'),(1,'country','D'),(1,'city','D'),(1,'currency','D'),
    (5,'company','W'),(5,'country','W'),(5,'city','W'),(5,'currency','W'),
    (11,'customer','W'),(11,'service','V'),
    (12,'customer','D'),(12,'supplier','V'),(12,'service','V'),(12,'service-cost','V'),
    (13,'customer','V'),(13,'supplier','V'),(13,'service','V'),(13,'receiver','V'),(13,'consignee','V'),
    (14,'customer','V'),(14,'supplier','V'),(14,'service','V'),(14,'receiver','W'),(14,'consignee','W'),(14,'consignee-no','W'),
    (15,'customer','V'),(15,'service','V'),(15,'receiver','W'),
    (16,'supplier','W'),(16,'service','V'),
    (17,'service','W'),(17,'service-attn','W'),(17,'service-status','W'),(17,'fee','W'),(17,'fee-link','W'),
    (18,'company','W'),(18,'country','W'),(18,'city','W'),(18,'currency','W'),(18,'customer','W'),(18,'supplier','W'),(18,'service','V'),
    (19,'customer','V'),(19,'supplier','V'),(19,'service','V');

    DECLARE @rights TABLE(N int,Code varchar(60),PRIMARY KEY(N,Code));
    INSERT @rights
    SELECT m.N,CONCAT(m.Module,'.',v.Op) FROM @modules m
    CROSS JOIN (VALUES('view','VWD'),('create','WD'),('edit','WD'),('delete','D')) v(Op,Levels)
    WHERE CHARINDEX(m.LevelCode,v.Levels)>0
    UNION
    SELECT N,CONCAT(Module,'.lookup') FROM @modules WHERE Module IN ('country','city','currency','customer','supplier','consignee')
    UNION
    SELECT N,CONCAT(d.Ref,'.lookup') FROM @modules m JOIN (VALUES
        ('customer','country'),('customer','city'),('supplier','country'),('receiver','country'),
        ('consignee','country'),('city','country'),('company','city'),('company','country'),
        ('service','serv1-kind'),('service','serv2-type'),('service','serv3-name'),('service','serv4-item'),
        ('service-cost','fee-item-x-view'),('fee','fee-item'),('fee-link','fee-item-x-view')
    ) d(SourceModule,Ref) ON d.SourceModule=m.Module
    WHERE NOT (m.Module='customer' AND m.LevelCode='V' AND d.Ref='city');

    DECLARE @n int=0,@text int,@id int,@created int=0,@grants int;
    WHILE 1=1
    BEGIN
        SELECT @n=MIN(N) FROM @jobs WHERE N>@n;
        IF @n IS NULL BREAK;
        IF EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudRole r WITH(UPDLOCK,HOLDLOCK) JOIN @jobs j ON j.AppsId=r.AppsId AND j.Code=r.RoleCode WHERE j.N=@n)
            CONTINUE;
        INSERT dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
        SELECT @area,CONCAT('Job.',App,'.',Code),Code,Zh,N*10,0,0,@actor,@now FROM @jobs WHERE N=@n;
        SET @text=SCOPE_IDENTITY();
        INSERT dbo.tb_Auth_CrudRole(AppsId,ParentId,NameLtId,RoleCode,SortIndex,IsSystem,IsActived,IsDeleted,CreatorId,CreatorNic,CreateTime)
        SELECT AppsId,0,@text,Code,N*10,0,1,0,0,@actor,@now FROM @jobs WHERE N=@n;
        SET @id=SCOPE_IDENTITY();
        UPDATE @jobs SET RoleId=@id WHERE N=@n;
        UPDATE dbo.tb_Basc_LangText SET TextCode=CONCAT('Name.',@id) WHERE Id=@text;
        INSERT dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
        SELECT @text,@en,En,0,0,@actor,@now FROM @jobs WHERE N=@n
        UNION ALL SELECT @text,@ar,Ar,0,0,@actor,@now FROM @jobs WHERE N=@n;
        SET @created+=1;
    END;
    DECLARE @resolved TABLE(RoleId int,FeatureId int NOT NULL,PRIMARY KEY(RoleId,FeatureId));
    INSERT @resolved
    SELECT j.RoleId,(SELECT f.Id FROM dbo.tb_Auth_CrudInfo f WITH(HOLDLOCK)
        WHERE f.AppsId=j.AppsId AND f.CrudCode=r.Code AND f.IsDeleted=0)
    FROM @rights r JOIN @jobs j ON j.N=r.N WHERE j.RoleId IS NOT NULL;
    INSERT dbo.tb_Auth_CrudRoleCrud(CrudRoleId,CrudInfoId,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT RoleId,FeatureId,0,0,@actor,@now FROM @resolved;
    SET @grants=@@ROWCOUNT;
    COMMIT;
    SELECT @created AS NewRoles,@grants AS NewGrants;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;

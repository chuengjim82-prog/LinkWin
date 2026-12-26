-- 首次启用公司、客户及供应商的数据过滤。仅适用于尚未分配角色的开发库。
-- 不创建用户授权。已有绑定、同编码配置或角色成员时停止，避免覆盖人工维护的范围。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51820,'Expected LinkWinBase',1;
BEGIN TRY
    BEGIN TRAN;
    DECLARE @lock int, @now datetime=SYSUTCDATETIME(), @actor varchar(50)='BusinessDataScopes';
    EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',@LockMode='Exclusive',
        @LockOwner='Transaction',@LockTimeout=10000;
    IF @lock<0 THROW 51821,'Language configuration busy',1;
    DECLARE @infoArea int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaType=3 AND AreaCode='Auth.DataInfo' AND IsDeleted=0),
            @roleArea int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaType=3 AND AreaCode='Auth.DataRole' AND IsDeleted=0);
    IF @infoArea IS NULL OR @roleArea IS NULL THROW 51822,'Missing data language areas',1;

    DECLARE @resources TABLE(AppId int, Code varchar(50), FeatureId int UNIQUE, ResourceId int,
        Zh nvarchar(50), En nvarchar(80), Ar nvarchar(80), SortIndex int, PRIMARY KEY(AppId,Code));
    INSERT @resources(AppId,Code,FeatureId,Zh,En,Ar,SortIndex)
    SELECT a.Id,s.Code,f.Id,s.Zh,s.En,s.Ar,s.SortIndex
    FROM (VALUES
        ('BASE','company',N'公司主体',N'Companies',N'الشركات',10),
        ('BZSS','company',N'公司主体',N'Companies',N'الشركات',10),
        ('BZSS','customer',N'客户资料',N'Customers',N'العملاء',20),
        ('BZSS','supplier',N'供应商资料',N'Suppliers',N'الموردون',30)
    ) s(AppCode,Code,Zh,En,Ar,SortIndex)
    JOIN dbo.tb_Auth_AppsInfo a ON a.AppsCode=s.AppCode AND a.IsDeleted=0
    JOIN dbo.tb_Auth_CrudInfo f WITH(UPDLOCK,HOLDLOCK) ON f.AppsId=a.Id AND f.CrudCode=CONCAT(s.Code,'.view')
        AND f.IsDeleted=0 AND f.DataInfoId=0;
    IF (SELECT COUNT(*) FROM @resources)<>4 THROW 51823,'Missing or already bound feature',1;
    IF EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudRoleUser WITH(UPDLOCK,HOLDLOCK) WHERE IsDeleted=0)
        OR EXISTS(SELECT 1 FROM dbo.tb_Auth_DataRoleUser WITH(UPDLOCK,HOLDLOCK) WHERE IsDeleted=0)
        THROW 51824,'Review existing memberships before enabling data filters',1;

    DECLARE @seed TABLE(Seq int IDENTITY PRIMARY KEY, AppId int, ResourceCode varchar(50), ScopeType tinyint,
        Code varchar(50), Zh nvarchar(100), En nvarchar(150), Ar nvarchar(150), SortIndex int);
    INSERT @seed SELECT AppId,Code,0,Code,Zh,En,Ar,SortIndex FROM @resources;
    INSERT @seed
    SELECT r.AppId,r.Code,s.Kind,CONCAT(r.Code,'.',s.Suffix),CONCAT(r.Zh,N' · ',s.Zh),
        CONCAT(r.En,N' · ',s.En),CONCAT(r.Ar,N' · ',s.Ar),r.SortIndex+s.Kind
    FROM @resources r CROSS JOIN (VALUES
        (1,'self',N'本人',N'Own records',N'سجلاتي'),
        (3,'department-tree',N'本部门及下级',N'Department and subdepartments',N'القسم والأقسام الفرعية'),
        (4,'company',N'本公司',N'Own company',N'الشركة الحالية')
    ) s(Kind,Suffix,Zh,En,Ar)
    WHERE r.Code<>'company' OR s.Kind=4;
    IF EXISTS(SELECT 1 FROM @seed s JOIN dbo.tb_Auth_DataInfo d WITH(UPDLOCK,HOLDLOCK)
            ON d.AppsId=s.AppId AND d.DataCode=s.Code WHERE s.ScopeType=0)
        OR EXISTS(SELECT 1 FROM @seed s JOIN dbo.tb_Auth_DataRole r WITH(UPDLOCK,HOLDLOCK)
            ON r.AppsId=s.AppId AND r.RoleCode=s.Code WHERE s.ScopeType>0)
        THROW 51825,'Resource or role code already used',1;

    DECLARE @seq int,@app int,@scope tinyint,@code varchar(50),@key varchar(50),@sort int,
        @text int,@id int,@area int,@zh nvarchar(100),@en nvarchar(150),@ar nvarchar(150);
    WHILE EXISTS(SELECT 1 FROM @seed)
    BEGIN
        SELECT TOP(1) @seq=Seq,@app=AppId,@scope=ScopeType,@code=Code,@key=ResourceCode,
            @sort=SortIndex,@zh=Zh,@en=En,@ar=Ar FROM @seed ORDER BY ScopeType,Seq;
        SET @area=IIF(@scope=0,@infoArea,@roleArea);
        INSERT dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
        VALUES(@area,CONCAT('Pending.',NEWID()),@code,@zh,@sort,0,0,@actor,@now);
        SET @text=SCOPE_IDENTITY();
        IF @scope=0
        BEGIN
            INSERT dbo.tb_Auth_DataInfo(AppsId,ParentId,DataCode,NameLtId,DataType,SortIndex,IsSystem,Remark,
                IsDeleted,CreatorId,CreatorNic,CreateTime)
            VALUES(@app,0,@code,@text,2,@sort,0,N'',0,0,@actor,@now);
            SET @id=SCOPE_IDENTITY();
            UPDATE @resources SET ResourceId=@id WHERE AppId=@app AND Code=@key;
        END
        ELSE
        BEGIN
            INSERT dbo.tb_Auth_DataRole(AppsId,ParentId,RoleCode,NameLtId,SortIndex,IsSystem,IsActived,Remark,
                IsDeleted,CreatorId,CreatorNic,CreateTime)
            VALUES(@app,0,@code,@text,@sort,0,1,N'',0,0,@actor,@now);
            SET @id=SCOPE_IDENTITY();
            INSERT dbo.tb_Auth_DataRoleRule(DataRoleId,DataInfoId,ScopeType,Remark,IsActived,IsDeleted,CreatorId,CreatorNic,CreateTime)
            SELECT @id,ResourceId,@scope,N'',1,0,0,@actor,@now FROM @resources WHERE AppId=@app AND Code=@key;
        END;
        UPDATE dbo.tb_Basc_LangText SET TextCode=CONCAT('Name.',@id) WHERE Id=@text;
        INSERT dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
        SELECT @text,Id,IIF(LangCode='en',@en,@ar),0,0,@actor,@now
        FROM dbo.tb_Basc_Language WHERE LangCode IN ('en','ar') AND IsDeleted=0;
        DELETE FROM @seed WHERE Seq=@seq;
    END;
    IF (SELECT COUNT(*) FROM @resources d JOIN dbo.tb_Auth_DataRoleRule g ON g.DataInfoId=d.ResourceId
        JOIN dbo.tb_Auth_DataRole r ON r.Id=g.DataRoleId AND r.AppsId=d.AppId WHERE g.IsDeleted=0 AND g.IsActived=1)<>8
        THROW 51826,'Unexpected rule count',1;
    UPDATE f SET DataInfoId=d.ResourceId,UpdaterId=0,UpdaterNic=@actor,UpdateTime=@now
    FROM dbo.tb_Auth_CrudInfo f JOIN @resources d ON d.FeatureId=f.Id AND d.AppId=f.AppsId
    WHERE f.DataInfoId=0 AND f.IsDeleted=0;
    IF @@ROWCOUNT<>4 THROW 51827,'Unexpected binding count',1;
    COMMIT;
    SELECT AppId,Code,FeatureId,ResourceId FROM @resources ORDER BY AppId,SortIndex;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;

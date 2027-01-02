-- LinkWinBase. No role grants are implied by installing the menu.
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBase' THROW 51000,'Wrong database',1;
BEGIN TRANSACTION;
DECLARE @app int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BASE' AND IsDeleted=0),
    @settings int,@menuArea int,@crudArea int,@en int,@ar int,@now datetime2(3)=SYSUTCDATETIME();
SELECT @settings=m.Id,@menuArea=t.AreaId FROM dbo.tb_Auth_AppsMenu m
JOIN dbo.tb_Basc_LangText t ON t.Id=m.NameLtId
WHERE m.MenuCode='settings' AND m.AppsId=@app AND m.IsDeleted=0;
SELECT @crudArea=t.AreaId FROM dbo.tb_Auth_CrudInfo c JOIN dbo.tb_Basc_LangText t ON t.Id=c.NameLtId
WHERE c.AppsId=@app AND c.CrudCode='settings.options.view' AND c.IsDeleted=0;
SELECT @en=Id FROM dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0;
SELECT @ar=Id FROM dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0;
IF @settings IS NULL OR @menuArea IS NULL OR @crudArea IS NULL OR @en IS NULL OR @ar IS NULL
    THROW 51001,'Missing settings menu or languages',1;

DECLARE @seed TABLE (Seq int,Code varchar(80),Path varchar(120),Action varchar(20),Zh nvarchar(80),En nvarchar(80),Ar nvarchar(80));
INSERT @seed VALUES
(1,'jobs',NULL,NULL,N'后台任务',N'Background jobs',N'المهام الخلفية'),
(2,'jobs.services','/jobs/bg-service','query',N'后台任务管理',N'Manage jobs',N'إدارة المهام'),
(3,'jobs.runs','/jobs/job-run','query',N'任务执行日志',N'Run history',N'سجل التشغيل'),
(4,'jobs.masar','/jobs/order-masar','query',N'MASAR 查询日志',N'MASAR lookups',N'استعلامات مسار'),
(5,'jobs.services','/jobs/bg-service/{id}','edit',N'修改任务设置',N'Edit settings',N'تعديل الإعدادات'),
(6,'jobs.services','/jobs/bg-service/{id}/run','run',N'立即执行',N'Run now',N'تشغيل الآن');
DECLARE @seq int=1,@code varchar(80),@path varchar(120),@action varchar(20),@zh nvarchar(80),@eng nvarchar(80),@arab nvarchar(80),
    @dir int,@root int,@crud int,@key varchar(100),@type int,@area int,@lt int,@permission varchar(100);
WHILE @seq<=6
BEGIN
    SELECT @code=Code,@path=Path,@action=Action,@zh=Zh,@eng=En,@arab=Ar FROM @seed WHERE Seq=@seq;
    SET @crud=NULL;
    SET @type=IIF(@seq=1,1,0);
    WHILE @type<=IIF(@seq>4,0,1)
    BEGIN
        SET @area=IIF(@type=0,@crudArea,@menuArea);
        SET @permission=CONCAT(@code,'.',IIF(@action='query','view',@action));
        SET @key=IIF(@type=0,@permission,@code);
        SET @lt=(SELECT Id FROM dbo.tb_Basc_LangText WITH(UPDLOCK,HOLDLOCK)
            WHERE AreaId=@area AND TextCode=@key AND IsDeleted=0);
        IF @lt IS NULL
        BEGIN
            INSERT dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
                VALUES(@area,@key,@key,@zh,@seq,0,0,'system',@now);
            SET @lt=SCOPE_IDENTITY();
            INSERT dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
                VALUES(@lt,@en,@eng,0,0,'system',@now),(@lt,@ar,@arab,0,0,'system',@now);
        END;
        IF @type=0
        BEGIN
            SET @crud=(SELECT Id FROM dbo.tb_Auth_CrudInfo WITH(UPDLOCK,HOLDLOCK)
                WHERE AppsId=@app AND CrudCode=@permission AND IsDeleted=0);
            IF @crud IS NULL
            BEGIN
                INSERT dbo.tb_Auth_CrudInfo(AppsId,ParentId,CrudCode,NameLtId,NameLtCn,CrudType,DataInfoId,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
                VALUES(@app,IIF(@seq>4,@root,0),@permission,@lt,@zh,IIF(@seq>4,3,2),0,@seq,0,0,'system',@now);
                SET @crud=SCOPE_IDENTITY();
            END;
            IF @seq=2 SET @root=@crud;
            IF NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudItem WHERE CrudInfoId=@crud AND ApiPath='/api'+@path AND IsDeleted=0)
                INSERT dbo.tb_Auth_CrudItem(ParentId,CrudInfoId,Method,Action,ApiPath,IsDeleted,CreatorId,CreatorNic,CreateTime)
                VALUES(0,@crud,CASE @action WHEN 'edit' THEN 'PUT' WHEN 'run' THEN 'POST' ELSE 'GET' END,@action,'/api'+@path,0,0,'system',@now);
        END
        ELSE
        BEGIN
            IF NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_AppsMenu WITH(UPDLOCK,HOLDLOCK) WHERE AppsId=@app AND MenuCode=@code AND IsDeleted=0)
                INSERT dbo.tb_Auth_AppsMenu(AppsId,ParentId,CrudInfoId,MenuCode,NameLtId,NameLtCn,MenuType,IconName,RoutePath,OpenType,
                    SortIndex,IsHided,AllowAny,IsDeleted,CreatorId,CreatorNic,CreateTime)
                VALUES(@app,IIF(@seq=1,@settings,@dir),@crud,@code,@lt,@zh,IIF(@seq=1,'dir','menu'),
                    CHOOSE(@seq,'ClockCircleOutlined','ScheduleOutlined','HistoryOutlined','FileSearchOutlined'),@path,0,
                    80+@seq,0,0,0,0,'system',@now);
            IF @seq=1 SET @dir=(SELECT Id FROM dbo.tb_Auth_AppsMenu WHERE AppsId=@app AND MenuCode='jobs' AND IsDeleted=0);
        END;
        SET @type+=1;
    END;
    SET @seq+=1;
END;
COMMIT;

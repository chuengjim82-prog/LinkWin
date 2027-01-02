-- LinkWinBase. No role grants are implied by installing the menu.
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBase' THROW 51000,'Wrong database',1;
BEGIN TRANSACTION;
DECLARE @app int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BASE' AND IsDeleted=0),
    @settings int,@menuArea int,@crudArea int,@en int,@ar int,@now datetime2(3)=SYSUTCDATETIME();
SELECT @settings=m.Id,@menuArea=t.AreaId FROM dbo.tb_Auth_AppsMenu m
JOIN dbo.tb_Basc_LangItem t ON t.Id=m.NameLtId
WHERE m.MenuCode='settings' AND m.AppsId=@app AND m.IsDeleted=0;
SELECT @crudArea=t.AreaId FROM dbo.tb_Auth_CrudInfo c JOIN dbo.tb_Basc_LangItem t ON t.Id=c.NameLtId
WHERE c.AppsId=@app AND c.CrudCode='settings.options.view' AND c.IsDeleted=0;
SELECT @en=Id FROM dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0;
SELECT @ar=Id FROM dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0;
IF @settings IS NULL OR @menuArea IS NULL OR @crudArea IS NULL OR @en IS NULL OR @ar IS NULL
    THROW 51001,'Missing settings menu or languages',1;

DECLARE @defs TABLE(seq int,code varchar(100),zh nvarchar(80),eng nvarchar(80),arab nvarchar(80),func int);
INSERT @defs(seq,code,zh,eng,arab) VALUES
(1,'settings.messages.view',N'查看消息管理',N'View messages',N'عرض الرسائل'),
(2,'settings.messages.send',N'发送消息',N'Send messages',N'إرسال الرسائل'),
(3,'settings.messages',N'消息管理',N'Message management',N'إدارة الرسائل');

DECLARE @seq int=1,@area int,@code varchar(100),@zh nvarchar(80),@eng nvarchar(80),
        @arab nvarchar(80),@lt int,@func int,@root int;
WHILE @seq<=3
BEGIN
    SELECT @code=code,@zh=zh,@eng=eng,@arab=arab FROM @defs WHERE seq=@seq;
    SET @area=IIF(@seq=3,@menuArea,@crudArea);
    SET @lt=(SELECT Id FROM dbo.tb_Basc_LangItem WITH(UPDLOCK,HOLDLOCK)
        WHERE AreaId=@area AND TextCode=@code AND IsDeleted=0);
    IF @lt IS NULL
    BEGIN
        INSERT dbo.tb_Basc_LangItem(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
            VALUES(@area,@code,@code,@zh,40,0,0,'system',@now);
        SET @lt=SCOPE_IDENTITY();
        DECLARE @insert nvarchar(max)=IIF(COL_LENGTH('dbo.tb_Basc_LangText','LangItemId') IS NOT NULL,
            N'INSERT dbo.tb_Basc_LangText(LangItemId,',N'INSERT dbo.tb_Basc_LangTextItem(LangTextId,')+
            N'LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
              VALUES(@lt,@en,@eng,0,0,''system'',@now),(@lt,@ar,@arab,0,0,''system'',@now)';
        EXEC sys.sp_executesql @insert,N'@lt int,@en int,@eng nvarchar(80),@ar int,@arab nvarchar(80),@now datetime2(3)',
            @lt,@en,@eng,@ar,@arab,@now;
    END;
    IF @seq<3
    BEGIN
        SET @func=(SELECT Id FROM dbo.tb_Auth_CrudInfo WITH(UPDLOCK,HOLDLOCK)
            WHERE AppsId=@app AND CrudCode=@code AND IsDeleted=0);
        IF @func IS NULL
        BEGIN
            INSERT dbo.tb_Auth_CrudInfo(AppsId,ParentId,CrudCode,NameLtId,NameLtCn,CrudType,DataInfoId,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
            VALUES(@app,ISNULL(@root,0),@code,@lt,@zh,IIF(@seq=1,2,3),0,40,0,0,'system',@now);
            SET @func=SCOPE_IDENTITY();
        END;
        IF NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudInfo WHERE Id=@func AND ParentId=ISNULL(@root,0) AND NameLtId=@lt)
            THROW 51002,'Message permission conflict',1;
        UPDATE @defs SET func=@func WHERE seq=@seq;
        IF @seq=1 SET @root=@func;
    END
    ELSE
    BEGIN
        IF NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_AppsMenu WITH(UPDLOCK,HOLDLOCK)
            WHERE AppsId=@app AND (MenuCode=@code OR RoutePath='/msg/manage') AND IsDeleted=0)
            INSERT dbo.tb_Auth_AppsMenu(AppsId,ParentId,CrudInfoId,MenuCode,NameLtId,NameLtCn,MenuType,IconName,RoutePath,OpenType,
                SortIndex,IsHided,AllowAny,IsDeleted,CreatorId,CreatorNic,CreateTime)
            VALUES(@app,@settings,@root,@code,@lt,@zh,'menu','NotificationOutlined','/msg/manage',0,40,0,0,0,0,'system',@now);
        IF NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_AppsMenu WHERE AppsId=@app AND MenuCode=@code AND ParentId=@settings
            AND RoutePath='/msg/manage' AND CrudInfoId=@root AND AllowAny=0 AND IsDeleted=0)
            THROW 51003,'Message menu conflict',1;
    END;
    SET @seq+=1;
END;
DECLARE @routes TABLE(seq int,verb varchar(10),path varchar(120));
INSERT @routes VALUES (1,'GET','/api/msg/manage'),(1,'GET','/api/msg/manage/apps'),
    (1,'GET','/api/msg/manage/{id}/receivers'),(2,'GET','/api/msg/manage/targets'),(2,'POST','/api/msg/message/send');
IF EXISTS(SELECT 1 FROM @routes r JOIN @defs d ON d.seq=r.seq
    JOIN dbo.tb_Auth_CrudItem i ON i.Method=r.verb AND i.ApiPath=r.path AND i.IsDeleted=0
    JOIN dbo.tb_Auth_CrudInfo f ON f.Id=i.CrudInfoId AND f.AppsId=@app AND f.IsDeleted=0
    WHERE f.Id<>d.func OR i.Action<>IIF(r.seq=1,'query','send'))
    THROW 51004,'Message route conflict',1;
INSERT dbo.tb_Auth_CrudItem(ParentId,CrudInfoId,Method,Action,ApiPath,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT 0,d.func,r.verb,IIF(r.seq=1,'query','send'),r.path,0,0,'system',@now FROM @routes r JOIN @defs d ON d.seq=r.seq
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudItem WITH(UPDLOCK,HOLDLOCK)
    WHERE CrudInfoId=d.func AND ApiPath=r.path AND Method=r.verb AND IsDeleted=0);
COMMIT;

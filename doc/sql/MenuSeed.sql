-- 在 LinkWinBase 完成 AppsMenuLanguage.sql 后安装。由各菜单脚本在事务内调用。
USE [LinkWinBase];
GO
CREATE OR ALTER PROCEDURE dbo.usp_LinkWinSeedMenu
    @AppCode varchar(50), @ParentCode varchar(50), @Code varchar(50),
    @Zh nvarchar(200), @En nvarchar(200), @Ar nvarchar(200),
    @Icon varchar(50), @Route varchar(200), @Sort int = NULL, @AllowAny bit = 0
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    IF DB_NAME()<>N'LinkWinBase' OR @@TRANCOUNT=0 THROW 51100,'Run in a LinkWinBase transaction',1;
    DECLARE @lock int;
    EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',@LockMode='Exclusive',
        @LockOwner='Transaction',@LockTimeout=10000;
    IF @lock<0 THROW 51101,'Language configuration busy',1;

    DECLARE @app int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode=@AppCode AND IsDeleted=0),
        @area int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaType=3 AND AreaCode='Auth.AppsMenu' AND IsDeleted=0),
        @english int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0),
        @arabic int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0),
        @creator int,@nick nvarchar(128),@now datetime=SYSUTCDATETIME(),@parent int=0,
        @type varchar(10)=CASE WHEN @Route IS NULL THEN 'dir' ELSE 'menu' END,
        @id int,@text int,@matches int,@error nvarchar(500)=CONCAT('Check menu ',@AppCode,' / ',@Code);
    SELECT TOP (1) @creator=Id,@nick=NickName FROM dbo.tb_Auth_User
        WHERE IsAdmin=1 AND IsDeleted=0 AND IsActived=1 ORDER BY Id;
    IF @app IS NULL OR @area IS NULL OR @creator IS NULL OR @english IS NULL OR @arabic IS NULL
        THROW 51102,'Missing app, active administrator, languages or Auth.AppsMenu data area',1;
    IF NULLIF(TRIM(@Code),'') IS NULL OR NULLIF(TRIM(@Zh),'') IS NULL OR
       NULLIF(TRIM(@En),'') IS NULL OR NULLIF(TRIM(@Ar),'') IS NULL THROW 51103,@error,1;

    IF @ParentCode IS NOT NULL
    BEGIN
        SET @parent=(SELECT Id FROM dbo.tb_Auth_AppsMenu WITH(UPDLOCK,HOLDLOCK)
            WHERE AppsId=@app AND MenuCode=@ParentCode AND MenuType='dir' AND IsDeleted=0);
        IF @parent IS NULL THROW 51104,@error,1;
    END;
    SELECT @matches=COUNT(*),@id=MIN(Id),@text=MIN(NameLtId)
        FROM dbo.tb_Auth_AppsMenu WITH(UPDLOCK,HOLDLOCK)
        WHERE AppsId=@app AND IsDeleted=0 AND (MenuCode=@Code OR (@Route IS NOT NULL AND RoutePath=@Route));
    IF @matches>1 THROW 51105,@error,1;
    IF @Sort IS NULL SELECT @Sort=ISNULL(MAX(SortIndex),0)+1 FROM dbo.tb_Auth_AppsMenu WITH(UPDLOCK,HOLDLOCK)
        WHERE AppsId=@app AND ParentId=@parent AND IsDeleted=0;
    IF @id IS NULL
    BEGIN
        -- 首页仅移动连续占用的排序号，已有首页不重新排序。
        IF @Route='/home'
        BEGIN
            DECLARE @gap int=1;
            WHILE EXISTS (SELECT 1 FROM dbo.tb_Auth_AppsMenu WITH(UPDLOCK,HOLDLOCK)
                WHERE AppsId=@app AND ParentId=0 AND IsDeleted=0 AND SortIndex=@gap)
                SET @gap+=1;
            UPDATE dbo.tb_Auth_AppsMenu SET SortIndex=SortIndex+1
                WHERE AppsId=@app AND ParentId=0 AND IsDeleted=0 AND SortIndex>=1 AND SortIndex<@gap;
        END;
        INSERT dbo.tb_Basc_LangItem(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
        VALUES(@area,CONCAT('Pending.',NEWID()),@Code,@Zh,@Sort,0,@creator,@nick,@now);
        SET @text=SCOPE_IDENTITY();
        INSERT dbo.tb_Auth_AppsMenu(AppsId,ParentId,MenuCode,NameLtId,NameLtCn,MenuType,IconName,RoutePath,
            SortIndex,OpenType,IsHided,AllowAny,IsDeleted,CreatorId,CreatorNic,CreateTime)
        VALUES(@app,@parent,@Code,@text,@Zh,@type,@Icon,@Route,@Sort,0,0,@AllowAny,0,@creator,@nick,@now);
        SET @id=SCOPE_IDENTITY();
        IF EXISTS(SELECT 1 FROM dbo.tb_Basc_LangItem WHERE AreaId=@area AND TextCode=CONCAT('Name.',@id) AND IsDeleted=0)
            THROW 51106,@error,1;
        UPDATE dbo.tb_Basc_LangItem SET TextCode=CONCAT('Name.',@id) WHERE Id=@text;
    END
    ELSE
    BEGIN
        IF NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_AppsMenu m JOIN dbo.tb_Basc_LangItem t ON t.Id=m.NameLtId
            WHERE m.Id=@id AND m.MenuCode=@Code AND m.MenuType=@type AND ISNULL(m.RoutePath,'')=ISNULL(@Route,'')
              AND t.AreaId=@area AND t.IsDeleted=0 AND t.TextCode=CONCAT('Name.',@id)
              AND (@Code NOT IN ('dev','dev.components','dev.guide','logs','logs.login','logs.access','logs.operation',
                  'logs.exception','logs.data-change','i18n','i18n.languages','i18n.texts') OR m.AllowAny=0))
            OR EXISTS(SELECT 1 FROM dbo.tb_Auth_AppsMenu WHERE NameLtId=@text AND Id<>@id AND IsDeleted=0)
            THROW 51107,@error,1;
        -- 旧版海运订单为一级菜单。只调整父级和排序，保留原 ID 和授权。
        IF @Code='bzss.sea-orders' AND @ParentCode='bzss.orders'
            UPDATE dbo.tb_Auth_AppsMenu SET ParentId=@parent,SortIndex=@Sort WHERE Id=@id AND ParentId=0;
        IF EXISTS(SELECT 1 FROM dbo.tb_Auth_AppsMenu WHERE Id=@id AND ParentId<>@parent)
            THROW 51108,@error,1;
    END;

    -- 已有菜单以实际中文原文为准。
    IF COL_LENGTH('dbo.tb_Auth_AppsMenu','NameLtCn') IS NOT NULL
        EXEC sys.sp_executesql N'UPDATE m SET NameLtCn=t.DefaultVal
            FROM dbo.tb_Auth_AppsMenu m JOIN dbo.tb_Basc_LangItem t ON t.Id=m.NameLtId
            WHERE m.Id=@menu AND (m.NameLtCn IS NULL OR DATALENGTH(CONVERT(nvarchar(250),m.NameLtCn))<>DATALENGTH(t.DefaultVal)
                OR CONVERT(varbinary(500),CONVERT(nvarchar(250),m.NameLtCn))<>CONVERT(varbinary(500),t.DefaultVal));',
            N'@menu int',@id;

    -- 中文已被人工调整时，不用旧文案对应的译文填空。
    INSERT dbo.tb_Basc_LangText(LangItemId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT @text,v.LanguageId,v.Val,0,@creator,@nick,@now
    FROM (VALUES(@english,@En),(@arabic,@Ar)) v(LanguageId,Val)
    WHERE EXISTS(SELECT 1 FROM dbo.tb_Basc_LangItem WHERE Id=@text AND DefaultVal=@Zh)
      AND NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangText WHERE LangItemId=@text AND LanguageId=v.LanguageId AND IsDeleted=0);
END;

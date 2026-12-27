-- 在 LinkWinBzss 执行。原地迁移，保留定义、语言、菜单和授权记录的主键。
SET XACT_ABORT ON;
SET NOCOUNT ON;
SET LOCK_TIMEOUT 10000;
IF DB_NAME()<>N'LinkWinBzss' THROW 51000,'Expected LinkWinBzss',1;
BEGIN TRY
    BEGIN TRAN;
    IF OBJECT_ID('dbo.tb_Base_Serv5Status','U') IS NULL
    BEGIN
        IF OBJECT_ID('dbo.tb_Order_DefStatus','U') IS NULL OR COL_LENGTH('dbo.tb_Base_Serv4ItemStatus','DefStatusId') IS NULL
            THROW 51001,'Unexpected source schema',1;
        DECLARE @v nvarchar(max)=OBJECT_DEFINITION(OBJECT_ID('dbo.vw_Order_DefStatus')),
                @link nvarchar(max)=OBJECT_DEFINITION(OBJECT_ID('dbo.vw_Base_Serv4ItemStatus'));
        IF @v IS NULL OR @link IS NULL OR CHARINDEX('a.DefStatusId,',@link)=0
            THROW 51002,'Check source view definitions',1;
        EXEC sys.sp_rename 'dbo.tb_Order_DefStatus','tb_Base_Serv5Status';
        EXEC sys.sp_rename 'dbo.tb_Base_Serv4ItemStatus.DefStatusId','ServStatusId','COLUMN';
        IF OBJECT_ID('dbo.PK_TB_ORDER_DEFSTATUS','PK') IS NOT NULL
            EXEC sys.sp_rename 'dbo.PK_TB_ORDER_DEFSTATUS','PK_TB_BASE_SERV5STATUS','OBJECT';
        IF INDEXPROPERTY(OBJECT_ID('dbo.tb_Base_Serv5Status'),'IX_tb_Order_DefStatus_ServKindId3','IndexId') IS NOT NULL
            EXEC sys.sp_rename 'dbo.tb_Base_Serv5Status.IX_tb_Order_DefStatus_ServKindId3','IX_tb_Base_Serv5Status_ServKindId3','INDEX';
        IF INDEXPROPERTY(OBJECT_ID('dbo.tb_Base_Serv5Status'),'IX_tb_Order_DefStatus_IsDeleted','IndexId') IS NOT NULL
            EXEC sys.sp_rename 'dbo.tb_Base_Serv5Status.IX_tb_Order_DefStatus_IsDeleted','IX_tb_Base_Serv5Status_IsDeleted','INDEX';
        IF INDEXPROPERTY(OBJECT_ID('dbo.tb_Base_Serv4ItemStatus'),'IX_tb_Base_Serv4ItemStatus_DefStatusId','IndexId') IS NOT NULL
            EXEC sys.sp_rename 'dbo.tb_Base_Serv4ItemStatus.IX_tb_Base_Serv4ItemStatus_DefStatusId','IX_tb_Base_Serv4ItemStatus_ServStatusId','INDEX';

        -- 继续使用原视图的连接条件，包含已删除的关联资料。兼容旧版列表读取。
        EXEC('CREATE SYNONYM dbo.tb_Order_DefStatus FOR dbo.tb_Base_Serv5Status');
        EXEC sys.sp_rename 'dbo.vw_Order_DefStatus','vw_Base_Serv5Status','OBJECT';
        SET @v=REPLACE(@v,'Order_DefStatus','Base_Serv5Status');
        SET @v=N'ALTER VIEW '+SUBSTRING(@v,CHARINDEX('VIEW ',@v)+5,LEN(@v));
        EXEC sys.sp_executesql @v;
        EXEC('CREATE SYNONYM dbo.vw_Order_DefStatus FOR dbo.vw_Base_Serv5Status');
        SET @link=REPLACE(REPLACE(@link,'tb_Order_DefStatus','tb_Base_Serv5Status'),'DefStatusId','ServStatusId');
        SET @link=REPLACE(@link,'a.ServStatusId,','a.ServStatusId, a.ServStatusId AS DefStatusId,');
        SET @link=N'ALTER VIEW '+SUBSTRING(@link,CHARINDEX('VIEW ',@link)+5,LEN(@link));
        EXEC sys.sp_executesql @link;
    END;
    IF COL_LENGTH('dbo.tb_Base_Serv4ItemStatus','ServStatusId') IS NULL OR OBJECT_ID('dbo.vw_Base_Serv5Status','V') IS NULL
        THROW 51003,'Incomplete status schema',1;
    EXEC(N'SELECT TOP 0 v.Id,s.ServStatusId FROM dbo.vw_Base_Serv5Status v LEFT JOIN dbo.vw_Base_Serv4ItemStatus s ON s.ServStatusId=v.Id');

    DECLARE @app int=(SELECT Id FROM LinkWinBase.dbo.tb_Auth_AppsInfo WHERE AppsCode='BZSS' AND IsDeleted=0);
    DECLARE @parent int=(SELECT Id FROM LinkWinBase.dbo.tb_Auth_AppsMenu WHERE AppsId=@app AND MenuCode='bzss.serv' AND IsDeleted=0),
            @menu int=(SELECT Id FROM LinkWinBase.dbo.tb_Auth_AppsMenu WHERE AppsId=@app AND MenuCode IN ('bzss.order-statuses','bzss.serv5-statuses') AND IsDeleted=0);
    IF @parent IS NULL OR @menu IS NULL THROW 51004,'Missing service or status menu',1;
    UPDATE LinkWinBase.dbo.tb_Auth_AppsMenu SET ParentId=@parent,MenuCode='bzss.serv5-statuses',
        RoutePath='/base/serv5-status',SortIndex=45 WHERE Id=@menu;
    UPDATE LinkWinBase.dbo.tb_Basc_LangArea SET AreaCode='Base.Serv5Status',AreaName=N'业务状态定义'
        WHERE AppsId=@app AND AreaCode='Order.DefStatus' AND IsDeleted=0;
    IF (SELECT COUNT(*) FROM LinkWinBase.dbo.tb_Basc_LangArea WHERE AppsId=@app AND AreaCode='Base.Serv5Status' AND IsDeleted=0)<>1
        THROW 51005,'Check status language area',1;
    UPDATE LinkWinBase.dbo.tb_Basc_LangArea SET AreaName=N'业务状态定义页面'
        WHERE AreaCode='Page.OrderStatus' AND AreaName=N'订单状态页面' AND IsDeleted=0;
    DECLARE @names TABLE(Id int PRIMARY KEY,zh nvarchar(100),en nvarchar(100),ar nvarchar(100));
    INSERT @names SELECT NameLtId,N'业务状态定义',N'Business Status Definitions',N'تعريفات حالات الأعمال'
        FROM LinkWinBase.dbo.tb_Auth_AppsMenu WHERE Id=@menu;
    INSERT @names SELECT t.Id,x.zh,x.en,x.ar FROM LinkWinBase.dbo.tb_Basc_LangText t
        JOIN LinkWinBase.dbo.tb_Basc_LangArea a ON a.Id=t.AreaId
        JOIN (VALUES ('Common.Form','OrderStatus',N'业务状态定义',N'Business status definition',N'تعريف حالة العمل'),
                     ('Page.OrderStatus','Edit',N'编辑业务状态定义',N'Edit business status definition',N'تعديل تعريف حالة العمل'),
                     ('Page.OrderStatus','Create',N'新增业务状态定义',N'Add business status definition',N'إضافة تعريف حالة العمل'))
             x(area,code,zh,en,ar) ON x.area=a.AreaCode AND x.code=t.TextCode
        WHERE t.IsDeleted=0 AND a.IsDeleted=0 AND a.AppsId IN (0,@app) AND t.DefaultVal LIKE N'%订单状态';
    UPDATE t SET DefaultVal=x.zh,TextName=CASE WHEN TextName='bzss.order-statuses' THEN 'bzss.serv5-statuses' ELSE TextName END
        FROM LinkWinBase.dbo.tb_Basc_LangText t JOIN @names x ON t.Id=x.Id;
    UPDATE i SET LangTextVal=CASE l.LangCode WHEN 'en' THEN x.en WHEN 'ar' THEN x.ar ELSE x.zh END
        FROM LinkWinBase.dbo.tb_Basc_LangTextItem i JOIN @names x ON i.LangTextId=x.Id
        JOIN LinkWinBase.dbo.tb_Basc_Language l ON i.LanguageId=l.Id
        WHERE l.LangCode IN ('en','ar','zh') AND i.IsDeleted=0;
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;

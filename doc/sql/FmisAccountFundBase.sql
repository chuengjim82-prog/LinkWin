-- 连接 LinkWinFmis，停止旧 FMIS 服务后执行。与 LinkWinBase 在同一实例。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinFmis' THROW 51200, N'请在 LinkWinFmis 执行', 1;

BEGIN TRY
    BEGIN TRANSACTION;
    DECLARE @old int=OBJECT_ID(N'dbo.tb_Fins_FundAccount', N'U'),
            @target int=OBJECT_ID(N'dbo.tb_Base_AccountFund', N'U');
    IF @old IS NULL AND @target IS NULL THROW 51201, N'未找到资金账户表', 1;
    IF @old IS NOT NULL
    BEGIN
        IF OBJECT_ID(N'dbo.tb_Base_AccountFund') IS NOT NULL THROW 51202, N'新旧表名同时存在', 1;
        IF EXISTS (SELECT 1 FROM sys.sql_expression_dependencies d
            WHERE d.referenced_id=@old AND d.referencing_id<>@old
              AND NOT EXISTS (SELECT 1 FROM sys.check_constraints c
                  WHERE c.object_id=d.referencing_id AND c.parent_object_id=@old))
            THROW 51203, N'请先核对依赖旧表的对象', 1;
        EXEC sys.sp_rename N'dbo.tb_Fins_FundAccount', N'tb_Base_AccountFund', N'OBJECT';
        SET @target=OBJECT_ID(N'dbo.tb_Base_AccountFund', N'U');
        IF @target IS NULL OR @target<>@old THROW 51204, N'资金账户对象标识已变更', 1;
    END;

    -- 主键改名时 SQL Server 会同时修改对应的聚集索引。
    DECLARE @before sysname, @after sysname, @kind varchar(10), @qualified nvarchar(400);
    DECLARE objects_to_rename CURSOR LOCAL FAST_FORWARD FOR
        SELECT * FROM (VALUES
            ('PK_TB_FINS_FUNDACCOUNT','PK_TB_BASE_ACCOUNTFUND','OBJECT'),
            ('DF_FundAccount_Statusi','DF_AccountFund_Statusi','OBJECT'),
            ('DF_FundAccount_FrozenAmount','DF_AccountFund_FrozenAmount','OBJECT'),
            ('CK_FundAccount_FrozenAmount','CK_AccountFund_FrozenAmount','OBJECT'),
            ('CK_FundAccount_Status','CK_AccountFund_Status','OBJECT'),
            ('IX_tb_Fins_FundAccount_IsDeleted','IX_tb_Base_AccountFund_IsDeleted','INDEX'),
            ('IX_FundAccount_Company_Status','IX_AccountFund_Company_Status','INDEX')
        ) x(OldName,NewName,Kind);
    OPEN objects_to_rename;
    FETCH NEXT FROM objects_to_rename INTO @before,@after,@kind;
    WHILE @@FETCH_STATUS=0
    BEGIN
        IF (@kind='OBJECT' AND EXISTS(SELECT 1 FROM sys.objects WHERE parent_object_id=@target AND name=@before))
           OR (@kind='INDEX' AND EXISTS(SELECT 1 FROM sys.indexes WHERE object_id=@target AND name=@before))
        BEGIN
            SET @qualified=IIF(@kind='INDEX',N'dbo.tb_Base_AccountFund.',N'dbo.')+QUOTENAME(@before);
            EXEC sys.sp_rename @qualified,@after,@kind;
        END;
        FETCH NEXT FROM objects_to_rename INTO @before,@after,@kind;
    END;
    CLOSE objects_to_rename;
    DEALLOCATE objects_to_rename;

    USE LinkWinBase;
    DECLARE @app int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='FMIS' AND IsDeleted=0);
    IF @app IS NULL THROW 51205, N'未找到 FMIS 应用', 1;
    DECLARE @oldPage varchar(80)='/fins/fund-account', @newPage varchar(80)='/base/account-fund',
            @oldApi varchar(80)='/api/fins/fund-account', @newApi varchar(80)='/api/base/account-fund';

    DECLARE @oldArea varchar(50)='Fins.FundAccount';
    IF EXISTS (SELECT 1 FROM dbo.tb_Auth_AppsMenu WITH(UPDLOCK,HOLDLOCK)
        WHERE AppsId=@app AND IsDeleted=0 AND RoutePath='/bzss/account-fund')
    BEGIN
        SET @oldPage='/bzss/account-fund';
        SET @oldApi='/api/bzss/account-fund';
        SET @oldArea='Bzss.AccountFund';
    END;

    IF (SELECT COUNT(*) FROM dbo.tb_Auth_AppsMenu WITH(UPDLOCK,HOLDLOCK)
        WHERE AppsId=@app AND IsDeleted=0 AND (MenuCode IN ('fmis.fund-account','fmis.account-fund')
            OR RoutePath IN (@oldPage,@newPage))) > 1
        THROW 51206, N'资金账户菜单冲突', 1;
    IF EXISTS (SELECT 1 FROM dbo.tb_Auth_CrudInfo WITH(UPDLOCK,HOLDLOCK)
        WHERE AppsId=@app AND IsDeleted=0 AND (CrudCode LIKE 'fund-account.%' OR CrudCode LIKE 'account-fund.%')
        GROUP BY REPLACE(CrudCode,'fund-account.','account-fund.') HAVING COUNT(*)>1)
        THROW 51207, N'资金账户功能编码冲突', 1;
    IF EXISTS (SELECT 1 FROM dbo.tb_Auth_CrudItem i WITH(UPDLOCK,HOLDLOCK)
        JOIN dbo.tb_Auth_CrudInfo f ON f.Id=i.CrudInfoId AND f.IsDeleted=0
        WHERE f.AppsId=@app AND i.IsDeleted=0 AND
            (i.ApiPath IN (@oldApi,@newApi) OR i.ApiPath LIKE @oldApi+'/%' OR i.ApiPath LIKE @newApi+'/%')
        GROUP BY i.Method,REPLACE(i.ApiPath,@oldApi,@newApi) HAVING COUNT(*)>1)
        THROW 51208, N'资金账户接口映射冲突', 1;

    DECLARE @areas TABLE(OldCode varchar(50),NewCode varchar(50));
    INSERT @areas VALUES ('Page.FundAccount','Page.AccountFund'),(@oldArea,'Base.AccountFund');
    IF EXISTS (SELECT 1 FROM dbo.tb_Basc_LangArea a WITH(UPDLOCK,HOLDLOCK)
        JOIN @areas x ON a.AreaCode IN (x.OldCode,x.NewCode)
        WHERE a.AppsId=@app AND a.IsDeleted=0 GROUP BY x.NewCode HAVING COUNT(*)>1)
        THROW 51209, N'资金账户语言模块冲突', 1;

    -- 只更新原记录，不重建菜单、权限、语言项或角色授权。
    UPDATE dbo.tb_Auth_AppsMenu SET MenuCode='fmis.account-fund',RoutePath=@newPage
        WHERE AppsId=@app AND IsDeleted=0 AND MenuCode IN ('fmis.fund-account','fmis.account-fund') AND RoutePath=@oldPage;
    UPDATE dbo.tb_Auth_AppsMenu SET Redirect=@newPage
        WHERE AppsId=@app AND IsDeleted=0 AND Redirect=@oldPage;
    UPDATE dbo.tb_Auth_CrudInfo SET CrudCode=REPLACE(CrudCode,'fund-account.','account-fund.')
        WHERE AppsId=@app AND IsDeleted=0 AND CrudCode LIKE 'fund-account.%';
    UPDATE i SET ApiPath=REPLACE(i.ApiPath,@oldApi,@newApi)
        FROM dbo.tb_Auth_CrudItem i JOIN dbo.tb_Auth_CrudInfo f ON f.Id=i.CrudInfoId AND f.IsDeleted=0
        WHERE f.AppsId=@app AND i.IsDeleted=0 AND (i.ApiPath=@oldApi OR i.ApiPath LIKE @oldApi+'/%');
    UPDATE a SET AreaCode=x.NewCode FROM dbo.tb_Basc_LangArea a JOIN @areas x ON a.AreaCode=x.OldCode
        WHERE a.AppsId=@app AND a.IsDeleted=0;
    UPDATE t SET TextName=REPLACE(t.TextName,'fund-account','account-fund')
        FROM dbo.tb_Basc_LangItem t
        WHERE t.IsDeleted=0 AND (
            (t.TextName='fmis.fund-account' AND EXISTS (SELECT 1 FROM dbo.tb_Auth_AppsMenu m
                WHERE m.AppsId=@app AND m.NameLtId=t.Id AND m.MenuCode='fmis.account-fund' AND m.IsDeleted=0))
            OR (t.TextName LIKE 'fund-account.%' AND EXISTS (SELECT 1 FROM dbo.tb_Auth_CrudInfo f
                WHERE f.AppsId=@app AND f.NameLtId=t.Id AND f.CrudCode LIKE 'account-fund.%' AND f.IsDeleted=0)));
    IF EXISTS (SELECT 1 FROM dbo.tb_Auth_AppsMenu WHERE AppsId=@app AND IsDeleted=0
        AND (RoutePath=@oldPage OR MenuCode='fmis.fund-account'))
        THROW 51210, N'旧菜单编码与地址不匹配', 1;
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;

SET XACT_ABORT ON;
IF DB_NAME()<>'LinkWinFmis' THROW 52400,N'请连接 LinkWinFmis',1;
BEGIN TRAN;
-- 仅兼容本轮开发期间的空表，存在数据时禁止删除旧列。
IF COL_LENGTH('dbo.tb_Base_FundItem','NameEn') IS NOT NULL
BEGIN
    IF EXISTS(SELECT 1 FROM dbo.tb_Base_FundItem WITH(TABLOCKX,HOLDLOCK))
        THROW 52401,N'请先迁移已有资金项目名称',1;
    EXEC(N'ALTER TABLE dbo.tb_Base_FundItem ADD NameLtId int NOT NULL UNIQUE,NameLtCn nvarchar(250) NOT NULL;
           ALTER TABLE dbo.tb_Base_FundItem DROP COLUMN Name,NameEn,NameAr;');
END;
DECLARE @app int=(SELECT Id FROM LinkWinBase.dbo.tb_Auth_AppsInfo WHERE AppsCode='FMIS' AND IsDeleted=0);
IF @app IS NULL THROW 52402,N'未登记财务应用',1;
IF NOT EXISTS(SELECT 1 FROM LinkWinBase.dbo.tb_Basc_LangArea WITH(UPDLOCK,HOLDLOCK)
    WHERE AppsId=@app AND AreaCode='Base.FundItem' AND AreaType=3 AND IsDeleted=0)
    INSERT LinkWinBase.dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT TOP(1) @app,0,3,'Base.FundItem',N'资金收支项目',10,0,Id,NickName,SYSUTCDATETIME()
    FROM LinkWinBase.dbo.tb_Auth_User WHERE IsAdmin=1 AND IsActived=1 AND IsDeleted=0 ORDER BY Id;
COMMIT;

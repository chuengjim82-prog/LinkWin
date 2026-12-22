-- 适用于尚未录入参数的环境。先停旧版写入，原表归档，已有数据时拒绝执行。
USE LinkWinBase;
SET XACT_ABORT ON;
SET NOCOUNT ON;
BEGIN TRY
 BEGIN TRANSACTION;
 IF EXISTS (SELECT 1 FROM LinkWinBzss.dbo.tb_Basc_Parameter WITH(TABLOCKX,HOLDLOCK))
    THROW 51000,N'参数表已有数据，请先确定原记录编码和所属应用',1;
 DECLARE @base int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BASE' AND IsDeleted=0),
         @bz int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BZSS' AND IsDeleted=0);
 DECLARE @parent int=(SELECT Id FROM dbo.tb_Auth_AppsMenu WHERE AppsId=@base AND MenuCode='settings' AND IsDeleted=0);
 IF @parent IS NULL OR @bz IS NULL OR OBJECT_ID('dbo.tb_Basc_Parameter') IS NOT NULL
    THROW 51001,N'请核对应用、菜单和目标表',1;
 CREATE TABLE dbo.tb_Basc_Parameter(
    Id int IDENTITY(1,1) NOT NULL PRIMARY KEY,
    AppsId int NOT NULL DEFAULT(0) CHECK(AppsId>=0),
    ParamCode nvarchar(100) NOT NULL CHECK(LEN(LTRIM(ParamCode))>0),
    ParamName nvarchar(250) NOT NULL CHECK(LEN(LTRIM(ParamName))>0),
    ParamValue nvarchar(250) NULL, ParamType nvarchar(50) NULL,
    IsSysParam bit NOT NULL DEFAULT(0), SortIndex int NOT NULL DEFAULT(0),
    Remark nvarchar(255) NULL, IsDeleted bit NOT NULL DEFAULT(0),
    CreatorId int NOT NULL, CreatorNic nvarchar(50) NOT NULL, CreateTime datetime NOT NULL,
    UpdaterId int NULL, UpdaterNic nvarchar(50) NULL, UpdateTime datetime NULL,
    DeleterId int NULL, DeleterNic nvarchar(50) NULL, DeleteTime datetime NULL
 );
 CREATE UNIQUE INDEX UX_Parameter_AppsCode ON dbo.tb_Basc_Parameter(AppsId,ParamCode) WHERE IsDeleted=0;
 CREATE INDEX IX_Parameter_List ON dbo.tb_Basc_Parameter(IsDeleted,SortIndex,Id);
 UPDATE dbo.tb_Auth_AppsMenu SET AppsId=@base,ParentId=@parent,MenuCode='settings.parameters',
    RoutePath='/basc/parameters',SortIndex=30
 WHERE AppsId=@bz AND MenuCode='bzss.parameters' AND IsDeleted=0;
 IF @@ROWCOUNT<>1 THROW 51002,N'系统参数菜单异常',1;
 UPDATE m SET IsHided=1 FROM dbo.tb_Auth_AppsMenu m
 WHERE m.AppsId=@bz AND m.MenuCode='bzss.settings' AND m.IsDeleted=0
   AND NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_AppsMenu c WHERE c.ParentId=m.Id AND c.IsDeleted=0);
 EXEC LinkWinBzss.sys.sp_rename 'dbo.tb_Basc_Parameter','archive_Basc_Parameter','OBJECT';
 COMMIT TRANSACTION;
END TRY
BEGIN CATCH
 IF @@TRANCOUNT>0 ROLLBACK TRANSACTION;
 THROW;
END CATCH;

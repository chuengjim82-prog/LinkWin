-- 同一 SQL Server 实例。暂停旧版选项写入后执行一次，原表保留为归档。
USE LinkWinBase;
SET XACT_ABORT ON;
SET NOCOUNT ON;
BEGIN TRY
 BEGIN TRANSACTION;
 DECLARE @bz int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BZSS' AND IsDeleted=0),
         @base int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BASE' AND IsDeleted=0);
 DECLARE @parent int=(SELECT Id FROM dbo.tb_Auth_CrudMenu WHERE AppsId=@base AND MenuCode='settings' AND IsDeleted=0);
 IF @parent IS NULL OR @bz IS NULL OR OBJECT_ID('dbo.tb_Basc_OptionKind') IS NOT NULL OR OBJECT_ID('dbo.tb_Basc_OptionItem') IS NOT NULL
    THROW 51000,N'请核对应用、菜单或已存在的目标表',1;
 SELECT * INTO dbo.tb_Basc_OptionKind FROM LinkWinBzss.dbo.tb_Basc_OptionKind WITH(TABLOCKX,HOLDLOCK);
 SELECT * INTO dbo.tb_Basc_OptionItem FROM LinkWinBzss.dbo.tb_Basc_OptionItem WITH(TABLOCKX,HOLDLOCK);
 IF COLUMNPROPERTY(OBJECT_ID('dbo.tb_Basc_OptionKind'),'Id','IsIdentity')<>1 OR COLUMNPROPERTY(OBJECT_ID('dbo.tb_Basc_OptionItem'),'Id','IsIdentity')<>1
    THROW 51001,N'主键自增属性丢失',1;
 ALTER TABLE dbo.tb_Basc_OptionKind ADD PRIMARY KEY CLUSTERED(Id);
 ALTER TABLE dbo.tb_Basc_OptionItem ADD PRIMARY KEY CLUSTERED(Id);
 ALTER TABLE dbo.tb_Basc_OptionKind ADD AppsId int NOT NULL CONSTRAINT DF_OptionKind_AppsId DEFAULT(0) WITH VALUES;
 EXEC sys.sp_executesql N'UPDATE dbo.tb_Basc_OptionKind SET AppsId=@bz;
 CREATE UNIQUE INDEX UX_OptionKind_AppsCode ON dbo.tb_Basc_OptionKind(AppsId,KindCode) WHERE IsDeleted=0;
 CREATE INDEX IX_OptionKind_List ON dbo.tb_Basc_OptionKind(IsDeleted,SortIndex,Id);',N'@bz int',@bz;
 CREATE INDEX IX_OptionItem_List ON dbo.tb_Basc_OptionItem(KindId,IsDeleted,SortIndex,Id);
 ALTER TABLE dbo.tb_Basc_OptionItem ADD CONSTRAINT FK_OptionItem_Kind FOREIGN KEY(KindId) REFERENCES dbo.tb_Basc_OptionKind(Id);
 IF EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaCode IN ('Basc.OptionKind','Basc.OptionItem') AND IsDeleted=0)
    THROW 51002,N'已存在同名公共语言模块',1;
 UPDATE dbo.tb_Basc_LangArea SET AppsId=0 WHERE AppsId=@bz AND AreaType=3 AND ParentId=0 AND IsDeleted=0 AND AreaCode IN ('Basc.OptionKind','Basc.OptionItem');
 IF @@ROWCOUNT<>2 THROW 51003,N'未匹配到两个原语言模块',1;
 IF EXISTS(SELECT 1 FROM (SELECT NameLtId,'Basc.OptionKind' Code FROM dbo.tb_Basc_OptionKind WHERE IsDeleted=0
          UNION ALL SELECT NameLtId,'Basc.OptionItem' FROM dbo.tb_Basc_OptionItem WHERE IsDeleted=0) v
          WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangText t JOIN dbo.tb_Basc_LangArea a ON a.Id=t.AreaId
          WHERE t.Id=v.NameLtId AND t.IsDeleted=0 AND a.AppsId=0 AND a.AreaCode=v.Code AND a.IsDeleted=0))
    THROW 51004,N'名称关联异常',1;
 UPDATE dbo.tb_Auth_CrudMenu SET AppsId=@base, ParentId=@parent, MenuCode='settings.options', RoutePath='/basc/options', SortIndex=20
 WHERE AppsId=@bz AND MenuCode='bzss.options' AND IsDeleted=0;
 IF @@ROWCOUNT<>1 THROW 51005,N'选项菜单异常',1;
 EXEC LinkWinBzss.sys.sp_rename 'dbo.tb_Basc_OptionItem','archive_Basc_OptionItem','OBJECT';
 EXEC LinkWinBzss.sys.sp_rename 'dbo.tb_Basc_OptionKind','archive_Basc_OptionKind','OBJECT';
 COMMIT TRANSACTION;
END TRY
BEGIN CATCH
 IF @@TRANCOUNT>0 ROLLBACK TRANSACTION;
 THROW;
END CATCH;

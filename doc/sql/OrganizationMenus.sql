-- LinkWinBase，先安装同目录 MenuSeed.sql。重复执行保留已有菜单和翻译。
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBase' THROW 51130,'Expected LinkWinBase',1;
BEGIN TRANSACTION;
EXEC dbo.usp_LinkWinSeedMenu 'BASE',NULL,'organization',N'组织架构',N'Organization',N'الهيكل التنظيمي','ApartmentOutlined',NULL,4,0;
EXEC dbo.usp_LinkWinSeedMenu 'BASE','organization','organization.departments',N'组织部门',N'Departments',N'الأقسام','ClusterOutlined','/auth/departments',1,0;
EXEC dbo.usp_LinkWinSeedMenu 'BASE','organization','organization.employees',N'员工管理',N'Employees',N'الموظفون','TeamOutlined','/auth/employees',2,0;

IF NOT EXISTS (SELECT 1 FROM dbo.tb_Basc_LangArea WITH (UPDLOCK,HOLDLOCK)
               WHERE AppsId=0 AND AreaCode='Auth.Department' AND IsDeleted=0)
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT TOP (1) 0,0,3,'Auth.Department',N'部门名称',0,0,Id,NickName,SYSUTCDATETIME()
    FROM dbo.tb_Auth_User WHERE IsDeleted=0 AND IsAdmin=1 AND IsActived=1 ORDER BY Id;
IF (SELECT COUNT(*) FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaType=3 AND AreaCode='Auth.Department' AND IsDeleted=0)<>1
    THROW 51131,'Check Auth.Department',1;
COMMIT;

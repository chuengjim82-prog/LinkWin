-- 由 NameLtCn.sql 和 NameLtCnCheck.sql 共用。只覆盖已审核的业务表，不处理归档表。
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id=OBJECT_ID('dbo.tb_Basc_LangItem')
    AND name='DefaultVal' AND TYPE_NAME(user_type_id)='nvarchar' AND max_length=500)
    THROW 51203,N'DefaultVal 类型或长度已变化，请重新核对。',1;
DECLARE @targets TABLE (DbName sysname, TableName sysname, PRIMARY KEY(DbName,TableName));
INSERT @targets VALUES
('LinkWinBase','tb_Auth_AppsInfo'),
('LinkWinBase','tb_Auth_AppsMenu'),
('LinkWinBase','tb_Auth_BaseRole'),
('LinkWinBase','tb_Auth_CrudField'),
('LinkWinBase','tb_Auth_CrudInfo'),
('LinkWinBase','tb_Auth_CrudRole'),
('LinkWinBase','tb_Auth_DataInfo'),
('LinkWinBase','tb_Auth_DataRole'),
('LinkWinBase','tb_Auth_Department'),
('LinkWinBase','tb_Basc_City'),
('LinkWinBase','tb_Basc_Country'),
('LinkWinBase','tb_Basc_Currency'),
('LinkWinBase','tb_Basc_OptionItem'),
('LinkWinBase','tb_Basc_OptionKind'),
('LinkWinBzss','tb_Base_CustPort'),
('LinkWinBzss','tb_Base_Serv1Kind'),
('LinkWinBzss','tb_Base_Serv2Type'),
('LinkWinBzss','tb_Base_Serv3Name'),
('LinkWinBzss','tb_Base_Serv4Item'),
('LinkWinBzss','tb_Base_Serv5Attn'),
('LinkWinBzss','tb_Base_Serv6Status'),
('LinkWinBzss','tb_Base_Supplier'),
('LinkWinBzss','tb_Finis_FeeItem'),
('LinkWinBzss','tb_Finis_FeeUnit'),
('LinkWinDocs','tb_OcrAi_AiModel'),
('LinkWinDocs','tb_OcrAi_AiProvider'),
('LinkWinDocs','tb_OcrAi_Profile');

IF OBJECT_ID('LinkWinBzss.dbo.tb_Base_PodPort','U') IS NOT NULL
    INSERT @targets VALUES('LinkWinBzss','tb_Base_PodPort');
IF OBJECT_ID('LinkWinBzss.dbo.tb_Base_DlvRoute','U') IS NOT NULL
    INSERT @targets VALUES('LinkWinBzss','tb_Base_DlvRoute');

IF OBJECT_ID('LinkWinBzss.dbo.tb_Base_CityStation','U') IS NOT NULL
    INSERT @targets VALUES('LinkWinBzss','tb_Base_CityStation');

DECLARE @report TABLE (Target sysname, RowsChecked bigint, Updated bigint, Missing bigint, Mismatch bigint);
DECLARE @db sysname,@tbl sysname,@target nvarchar(400),@sql nvarchar(max),@problem nvarchar(500),
    @count bigint,@updated bigint,@missing bigint,@mismatch bigint;
DECLARE targets CURSOR LOCAL FAST_FORWARD FOR SELECT DbName,TableName FROM @targets ORDER BY DbName,TableName;
OPEN targets;
FETCH NEXT FROM targets INTO @db,@tbl;
WHILE @@FETCH_STATUS=0
BEGIN
    SET @target=QUOTENAME(@db)+N'.dbo.'+QUOTENAME(@tbl);
    SET @problem=N'名称列定义不符合预期：'+@target;
    IF COL_LENGTH(@target,'NameLtId') IS NULL THROW 51204,@problem,1;
    IF @apply=1 AND COL_LENGTH(@target,'NameLtCn') IS NULL
    BEGIN
        SET @sql=N'ALTER TABLE '+@target+N' ADD NameLtCn nvarchar(250) COLLATE Chinese_PRC_CI_AS NULL;';
        EXEC sys.sp_executesql @sql;
    END;
    -- 将旧版 varchar 副本扩展为 Unicode，保留原列可空性。
    IF @apply=1 AND COL_LENGTH(@target,'NameLtCn') IN (50,250)
    BEGIN
        SET @sql=N'USE '+QUOTENAME(@db)+N';
            DECLARE @nullable bit=(SELECT is_nullable FROM sys.columns WHERE object_id=OBJECT_ID(@object)
                AND name=''NameLtCn'' AND TYPE_NAME(user_type_id)=''varchar'' AND max_length IN (50,250) AND is_computed=0
                AND collation_name=''Chinese_PRC_CI_AS'');
            IF @nullable IS NULL THROW 51205,@error,1;
            IF @nullable=1 ALTER TABLE '+@target+N' ALTER COLUMN NameLtCn nvarchar(250) COLLATE Chinese_PRC_CI_AS NULL;
            ELSE ALTER TABLE '+@target+N' ALTER COLUMN NameLtCn nvarchar(250) COLLATE Chinese_PRC_CI_AS NOT NULL;';
        EXEC sys.sp_executesql @sql,N'@object nvarchar(400),@error nvarchar(500)',@target,@problem;
    END;
    SET @sql=N'USE '+QUOTENAME(@db)+N';
        IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id=OBJECT_ID(@object)
            AND name=''NameLtCn'' AND TYPE_NAME(user_type_id)=''nvarchar'' AND max_length=500 AND is_computed=0)
            THROW 51205,@error,1;';
    EXEC sys.sp_executesql @sql,N'@object nvarchar(400),@error nvarchar(500)',@target,@problem;
    -- 以 UTF-16 字节逐字比较，含大小写及尾部空格。未关联的历史行不得凭空生成名称。
    DECLARE @diff nvarchar(400)=N'(s.NameLtCn IS NULL OR DATALENGTH(s.NameLtCn)<>DATALENGTH(t.DefaultVal)
        OR CONVERT(varbinary(500),s.NameLtCn)<>CONVERT(varbinary(500),t.DefaultVal))';
    SET @updated=0;
    IF @apply=1
    BEGIN
        SET @sql=N'UPDATE s SET NameLtCn=t.DefaultVal FROM '+@target+N' s
            JOIN dbo.tb_Basc_LangItem t ON t.Id=s.NameLtId WHERE '+@diff+N'; SET @changed=@@ROWCOUNT;';
        EXEC sys.sp_executesql @sql,N'@changed bigint OUTPUT',@updated OUTPUT;
    END;
    SET @sql=N'SELECT @total=COUNT_BIG(*),
        @missing=COUNT_BIG(CASE WHEN t.Id IS NULL OR a.AreaType IS NULL OR a.AreaType<>3 OR
        (t.IsDeleted=1 OR a.IsDeleted=1) AND '+CASE WHEN @db='LinkWinDocs' THEN N'1=1' ELSE N's.IsDeleted=0' END+N' THEN 1 END),
        @bad=COUNT_BIG(CASE WHEN t.Id IS NOT NULL AND '+@diff+N' THEN 1 END)
        FROM '+@target+N' s LEFT JOIN dbo.tb_Basc_LangItem t ON t.Id=s.NameLtId
        LEFT JOIN dbo.tb_Basc_LangArea a ON a.Id=t.AreaId;';
    EXEC sys.sp_executesql @sql,N'@total bigint OUTPUT,@missing bigint OUTPUT,@bad bigint OUTPUT',
        @count OUTPUT,@missing OUTPUT,@mismatch OUTPUT;
    INSERT @report VALUES(@db+'.'+@tbl,@count,@updated,@missing,@mismatch);
    FETCH NEXT FROM targets INTO @db,@tbl;
END;
CLOSE targets;
DEALLOCATE targets;
SELECT * FROM @report ORDER BY Target;
IF EXISTS(SELECT 1 FROM @report WHERE Missing>0 OR Mismatch>0)
    THROW 51206,N'存在无效语言关联或中文副本不一致。',1;

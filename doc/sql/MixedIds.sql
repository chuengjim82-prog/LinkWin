-- Run via Invoke-IdMigration.ps1. Quote and template passes only touch LinkWinBzss.
SET XACT_ABORT ON;
SET NOCOUNT ON;
SET LOCK_TIMEOUT 10000;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET ARITHABORT ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET NUMERIC_ROUNDABORT OFF;
IF @@TRANCOUNT <> 1 OR DB_NAME() <> @catalog THROW 51000,'Wrong transaction or database',1;

DECLARE @plan TABLE(db sysname, tbl sysname, cols nvarchar(500));
IF @logIds=1
BEGIN
    IF @logical<>'LinkWinLogs' OR @uploadChunkId=1 OR @businessIds=1 OR @quotes=1 OR @quoteTemplates=1
        THROW 51019,'Invalid log ID migration target',1;
    INSERT @plan VALUES
        ('LinkWinLogs','tb_Logs_Access','Id'),
        ('LinkWinLogs','tb_Logs_DataChange','Id'),
        ('LinkWinLogs','tb_Logs_Exception','Id'),
        ('LinkWinLogs','tb_Logs_Login','Id'),
        ('LinkWinLogs','tb_Logs_Operation','Id');
    IF EXISTS (SELECT 1 FROM @plan p WHERE NOT EXISTS (
        SELECT 1 FROM sys.identity_columns c JOIN sys.indexes i ON i.object_id=c.object_id AND i.is_primary_key=1
        WHERE c.object_id=OBJECT_ID('dbo.'+p.tbl,'U') AND c.name='Id'
          AND CONVERT(bigint,c.seed_value)=1 AND CONVERT(bigint,c.increment_value)=1
          AND INDEX_COL('dbo.'+p.tbl,i.index_id,1)='Id' AND INDEX_COL('dbo.'+p.tbl,i.index_id,2) IS NULL
    )) THROW 51020,'Expected log identity primary key',1;
END
ELSE IF @uploadChunkId=1
BEGIN
    IF @logical<>'LinkWinFile' OR @businessIds=1 OR @quotes=1 OR @quoteTemplates=1
        THROW 51016,'Invalid upload chunk migration target',1;
    IF NOT EXISTS (
        SELECT 1 FROM sys.identity_columns c
        JOIN sys.indexes i ON i.object_id=c.object_id AND i.is_primary_key=1
        WHERE c.object_id=OBJECT_ID('dbo.tb_File_UploadChunk','U') AND c.name='Id'
          AND CONVERT(bigint,c.seed_value)=1 AND CONVERT(bigint,c.increment_value)=1
          AND INDEX_COL('dbo.tb_File_UploadChunk',i.index_id,1)='Id'
          AND INDEX_COL('dbo.tb_File_UploadChunk',i.index_id,2) IS NULL
    ) THROW 51017,'Expected upload chunk identity primary key',1;
    INSERT @plan VALUES ('LinkWinFile','tb_File_UploadChunk','Id');
END
ELSE IF @businessIds=1
BEGIN
    IF @logical NOT IN ('LinkWinBase','LinkWinBzss','LinkWinFile') OR @quotes=1 OR @quoteTemplates=1
        THROW 51013,'Invalid business ID migration target',1;
    -- 仅调整 12 个自增主键及同批关联列。分片主键、字节数、日志不参与。
    INSERT @plan VALUES
        ('LinkWinBase','tb_Auth_BaseRole','Id,AppsId,CreatorId,UpdaterId,DeleterId'),
        ('LinkWinBase','tb_Auth_UserSession','Id'),
        ('LinkWinBzss','tb_Base_ConsigneeCr','FormFileId'),
        ('LinkWinBzss','tb_Base_ConsigneeNo','FormFileId'),
        ('LinkWinBzss','tb_OdrHy_Container','Id,OrderId'),
        ('LinkWinBzss','tb_OdrHy_GoodsInfo','Id,OrderId,InvoiceId,ContainerId'),
        ('LinkWinBzss','tb_Order_BaseInfo','Id,CreatorId,UpdaterId,DeleterId'),
        ('LinkWinBzss','tb_Order_Invoice','Id,OrderId'),
        ('LinkWinBzss','tb_Order_ServiceAttn','Id,OrderId,FormFileId'),
        ('LinkWinBzss','tb_Order_ServiceCost','Id,OrderId,ObjectId'),
        ('LinkWinBzss','tb_Order_TrackingInfo','Id,OrderId,ContainerId'),
        ('LinkWinBzss','tb_Order_Waybill','Id,OrderId'),
        ('LinkWinFile','tb_File_DeleteTask','FileId'),
        ('LinkWinFile','tb_File_FormFile','Id,OwnerId'),
        ('LinkWinFile','tb_File_UploadChunk','SessionId'),
        ('LinkWinFile','tb_File_UploadSession','Id,OwnerId');
END
ELSE IF @quotes=1
BEGIN
    IF @logical<>'LinkWinBzss' OR @quoteTemplates=1 THROW 51009,'Invalid quote migration target',1;
    INSERT @plan VALUES
        ('LinkWinBzss','tb_FinsCg_BjInfo','Id'),
        ('LinkWinBzss','tb_FinsCg_BjItem','Id,CgBjInfoId'),
        ('LinkWinBzss','tb_FinsXs_BjInfo','Id'),
        ('LinkWinBzss','tb_FinsXs_BjItem','Id,XsBjInfoId'),
        ('LinkWinBzss','tb_Order_BaseInfo','XsBjInfoId'),
        ('LinkWinBzss','tb_Order_ServiceCost','CgBjItemId,XsBjItemId');
END
ELSE IF @quoteTemplates=1
BEGIN
    IF @logical<>'LinkWinBzss' THROW 51008,'Expected LinkWinBzss',1;
    INSERT @plan VALUES
        ('LinkWinBzss','tb_FinsCg_BjTplInfo','Id'),
        ('LinkWinBzss','tb_FinsCg_BjTplItem','Id,CgBjTplId'),
        ('LinkWinBzss','tb_FinsCg_BjInfo','CgBjTplId'),
        ('LinkWinBzss','tb_FinsXs_BjTplInfo','Id'),
        ('LinkWinBzss','tb_FinsXs_BjTplItem','Id,XsBjTplId'),
        ('LinkWinBzss','tb_FinsXs_BjInfo','XsBjTplId');
END
ELSE
INSERT @plan VALUES
('LinkWinBase','tb_Auth_AppsInfo','Id,CreatorId,UpdaterId,DeleterId'),
('LinkWinBase','tb_Auth_AppsUser','Id,AppsId,UserId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBase','tb_Auth_BaseRole','Id,AppsId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBase','tb_Auth_CrudInfo','Id,ParentId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBase','tb_Auth_CrudItem','Id,CrudId,ParentId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBase','tb_Auth_AppsMenu','Id,AppsId,ParentId,CrudInfoId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBase','tb_Auth_CrudRole','Id,AppsId,ParentId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBase','tb_Auth_CrudRoleCrud','Id,CrudRoleId,CrudInfoId,CreatorId,DeleterId'),
('LinkWinBase','tb_Auth_CrudRoleUser','Id,RoleId,UserId,CreatorId,DeleterId'),
('LinkWinBase','tb_Auth_User','Id,Language,CreatorId,UpdaterId,DeleterId'),
('LinkWinBase','tb_Auth_UserSession','UserId'),
('LinkWinBase','tb_Basc_Codex','Id,CreatorId,UpdaterId,DeleterId'),
('LinkWinBase','tb_Basc_LangArea','Id,AppsId,ParentId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBase','tb_Basc_LangText','Id,AreaId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBase','tb_Basc_LangTextItem','Id,LangTextId,LanguageId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBase','tb_Basc_Language','Id,CreatorId,UpdaterId,DeleterId'),
('LinkWinBase','tb_Basc_City','Id,CountryId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBase','tb_Basc_Company','Id,CountryId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBase','tb_Basc_Country','Id,CreatorId,UpdaterId,DeleterId'),
('LinkWinBase','tb_Basc_Currency','Id,CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_Basc_OptionItem','Id,KindId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_Basc_OptionKind','Id,CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_Basc_Parameter','Id,CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_Base_Consignee','Id,CountryId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_Base_ConsigneeCr','Id,ConsigneeId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_Base_ConsigneeNo','Id,ConsigneeId,CustPortId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_Base_CsReceiver','Id,CustomerId,CountryId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_Base_Customer','Id,CountryId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_Base_Serv1Kind','Id,CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_Base_Serv2Type','Id,ServKindId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_Base_Serv3Name','Id,ServKindId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_Base_Serv4Item','Id,ServKindId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_Base_Serv4ItemAttn','Id,ServItemId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_Base_Serv4ItemCost','Id,ServItemId,FeeItemId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_Base_Services','Id,ServNameId,ServItemId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_Base_Supplier','Id,CountryId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_Finis_FeeItem','Id,CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_Finis_FeeUnit','Id,CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_FinsCg_BjInfo','SupplierId,ServKindId,ServTypeId,CreatorId,DeleterId'),
('LinkWinBzss','tb_FinsCg_BjItem','ServNameId,FeeItemId,CreatorId,DeleterId'),
('LinkWinBzss','tb_FinsCg_BjTplInfo','ServKindId,ServTypeId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_FinsCg_BjTplItem','ServNameId,FeeItemId,CreatorId,DeleterId'),
('LinkWinBzss','tb_FinsXs_BjInfo','CustomerId,ServKindId,ServTypeId,CreatorId,DeleterId'),
('LinkWinBzss','tb_FinsXs_BjItem','ServTypeId,ServNameId,FeeItemId,CreatorId,DeleterId'),
('LinkWinBzss','tb_FinsXs_BjTplInfo','ServKindId,ServTypeId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_FinsXs_BjTplItem','ServNameId,FeeItemId,CreatorId,DeleterId'),
('LinkWinBzss','tb_OdrHy_Container','CsReceiverId,PickupSupplierId,DeliverySupplierId,SignedUserId,ReturnSupplierId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_OdrHy_GoodsInfo','OriginCountryId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_Order_BaseInfo','CustomerId,ServKindId,ServTypeId,ServNameId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_Order_Invoice','CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_Order_ServiceAttn','ServItemAttnId,AuditerId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_Order_ServiceCost','ServItemCostId,FeeItemId,CustomerId,SupplierId,CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_Order_TrackingInfo','CreatorId,UpdaterId,DeleterId'),
('LinkWinBzss','tb_Order_Waybill','ConsigneeId,BrokerId,CreatorId,UpdaterId,DeleterId'),
('LinkWinFile','tb_File_Bucket','CreatorId,UpdaterId,DeleterId'),
('LinkWinFile','tb_File_FileArea','CreatorId,UpdaterId,DeleterId'),
('LinkWinFile','tb_File_FormFile','DeleterId'),
('LinkWinLogs','tb_Logs_Access','AppsId,UserId'),
('LinkWinLogs','tb_Logs_DataChange','AppsId,UserId'),
('LinkWinLogs','tb_Logs_Exception','AppsId,UserId'),
('LinkWinLogs','tb_Logs_Login','AppsId,UserId'),
('LinkWinLogs','tb_Logs_Operation','AppsId,UserId');

DECLARE @columns TABLE(tbl sysname, col sysname, oid int, cid int, nullable bit, oldseed bigint, PRIMARY KEY(tbl,col));
INSERT @columns
SELECT p.tbl,v.value,c.object_id,c.column_id,c.is_nullable,CONVERT(bigint,i.last_value)
FROM @plan p CROSS APPLY string_split(p.cols,',') v
LEFT JOIN sys.columns c ON c.object_id=OBJECT_ID('dbo.'+p.tbl,'U') AND c.name=v.value AND TYPE_NAME(c.user_type_id)=@source
LEFT JOIN sys.identity_columns i ON i.object_id=c.object_id AND i.column_id=c.column_id
WHERE p.db=@logical;
IF EXISTS(SELECT 1 FROM @columns WHERE oid IS NULL OR (@target='int' AND (oldseed>=2147483647 OR oldseed < -2147483648)))
    THROW 51001,'Schema drift or exhausted identity',1;
DECLARE @expected int = CASE @logical WHEN 'LinkWinBase' THEN 97
    WHEN 'LinkWinBzss' THEN CASE WHEN @quotes=1 THEN 9 WHEN @quoteTemplates=1 THEN 8 ELSE 168 END
    WHEN 'LinkWinFile' THEN 7 WHEN 'LinkWinLogs' THEN 10 ELSE -1 END;
IF @businessIds=1 SET @expected=CASE @logical WHEN 'LinkWinBzss' THEN 25 ELSE 6 END;
IF @uploadChunkId=1 SET @expected=1;
IF @logIds=1 SET @expected=5;
IF (SELECT COUNT(*) FROM @columns) <> @expected
    THROW 51002,'Incorrect manifest size',1;

DECLARE @tables TABLE(oid int PRIMARY KEY, obj nvarchar(300), fields nvarchar(max), n bigint, hashval int);
INSERT @tables(oid,obj,fields)
SELECT oid,'dbo.'+QUOTENAME(tbl),STRING_AGG(CONVERT(nvarchar(max),'CONVERT(bigint,'+QUOTENAME(col)+')'),',') WITHIN GROUP(ORDER BY cid)
FROM @columns GROUP BY oid,tbl;
DECLARE @oid int,@obj nvarchar(300),@fields nvarchar(max),@sql nvarchar(max),@n bigint,@h int,@pass int=0;
WHILE @pass<=1
BEGIN
    DECLARE tab CURSOR LOCAL FAST_FORWARD FOR SELECT oid,obj,fields FROM @tables ORDER BY obj;
    OPEN tab;
    FETCH NEXT FROM tab INTO @oid,@obj,@fields;
    WHILE @@FETCH_STATUS=0
    BEGIN
        SET @sql='SELECT @n=COUNT_BIG(*),@h=CHECKSUM_AGG(BINARY_CHECKSUM('+@fields+')) FROM '+@obj+' WITH(TABLOCKX,HOLDLOCK)';
        EXEC sys.sp_executesql @sql,N'@n bigint OUTPUT,@h int OUTPUT',@n OUTPUT,@h OUTPUT;
        IF @pass=0 UPDATE @tables SET n=@n,hashval=@h WHERE oid=@oid;
        ELSE IF EXISTS(SELECT n,hashval FROM @tables WHERE oid=@oid EXCEPT SELECT @n,@h)
            THROW 51003,'Row count or ID checksum changed',1;
        FETCH NEXT FROM tab INTO @oid,@obj,@fields;
    END
    CLOSE tab;
    DEALLOCATE tab;
    IF @pass=1 BREAK;
    -- Only older installations may have a CHECK referencing the quote lines.
    DECLARE @checkName sysname, @checkDefinition nvarchar(max);
    IF @quotes=1
    BEGIN
        SELECT @checkName=name,@checkDefinition=definition
        FROM sys.check_constraints
        WHERE parent_object_id=OBJECT_ID('dbo.tb_Order_ServiceCost')
          AND definition LIKE '%CgBjItemId%' AND definition LIKE '%XsBjItemId%'
          AND is_disabled=0 AND is_not_trusted=0 AND is_not_for_replication=0;
        IF @@ROWCOUNT>1 THROW 51010,'Multiple fee-direction checks require review',1;
        IF @checkName IS NOT NULL
        BEGIN
            SET @sql=N'ALTER TABLE dbo.tb_Order_ServiceCost DROP CONSTRAINT '+QUOTENAME(@checkName);
            EXEC sys.sp_executesql @sql;
        END
    END
    DECLARE @idx TABLE(oid int, name sysname, kind int, dropSql nvarchar(max), createSql nvarchar(max), PRIMARY KEY(oid,name));
    IF EXISTS (SELECT 1 FROM sys.indexes i JOIN @tables t ON i.object_id=t.oid
        WHERE i.type>2 OR i.is_disabled=1 OR i.is_hypothetical=1 OR i.fill_factor NOT IN(0,100)
        OR i.is_padded=1 OR i.ignore_dup_key=1 OR i.allow_row_locks=0 OR i.allow_page_locks=0
        OR i.optimize_for_sequential_key=1 OR EXISTS(SELECT 1 FROM sys.partitions p WHERE p.object_id=t.oid AND p.data_compression<>0))
        THROW 51004,'Nonstandard index options require review',1;

    INSERT @idx
    SELECT t.oid,i.name,i.type,
        CASE WHEN i.is_primary_key=1 OR i.is_unique_constraint=1 THEN 'ALTER TABLE '+t.obj+' DROP CONSTRAINT '+QUOTENAME(i.name)
            ELSE 'DROP INDEX '+QUOTENAME(i.name)+' ON '+t.obj END,
        CASE WHEN i.is_primary_key=1 OR i.is_unique_constraint=1 THEN 'ALTER TABLE '+t.obj+' ADD CONSTRAINT '+QUOTENAME(i.name)+
            CASE WHEN i.is_primary_key=1 THEN ' PRIMARY KEY ' ELSE ' UNIQUE ' END+i.type_desc
            ELSE 'CREATE '+CASE WHEN i.is_unique=1 THEN 'UNIQUE ' ELSE '' END+i.type_desc+' INDEX '+QUOTENAME(i.name)+' ON '+t.obj END
        +' ('+k.cols+')'+COALESCE(' INCLUDE ('+inc.cols+')','')+COALESCE(' WHERE '+i.filter_definition,'')
        +CASE WHEN st.no_recompute=1 THEN ' WITH (STATISTICS_NORECOMPUTE=ON)' ELSE '' END+' ON '+QUOTENAME(ds.name)
    FROM @tables t JOIN sys.indexes i ON i.object_id=t.oid
    JOIN sys.filegroups ds ON ds.data_space_id=i.data_space_id
    JOIN sys.stats st ON st.object_id=i.object_id AND st.stats_id=i.index_id
    CROSS APPLY (SELECT STRING_AGG(QUOTENAME(COL_NAME(x.object_id,x.column_id))+CASE WHEN x.is_descending_key=1 THEN ' DESC' ELSE ' ASC' END,',') WITHIN GROUP(ORDER BY x.key_ordinal) cols
        FROM sys.index_columns x WHERE x.object_id=i.object_id AND x.index_id=i.index_id AND x.key_ordinal>0) k
    CROSS APPLY (SELECT STRING_AGG(QUOTENAME(COL_NAME(x.object_id,x.column_id)),',') WITHIN GROUP(ORDER BY x.index_column_id) cols
        FROM sys.index_columns x WHERE x.object_id=i.object_id AND x.index_id=i.index_id AND x.is_included_column=1) inc
    WHERE i.type IN(1,2) AND EXISTS(SELECT 1 FROM sys.index_columns x JOIN @columns c ON c.oid=x.object_id AND c.cid=x.column_id
        WHERE x.object_id=t.oid AND x.index_id=i.index_id);
    IF EXISTS(SELECT 1 FROM @idx WHERE createSql IS NULL) THROW 51005,'Incomplete index definition',1;
    SELECT @sql=STRING_AGG(dropSql,';') WITHIN GROUP(ORDER BY kind DESC) FROM @idx;
    IF @sql IS NOT NULL EXEC sys.sp_executesql @sql;
    SELECT @sql=STRING_AGG(CONVERT(nvarchar(max),'ALTER TABLE dbo.'+QUOTENAME(tbl)+' ALTER COLUMN '+QUOTENAME(col)+' '+@target+
        CASE WHEN nullable=1 THEN ' NULL' ELSE ' NOT NULL' END),';') WITHIN GROUP(ORDER BY tbl,cid) FROM @columns;
    EXEC sys.sp_executesql @sql;
    SELECT @sql=STRING_AGG(createSql,';') WITHIN GROUP(ORDER BY kind) FROM @idx;
    IF @sql IS NOT NULL EXEC sys.sp_executesql @sql;
    IF @checkName IS NOT NULL
    BEGIN
        SET @sql=N'ALTER TABLE dbo.tb_Order_ServiceCost WITH CHECK ADD CONSTRAINT '+
            QUOTENAME(@checkName)+N' CHECK '+@checkDefinition;
        EXEC sys.sp_executesql @sql;
        IF NOT EXISTS (SELECT 1 FROM sys.check_constraints
            WHERE parent_object_id=OBJECT_ID('dbo.tb_Order_ServiceCost') AND name=@checkName
              AND is_disabled=0 AND is_not_trusted=0 AND definition=@checkDefinition)
            THROW 51011,'Fee-direction check not restored',1;
    END
    IF EXISTS(SELECT oid,name,kind FROM @idx EXCEPT SELECT object_id,name,type FROM sys.indexes)
        THROW 51006,'Index missing',1;
    IF EXISTS(SELECT oid,cid,nullable,oldseed FROM @columns EXCEPT
        SELECT c.object_id,c.column_id,c.is_nullable,CONVERT(bigint,i.last_value) FROM sys.columns c
        LEFT JOIN sys.identity_columns i ON c.object_id=i.object_id AND i.column_id=c.column_id WHERE TYPE_NAME(c.user_type_id)=@target)
        THROW 51007,'Column type, nullability or identity changed unexpectedly',1;
    SET @pass=1;
END
-- Legacy fee view still selects c.[ItemUnit] after the move to FeeUnitId.
IF @businessIds=0 AND @quotes=0 AND @quoteTemplates=0 AND @logical='LinkWinBzss' AND COL_LENGTH('dbo.tb_Finis_FeeItem','ItemUnit') IS NULL
    AND CHARINDEX(N'c.[ItemUnit]',OBJECT_DEFINITION(OBJECT_ID('dbo.vw_Base_Serv4ItemCost')) COLLATE Latin1_General_CI_AS)>0
    EXEC sys.sp_executesql @feeView;
DECLARE @view nvarchar(300);
DECLARE viewsToRefresh CURSOR LOCAL FAST_FORWARD FOR
SELECT QUOTENAME(SCHEMA_NAME(schema_id))+'.'+QUOTENAME(name) FROM sys.views
WHERE @logIds=0 AND @uploadChunkId=0 AND @quoteTemplates=0 AND (@quotes=0 OR name='vw_Order_BaseInfoHy')
    AND (@businessIds=0 OR name IN ('vw_Order_BaseInfoHy','vw_File_FormFile'))
    AND schema_id=SCHEMA_ID('dbo') AND name IN ('vw_Base_Serv2Type','vw_Base_Serv3Name','vw_Base_Serv4ItemCost','vw_Base_Services','vw_Base_SuppCustPort','vw_Base_Supplier','vw_Order_BaseInfoHy','vw_File_FormFile')
ORDER BY CASE WHEN name='vw_Order_BaseInfoHy' THEN 2 ELSE 1 END;
OPEN viewsToRefresh;
FETCH NEXT FROM viewsToRefresh INTO @view;
WHILE @@FETCH_STATUS=0
BEGIN
    EXEC sys.sp_refreshview @view;
    FETCH NEXT FROM viewsToRefresh INTO @view;
END
CLOSE viewsToRefresh;
DEALLOCATE viewsToRefresh;
IF @logIds=1 AND (
    (SELECT COUNT(*) FROM sys.identity_columns ic JOIN @columns c ON ic.object_id=c.oid AND ic.column_id=c.cid
     WHERE TYPE_NAME(ic.user_type_id)=@target)<>5
    OR (SELECT COUNT(*) FROM sys.columns WHERE object_id=OBJECT_ID('dbo.tb_Logs_Access')
        AND name IN ('ContentLength','ResponseLength','ElapsedMs') AND TYPE_NAME(user_type_id)='bigint')<>3
) THROW 51021,'Unexpected log identity or byte/duration column type',1;
IF @uploadChunkId=1 AND (
    NOT EXISTS (SELECT 1 FROM sys.identity_columns WHERE object_id=OBJECT_ID('dbo.tb_File_UploadChunk')
        AND name='Id' AND TYPE_NAME(user_type_id)=@target)
    OR NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id=OBJECT_ID('dbo.tb_File_UploadChunk')
        AND name='SessionId' AND TYPE_NAME(user_type_id)='int')
    OR NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id=OBJECT_ID('dbo.tb_File_UploadChunk')
        AND name='ChunkSize' AND TYPE_NAME(user_type_id)='bigint')
) THROW 51018,'Upload chunk key or size mismatch',1;
IF @businessIds=1
BEGIN
    IF EXISTS (
        SELECT 1 FROM (VALUES
            ('LinkWinBzss','vw_Order_BaseInfoHy','Id'),
            ('LinkWinBzss','vw_Order_BaseInfoHy','InvoiceId'),
            ('LinkWinFile','vw_File_FormFile','Id'),
            ('LinkWinFile','vw_File_FormFile','OwnerId')
        ) v(db,viewName,col)
        WHERE v.db=@logical AND NOT EXISTS (SELECT 1 FROM sys.columns c
            WHERE c.object_id=OBJECT_ID('dbo.'+v.viewName,'V') AND c.name=v.col AND TYPE_NAME(c.user_type_id)=@target)
    ) THROW 51014,'Business ID view type mismatch',1;
    IF @logical='LinkWinFile' AND NOT EXISTS (SELECT 1 FROM sys.identity_columns
        WHERE object_id=OBJECT_ID('dbo.tb_File_UploadChunk') AND name='Id' AND TYPE_NAME(user_type_id)='bigint')
        THROW 51015,'Expected bigint upload chunk identity',1;
END;
IF @quotes=1 AND NOT EXISTS(SELECT 1 FROM sys.columns WHERE object_id=OBJECT_ID('dbo.vw_Order_BaseInfoHy')
    AND name='XsBjInfoId' AND TYPE_NAME(user_type_id)=@target)
    THROW 51012,'Order view quote type mismatch',1;
SELECT CONCAT(@logical,': ',(SELECT COUNT(*) FROM @columns),' columns, ',(SELECT COUNT(*) FROM @idx),' indexes, ',SUM(n),' rows verified') FROM @tables;

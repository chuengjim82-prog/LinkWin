-- 保留各环境原有业务筛选、连接和列序，在 SELECT 末尾追加中文副本。
-- 明确列出当前版本表别名。主查询结构有变化时停止，禁止自动改写未知视图。
IF DB_NAME()<>'LinkWinBzss' OR @@TRANCOUNT=0 THROW 51207,N'此片段必须从 NameLtCn.sql 调用。',1;
DECLARE @views TABLE (Seq int IDENTITY, V sysname, SourceClause nvarchar(200), Extra nvarchar(800));
INSERT @views(V,SourceClause,Extra) VALUES
('vw_Base_Serv2Type','FROM [dbo].[tb_Base_Serv2Type] as a','a.NameLtCn,b.NameLtCn AS ServKindNameLtCn'),
('vw_Base_Serv3Name','FROM [dbo].[tb_Base_Serv3Name] as a','a.NameLtCn,b.NameLtCn AS ServKindNameLtCn'),
('vw_Base_Serv4ItemCost','FROM dbo.tb_Base_Serv4ItemCost AS a','b.NameLtCn AS ServItemNameLtCn,d.NameLtCn AS ServStatusNameLtCn,c.NameLtCn AS FeeItemNameLtCn,u.NameLtCn AS FeeUnitNameLtCn'),
('vw_Base_Serv6Status','FROM [dbo].[tb_Base_Serv6Status] as a','a.NameLtCn,b.NameLtCn AS ServKindNameLtCn,c.NameLtCn AS ServTypeNameLtCn,i.NameLtCn AS ServItemNameLtCn'),
('vw_Base_Services','FROM [dbo].[tb_Base_Services] as a','b.NameLtCn AS ServItemNameLtCn,c.NameLtCn AS ServNameNameLtCn'),
('vw_Base_Supplier','FROM dbo.tb_Base_Supplier AS s','s.NameLtCn'),
('vw_Base_SuppCustAgent','FROM dbo.tb_Base_Supplier AS s','s.NameLtCn'),
('vw_Base_SuppCustoms','FROM dbo.tb_Base_Supplier AS s','s.NameLtCn'),
('vw_Base_SuppCustPort','FROM dbo.vw_Base_Supplier AS s','s.NameLtCn'),
('vw_Base_SuppShipping','FROM dbo.vw_Base_Supplier AS s','s.NameLtCn'),
('vw_Finis_FeeItem','FROM [dbo].[tb_Finis_FeeItem] as a','a.NameLtCn,b.NameLtCn AS FeeUnitNameLtCn'),
('vw_Finis_FeeItemX','FROM [dbo].[tb_Finis_FeeItemX] as a','b.NameLtCn AS ServKindNameLtCn,c.NameLtCn AS ServTypeNameLtCn,s.NameLtCn AS ServItemNameLtCn,d.NameLtCn AS FeeItemNameLtCn,d.FeeUnitNameLtCn'),
('vw_Order_BaseInfoHy','FROM dbo.tb_Order_BaseInfo AS o','k.NameLtCn AS ServKindNameLtCn,t.NameLtCn AS ServTypeNameLtCn,p.NameLtCn AS ServNameLtCn');
DECLARE @v sysname,@source nvarchar(200),@extra nvarchar(800),@def nvarchar(max),@pos int,@id int,@err nvarchar(300);
DECLARE viewsToUpdate CURSOR LOCAL FAST_FORWARD FOR SELECT V,SourceClause,Extra FROM @views ORDER BY Seq;
OPEN viewsToUpdate;
FETCH NEXT FROM viewsToUpdate INTO @v,@source,@extra;
WHILE @@FETCH_STATUS=0
BEGIN
    SET @id=OBJECT_ID('dbo.'+@v,'V');
    SET @def=OBJECT_DEFINITION(@id);
    SET @err=N'请核对视图定义或中文字段：'+@v;
    IF @def IS NULL OR @def LIKE '%tb[_]Basc[_]Lang%' THROW 51208,@err,1;
    IF NOT EXISTS(SELECT 1 FROM sys.columns WHERE object_id=@id AND name LIKE '%NameLtCn')
    BEGIN
        SET @pos=CHARINDEX(@source,@def);
        IF @pos=0 OR CHARINDEX(@source,@def,@pos+1)>0 THROW 51209,@err,1;
        SET @def=STUFF(@def,@pos,0,N'      ,'+@extra+NCHAR(10));
        SET @pos=CHARINDEX('CREATE',UPPER(@def));
        IF @pos=0 OR CHARINDEX('VIEW',UPPER(@def),@pos) NOT BETWEEN @pos+7 AND @pos+20 THROW 51210,@err,1;
        SET @def=N'ALTER '+SUBSTRING(@def,CHARINDEX('VIEW',UPPER(@def),@pos),LEN(@def));
        EXEC sys.sp_executesql @def;
    END;
    DECLARE @qualified nvarchar(260)=N'dbo.'+@v;
    EXEC sys.sp_refreshview @qualified;
    IF EXISTS(SELECT 1 FROM sys.columns c WHERE c.object_id=@id AND c.name LIKE '%NameLtId'
        AND ISNULL(COL_LENGTH('dbo.'+@v,LEFT(c.name,LEN(c.name)-2)+'Cn'),0)<>500)
        THROW 51211,@err,1;
    FETCH NEXT FROM viewsToUpdate INTO @v,@source,@extra;
END;
CLOSE viewsToUpdate;
DEALLOCATE viewsToUpdate;

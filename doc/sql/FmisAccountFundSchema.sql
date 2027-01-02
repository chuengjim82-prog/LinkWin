-- 在 LinkWinFmis 执行。原账户不推断结算主体、开账日期或历史资金变动。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinFmis' THROW 51000, N'请连接 LinkWinFmis 执行', 1;

BEGIN TRY
    BEGIN TRANSACTION;
    DECLARE @table sysname = N'dbo.tb_Base_AccountFund';
    DECLARE @id int = OBJECT_ID(@table, N'U');
    IF @id IS NULL THROW 51001, N'缺少资金账户表', 1;

    IF COL_LENGTH(@table, 'CompanyId') IS NULL
        ALTER TABLE dbo.tb_Base_AccountFund ADD CompanyId int NULL;
    IF COL_LENGTH(@table, 'OpenDate') IS NULL
        ALTER TABLE dbo.tb_Base_AccountFund ADD OpenDate date NULL;
    IF COL_LENGTH(@table, 'FrozenAmount') IS NULL
        ALTER TABLE dbo.tb_Base_AccountFund ADD FrozenAmount decimal(20,2) NOT NULL
            CONSTRAINT DF_AccountFund_FrozenAmount DEFAULT (0) WITH VALUES;
    IF COL_LENGTH(@table, 'Statusi') IS NULL
        ALTER TABLE dbo.tb_Base_AccountFund ADD Statusi tinyint NOT NULL
            CONSTRAINT DF_AccountFund_Statusi DEFAULT (0) WITH VALUES;
    IF COL_LENGTH(@table, 'LastPostingTime') IS NULL
        ALTER TABLE dbo.tb_Base_AccountFund ADD LastPostingTime datetime2(3) NULL;
    IF COL_LENGTH(@table, 'LastReconcileDate') IS NULL
        ALTER TABLE dbo.tb_Base_AccountFund ADD LastReconcileDate date NULL;
    IF COL_LENGTH(@table, 'RowVer') IS NULL
        ALTER TABLE dbo.tb_Base_AccountFund ADD RowVer rowversion NOT NULL;

    -- 兼容旧列名，若新旧列同时存在则中止，避免覆盖任一列。
    DECLARE @old sysname, @new sysname, @qualified nvarchar(300);
    DECLARE renames CURSOR LOCAL FAST_FORWARD FOR SELECT * FROM (VALUES
        ('OpenBlance','OpenAmount'),('CalcBlance','CalcAmount'),('TranBlance','TranAmount'),
        ('LastTranDate','LastBankDate')) names(OldName,NewName);
    OPEN renames;
    FETCH NEXT FROM renames INTO @old,@new;
    WHILE @@FETCH_STATUS=0
    BEGIN
        IF COL_LENGTH(@table,@old) IS NOT NULL
        BEGIN
            IF COL_LENGTH(@table,@new) IS NOT NULL THROW 51003,N'资金账户新旧字段同时存在，请先核对',1;
            SET @qualified=CONCAT(@table,'.',QUOTENAME(@old));
            EXEC sys.sp_rename @qualified,@new,'COLUMN';
        END;
        IF COL_LENGTH(@table,@new) IS NULL THROW 51004,N'缺少资金账户字段',1;
        FETCH NEXT FROM renames INTO @old,@new;
    END;
    CLOSE renames;
    DEALLOCATE renames;

    -- 只扩大已知的旧精度，不对其他结构做隐式降级。
    DECLARE @column sysname, @sql nvarchar(500);
    DECLARE balances CURSOR LOCAL FAST_FORWARD FOR
        SELECT name FROM sys.columns WHERE object_id = @id
          AND name IN ('OpenAmount','CalcAmount','TranAmount')
          AND TYPE_NAME(user_type_id) = 'decimal' AND precision = 18 AND scale = 2 AND is_nullable = 0;
    OPEN balances;
    FETCH NEXT FROM balances INTO @column;
    WHILE @@FETCH_STATUS = 0
    BEGIN
        SET @sql = N'ALTER TABLE dbo.tb_Base_AccountFund ALTER COLUMN ' + QUOTENAME(@column) + N' decimal(20,2) NOT NULL';
        EXEC sys.sp_executesql @sql;
        FETCH NEXT FROM balances INTO @column;
    END;
    CLOSE balances;
    DEALLOCATE balances;
    IF (SELECT COUNT(*) FROM sys.columns WHERE object_id = @id
        AND name IN ('OpenAmount','CalcAmount','TranAmount','FrozenAmount')
        AND TYPE_NAME(user_type_id) = 'decimal' AND precision = 20 AND scale = 2 AND is_nullable = 0) <> 4
        THROW 51002, N'资金金额列结构不符合预期', 1;

    IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id = @id AND name = N'CK_AccountFund_Status')
        ALTER TABLE dbo.tb_Base_AccountFund DROP CONSTRAINT CK_AccountFund_Status;
    IF OBJECT_ID(N'dbo.CK_AccountFund_FrozenAmount', 'C') IS NULL
        EXEC(N'ALTER TABLE dbo.tb_Base_AccountFund WITH CHECK ADD CONSTRAINT CK_AccountFund_FrozenAmount
            CHECK (FrozenAmount >= 0)');
    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = @id AND name = 'IX_AccountFund_Company_Status')
        EXEC(N'CREATE INDEX IX_AccountFund_Company_Status ON dbo.tb_Base_AccountFund
            (CompanyId, Statusi, Currency) WHERE IsDeleted = 0');

    DECLARE @description nvarchar(250);
    DECLARE descriptions CURSOR LOCAL FAST_FORWARD FOR
        SELECT * FROM (VALUES
            ('CompanyId', N'结算主体，逻辑关联 LinkWinBase.dbo.tb_Basc_Company.Id，未启用时可为空'),
            ('LastBankDate', N'最后银行流水日期'),
            ('OpenDate', N'开账日期，未启用时可为空'),
            ('FrozenAmount', N'账户币种下已批准且尚未支付或释放的冻结金额'),
            ('Statusi', N'账户状态 0未启用、1正常、2冻结、3停用、4销户'),
            ('LastPostingTime', N'最后资金入账时间（UTC），尚未入账为空'),
            ('LastReconcileDate', N'最近完成对账的业务日期，尚未对账为空'),
            ('RowVer', N'数据库自动生成的并发版本'),
            ('NeedApprove', N'是否需要银行等外部支付审核'),
            ('ApproveType', N'外部付款审核方式 1登录银行系统、2无需登录银行系统（手机验证码等）')
        ) d(col,descr);
    OPEN descriptions;
    FETCH NEXT FROM descriptions INTO @column,@description;
    WHILE @@FETCH_STATUS = 0
    BEGIN
        IF NOT EXISTS (SELECT 1 FROM sys.extended_properties WHERE class = 1 AND major_id = @id
            AND minor_id = COLUMNPROPERTY(@id,@column,'ColumnId') AND name = 'MS_Description')
            EXEC sys.sp_addextendedproperty N'MS_Description',@description,N'SCHEMA',N'dbo',N'TABLE',N'tb_Base_AccountFund',N'COLUMN',@column;
        ELSE IF EXISTS (SELECT 1 FROM sys.extended_properties WHERE class = 1 AND major_id = @id
            AND minor_id = COLUMNPROPERTY(@id,@column,'ColumnId') AND name = 'MS_Description'
            AND CONVERT(nvarchar(4000),value) <> @description)
            EXEC sys.sp_updateextendedproperty N'MS_Description',@description,N'SCHEMA',N'dbo',N'TABLE',N'tb_Base_AccountFund',N'COLUMN',@column;
        FETCH NEXT FROM descriptions INTO @column,@description;
    END;
    CLOSE descriptions;
    DEALLOCATE descriptions;
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;

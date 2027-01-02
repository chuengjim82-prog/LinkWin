-- LinkWinBzss 开发库。仅针对已核实的海运派送运输费配置，正式报价、订单和付款记录保持原样。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> 'LinkWinBzss' THROW 51100,'Expected LinkWinBzss',1;
BEGIN TRAN;
DECLARE @fee int=25,@link int=12,@unit int,@now datetime2=SYSUTCDATETIME();
SELECT @unit=Id FROM dbo.tb_Finis_FeeUnit WITH(UPDLOCK,HOLDLOCK)
WHERE NameLtCn=N'柜' AND IsDeleted=0 AND IsActived=1;
IF @unit<>2 OR @unit IS NULL OR NOT EXISTS(
    SELECT 1 FROM dbo.tb_Finis_FeeItemX x WITH(UPDLOCK,HOLDLOCK)
    JOIN dbo.tb_Base_Serv1Kind k ON k.Id=x.ServKindId AND k.Code='HY' AND k.IsDeleted=0
    JOIN dbo.tb_Base_Serv4Item i ON i.Id=x.ServItemId AND i.Code='HYPS' AND i.IsDeleted=0 AND i.IsActived=1
    JOIN dbo.tb_Finis_FeeItem f WITH(UPDLOCK,HOLDLOCK) ON f.Id=x.FeeItemId AND f.NameLtCn=N'运输费'
    WHERE x.Id=@link AND x.FeeItemId=@fee AND x.IsDeleted=0 AND f.IsActived=1 AND f.IsDeleted=0
      AND f.IsBuy=1 AND f.IsSale=1 AND f.SuppType='TransAgent' AND f.FeeUnitId IN (1,@unit))
    OR EXISTS(SELECT 1 FROM dbo.tb_Finis_FeeItemX WHERE FeeItemId=@fee AND Id<>@link AND IsDeleted=0)
    THROW 51101,'Unexpected transport fee mapping',1;
IF NOT EXISTS(SELECT 1 FROM dbo.tb_FinsXs_BjTplItem j WITH(UPDLOCK,HOLDLOCK)
    JOIN dbo.tb_FinsXs_BjTplInfo t ON t.Id=j.XsBjTplId AND t.ServNameId=2 AND t.IsDeleted=0
    WHERE j.Id=12 AND j.FeeItemId=@fee AND j.IsDeleted=0 AND (j.Unit=N'柜' OR (j.Unit=N'票' AND j.PriceMode=2 AND j.Price=0)))
    THROW 51102,'Review the sales template first',1;
DECLARE @s TABLE(Side char(2) PRIMARY KEY,PreviousBasis varchar(16));
INSERT @s
SELECT v.Side,r.Basis FROM (VALUES('AR'),('AP')) v(Side)
OUTER APPLY(SELECT TOP (1) Basis FROM dbo.tb_Finis_ChargeRule WITH(UPDLOCK,HOLDLOCK)
    WHERE FeeItemXId=@link AND Side=v.Side ORDER BY Id DESC) r;
IF EXISTS(SELECT 1 FROM @s WHERE PreviousBasis IS NOT NULL AND PreviousBasis<>'delivery')
    THROW 51103,'Existing rule has been configured manually',1;
UPDATE dbo.tb_Finis_FeeItem SET FeeUnitId=@unit,UpdaterId=0,UpdaterNic='SettlementDelivery',UpdateTime=@now
WHERE Id=@fee AND FeeUnitId=1;
UPDATE dbo.tb_FinsXs_BjTplItem SET Unit=N'柜'
WHERE Id=12 AND FeeItemId=@fee AND Unit=N'票' AND Price=0 AND IsDeleted=0;
INSERT dbo.tb_Finis_ChargeRule(Side,FeeItemXId,Basis,SupplierId,CreatorId,CreatorNic,CreateTime)
SELECT Side,@link,'delivery',NULL,0,'SettlementDelivery',@now FROM @s WHERE PreviousBasis IS NULL;
COMMIT;

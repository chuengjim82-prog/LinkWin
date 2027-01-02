-- 仅供隔离的开发环境回归，禁止作为部署脚本。跨库写入测试数据后回滚，仍消耗自增编号。
IF DB_NAME()<>'LinkWinFmis' OR @@TRANCOUNT<>0 THROW 52990,N'请单独连接开发库 LinkWinFmis',1;
BEGIN TRY
SET XACT_ABORT ON;
BEGIN TRAN;
DECLARE @uid int=(SELECT TOP(1) Id FROM LinkWinBase.dbo.tb_Auth_User WHERE IsAdmin=1 AND IsActived=1 AND IsDeleted=0 ORDER BY Id),
    @co int,@a int,@b int,@c int,@key uniqueidentifier=NEWID(),@d date='20260101',
    @code varchar(16)=LEFT(CONVERT(varchar(36),NEWID()),12);
INSERT LinkWinBase.dbo.tb_Basc_Company(Code,NameLc,NameEn,CrNumber,LegalName,CountryId,ExpDate,IsActived,IsDeleted,CreatorId,CreatorNic,CreateTime)
VALUES(@code,@code,@code,@code,@code,1,'20301231',1,0,@uid,'verify',SYSUTCDATETIME());
SET @co=SCOPE_IDENTITY();
INSERT dbo.tb_Fins_Company(CompanyId,BaseCurrency,OpenDate,IsActived,CreatorId,CreatorNic,CreateTime)
VALUES(@co,'SAR',@d,1,@uid,'verify',SYSUTCDATETIME());
INSERT dbo.tb_Base_AccountFund(ShortName,AccountType,AccountName,AccountNum,AccountBank,CountryId,Currency,AllowMinus,
    MakerId,NeedApprove,ApproveType,ApproverId,ReconcilerId,OpenAmount,CalcAmount,TranAmount,IsDeleted,CreatorId,CreatorNic,
    CreateTime,CompanyId,OpenDate,Statusi)
SELECT @code+v.k,3,@code,@code+v.k,@code,1,v.cur,0,@uid,0,1,@uid,@uid,100,100,100,0,@uid,'verify',SYSUTCDATETIME(),@co,@d,1
FROM (VALUES('A','SAR'),('B','SAR'),('C','USD')) v(k,cur);
SELECT @a=MAX(IIF(ShortName=@code+'A',Id,NULL)),@b=MAX(IIF(ShortName=@code+'B',Id,NULL)),@c=MAX(IIF(ShortName=@code+'C',Id,NULL)) FROM dbo.tb_Base_AccountFund WHERE CompanyId=@co;
EXEC dbo.usp_Fund_Execute @key,'Transfer',@a,@b,0,30,0,@d,'test',@uid;
EXEC dbo.usp_Fund_Execute @key,'Transfer',@a,@b,0,30,0,@d,'test',@uid;
SET @key=NEWID();
EXEC dbo.usp_Fund_Execute @key,'Exchange',@b,@c,0,15,4,@d,'test',@uid;
SET @key=NEWID();
EXEC dbo.usp_Fund_Execute @key,'Inventory',@c,0,0,99,0,@d,'test',@uid;
IF (SELECT COUNT(*) FROM dbo.tb_Fund_Journal WHERE CompanyId=@co)<>4 OR
(SELECT COUNT(*) FROM dbo.tb_Base_AccountFund WHERE CompanyId=@co AND CalcAmount=CASE Id WHEN @a THEN 70 WHEN @b THEN 115 WHEN @c THEN 104 END)<>3
    THROW 52999,'Balance check failed',1;
SELECT 'OK transfer, replay, exchange, inventory' result;
ROLLBACK;
END TRY
BEGIN CATCH
    IF XACT_STATE()<>0 ROLLBACK;
    THROW;
END CATCH;
GO
IF DB_NAME()<>'LinkWinFmis' OR @@TRANCOUNT<>0 THROW 52990,N'请单独连接开发库 LinkWinFmis',1;
BEGIN TRY
SET XACT_ABORT ON;
BEGIN TRAN;
DECLARE @uid int=(SELECT TOP(1) Id FROM LinkWinBase.dbo.tb_Auth_User WHERE IsAdmin=1 AND IsActived=1 AND IsDeleted=0 ORDER BY Id),
    @co int,@a int,@b int,@c int,@key uniqueidentifier=NEWID(),@d date='20260101',
    @code varchar(16)=LEFT(CONVERT(varchar(36),NEWID()),12);
INSERT LinkWinBase.dbo.tb_Basc_Company(Code,NameLc,NameEn,CrNumber,LegalName,CountryId,ExpDate,IsActived,IsDeleted,CreatorId,CreatorNic,CreateTime)
VALUES(@code,@code,@code,@code,@code,1,'20301231',1,0,@uid,'verify',SYSUTCDATETIME());
SET @co=SCOPE_IDENTITY();
INSERT dbo.tb_Fins_Company(CompanyId,BaseCurrency,OpenDate,IsActived,CreatorId,CreatorNic,CreateTime)
VALUES(@co,'SAR',@d,1,@uid,'verify',SYSUTCDATETIME());
INSERT dbo.tb_Base_AccountFund(ShortName,AccountType,AccountName,AccountNum,AccountBank,CountryId,Currency,AllowMinus,
    MakerId,NeedApprove,ApproveType,ApproverId,ReconcilerId,OpenAmount,CalcAmount,TranAmount,IsDeleted,CreatorId,CreatorNic,
    CreateTime,CompanyId,OpenDate,Statusi)
SELECT @code+v.k,3,@code,@code+v.k,@code,1,v.cur,0,@uid,0,1,@uid,@uid,100,100,100,0,@uid,'verify',SYSUTCDATETIME(),@co,@d,1
FROM (VALUES('A','SAR'),('B','SAR'),('C','USD')) v(k,cur);
SELECT @a=MAX(IIF(ShortName=@code+'A',Id,NULL)),@b=MAX(IIF(ShortName=@code+'B',Id,NULL)),@c=MAX(IIF(ShortName=@code+'C',Id,NULL)) FROM dbo.tb_Base_AccountFund WHERE CompanyId=@co;
DECLARE @p int=(SELECT TOP 1 Id FROM dbo.tb_Base_PartyInfo WHERE PartyType=1),@s int=(SELECT TOP 1 Id FROM dbo.tb_Base_PartyInfo WHERE PartyType=2),
 @args nvarchar(max),@ar int,@ap int,@receipt int,@supplierAccount int,@po int,@freeze int;

INSERT dbo.tb_Fins_Bill(CompanyId,Side,OrderId,PartyId,PartyName,Currency,Amount,BusinessPaid,ConfirmationId,ConfirmBillId,PostingDate,DueDate,CreatorId)
VALUES(@co,'AR',-1,@p,'test','SAR',60,0,-11,-11,@d,@d,@uid),(@co,'AP',-1,@s,'test','SAR',60,0,-12,-12,@d,@d,@uid);
INSERT dbo.tb_Fins_BillItem(BillId,LineIndex,SourceKey,FeeItemId,Amount,BusinessPaid,Snapshot,CreatorId)
SELECT Id,1,'test',1,Amount,0,'{}',@uid FROM dbo.tb_Fins_Bill WHERE CompanyId=@co;
SELECT @ar=MAX(IIF(b.Side='AR',i.Id,NULL)),@ap=MAX(IIF(b.Side='AP',i.Id,NULL)) FROM dbo.tb_Fins_Bill b JOIN dbo.tb_Fins_BillItem i ON b.Id=i.BillId WHERE b.CompanyId=@co;
INSERT dbo.tb_Base_PartyRelation(CompanyId,CustomerPartyId,SupplierPartyId,IsActived,CreatorId,CreatorNic,CreateTime)
VALUES(@co,@p,@s,1,@uid,'verify',SYSUTCDATETIME());
INSERT dbo.tb_Base_PartyAccount(CompanyId,PartyId,Currency,Bank,AccountName,AccountNum,IsDefault,IsActived,CreatorId,CreatorNic,CreateTime)
VALUES(@co,@s,'SAR','verify','verify',@code,1,1,@uid,'verify',SYSUTCDATETIME());
SET @supplierAccount=SCOPE_IDENTITY();
DECLARE @common nvarchar(500)=CONCAT('{"companyId":',@co,',"businessDate":"2026-01-01","evidence":"verify","accountId":',@a);
SET @args=CONCAT(@common,',"amount":20,"partyId":',@p,'}');
EXEC dbo.usp_Fins_Command @uid,@key,'Receive',@args;
EXEC dbo.usp_Fins_Command @uid,@key,'Receive',@args;
SELECT @receipt=ResultId FROM dbo.tb_Fins_Request WHERE RequestId=@key;
SET @key=NEWID();
SET @args=CONCAT(@common,',"sourceId":',@ar,',"targetId":',@receipt,',"amount":12,"received":12}');
EXEC dbo.usp_Fins_Command @uid,@key,'ReceiveApply',@args;
SET @key=NEWID();
SET @args=CONCAT(@common,',"sourceId":',@ar,',"targetId":',@ap,',"amount":10,"received":10}');
EXEC dbo.usp_Fins_Command @uid,@key,'Offset',@args;
IF (SELECT Applied FROM dbo.tb_Fins_BillItem WHERE Id=@ar)<>22 THROW 52998,'ar failed',1;
SET @key=NEWID();
SET @args=CONCAT(@common,',"currency":"SAR","partyId":',@s,',"lines":[{"id":',@ap,',"amount":50}]}');
EXEC dbo.usp_Fins_Command @uid,@key,'StatementAP',@args;
DECLARE @si int=(SELECT Id FROM dbo.tb_Fins_StatementItem WHERE BillItemId=@ap);
SET @key=NEWID();
SET @args=CONCAT(@common,',"sourceId":',@si,',"amount":40}');
EXEC dbo.usp_Fins_Command @uid,@key,'ReplyAP',@args;
SET @key=NEWID();
SET @args=CONCAT(@common,',"sourceId":',@ap,',"amount":30}');
EXEC dbo.usp_Fins_Command @uid,@key,'PayRequest',@args;
SELECT @po=ResultId FROM dbo.tb_Fins_Request WHERE RequestId=@key;
UPDATE dbo.tb_Pays_Order SET CreatorId=-1 WHERE Id=@po;
SET @key=NEWID();
SET @args=CONCAT(@common,',"sourceId":',@po,',"targetId":',@supplierAccount,',"amount":30}');
EXEC dbo.usp_Fins_Command @uid,@key,'Approve',@args;
SELECT @freeze=ResultId FROM dbo.tb_Fins_Request WHERE RequestId=@key;
SET @key=NEWID();
SET @args=CONCAT(@common,',"sourceId":',@po,',"targetId":',@freeze,',"amount":12}');
EXEC dbo.usp_Fins_Command @uid,@key,'Pay',@args;
EXEC dbo.usp_Fins_Command @uid,@key,'Pay',@args;
IF NOT EXISTS(SELECT 1 FROM dbo.tb_Base_AccountFund WHERE Id=@a AND CalcAmount=108 AND FrozenAmount=18) THROW 52998,'fund failed',1;
IF NOT EXISTS(SELECT 1 FROM dbo.tb_Fins_BillItem WHERE Id=@ap AND Applied=22) THROW 52998,'ap failed',1;
UPDATE dbo.tb_Base_AccountFund SET AccountType=1 WHERE Id=@a;
SET @key=NEWID();
SET @args=CONCAT(@common,',"bankRows":[{"externalId":"test","businessDate":"2026-01-01","postingDate":"2026-01-01","amount":20,"balance":120,"evidence":"test"}]}');
EXEC dbo.usp_Fins_Command @uid,@key,'Import',@args;
DECLARE @bank int=(SELECT Id FROM dbo.tb_Bank_Transaction WHERE AccountFundId=@a),@j int=(SELECT Id FROM dbo.tb_Fund_Journal WHERE AccountFundId=@a AND Amount=20);
SET @key=NEWID();
SET @args=CONCAT(@common,',"lines":[{"id":',@bank,',"targetId":',@j,',"amount":20}]}');
EXEC dbo.usp_Fins_Command @uid,@key,'Match',@args;
IF NOT EXISTS(SELECT 1 FROM dbo.tb_Bank_Transaction WHERE Id=@bank AND Applied=20) THROW 52998,'bank failed',1;
SELECT 'OK receipt + offset + AP statement + approval + partial payment + replay + bank match' AS verified;
INSERT dbo.tb_Base_PartySetting(CompanyId,PartyId,Currency,Terms,CreditDays,NeedStatement,AllowPrepay,IsActived,CreatorId,CreatorNic,CreateTime)
VALUES(@co,@s,'SAR',1,0,0,1,1,@uid,'verify',SYSUTCDATETIME());
SET @key=NEWID();
SET @args=CONCAT(@common,',"partyId":',@s,',"currency":"SAR","amount":12}');
EXEC dbo.usp_Fins_Command @uid,@key,'Prepay',@args;
SELECT @po=ResultId FROM dbo.tb_Fins_Request WHERE RequestId=@key;
UPDATE dbo.tb_Pays_Order SET CreatorId=-1 WHERE Id=@po;
SET @key=NEWID();
SET @args=CONCAT(@common,',"sourceId":',@po,',"targetId":',@supplierAccount,',"amount":12}');
EXEC dbo.usp_Fins_Command @uid,@key,'Approve',@args;
SELECT @freeze=ResultId FROM dbo.tb_Fins_Request WHERE RequestId=@key;
SET @key=NEWID();
SET @args=CONCAT(@common,',"sourceId":',@po,',"targetId":',@freeze,',"amount":12}');
EXEC dbo.usp_Fins_Command @uid,@key,'Pay',@args;
EXEC dbo.usp_Fins_Command @uid,@key,'Pay',@args;

DECLARE @record int=(SELECT ResultId FROM dbo.tb_Fins_Request WHERE RequestId=@key);
SET @key=NEWID();
SET @args=CONCAT(@common,',"sourceId":',@record,',"amount":6}');
EXEC dbo.usp_Fins_Command @uid,@key,'SupplierRefund',@args;
EXEC dbo.usp_Fins_Command @uid,@key,'SupplierRefund',@args;
IF NOT EXISTS(SELECT 1 FROM dbo.tb_Pays_Record WHERE Id=@record AND Applied=6) THROW 52997,'supplier refund failed',1;
SET @key=NEWID();
SET @args=CONCAT(@common,',"sourceId":',@receipt,',"amount":8}');
EXEC dbo.usp_Fins_Command @uid,@key,'CustomerRefund',@args;
SELECT @po=ResultId FROM dbo.tb_Fins_Request WHERE RequestId=@key;
IF NOT EXISTS(SELECT 1 FROM dbo.tb_Recs_Record WHERE Id=@receipt AND Applied=20) THROW 52997,'reserve failed',1;
SET @key=NEWID();
SET @args=CONCAT(@common,',"sourceId":',@po,'}');
EXEC dbo.usp_Fins_Command @uid,@key,'Return',@args;
IF NOT EXISTS(SELECT 1 FROM dbo.tb_Recs_Record WHERE Id=@receipt AND Applied=12) THROW 52997,'cancel failed',1;
INSERT dbo.tb_Base_PartyAccount(CompanyId,PartyId,Currency,Bank,AccountName,AccountNum,IsDefault,IsActived,CreatorId,CreatorNic,CreateTime)
VALUES(@co,@p,'SAR','verify','verify',@code+'P',1,1,@uid,'verify',SYSUTCDATETIME());
SET @supplierAccount=SCOPE_IDENTITY();

SET @key=NEWID();
SET @args=CONCAT(@common,',"sourceId":',@receipt,',"amount":8}');
EXEC dbo.usp_Fins_Command @uid,@key,'CustomerRefund',@args;
SELECT @po=ResultId FROM dbo.tb_Fins_Request WHERE RequestId=@key;
UPDATE dbo.tb_Pays_Order SET CreatorId=-1 WHERE Id=@po;
SET @key=NEWID();
SET @args=CONCAT(@common,',"sourceId":',@po,',"targetId":',@supplierAccount,',"amount":8}');
EXEC dbo.usp_Fins_Command @uid,@key,'Approve',@args;
SELECT @freeze=ResultId FROM dbo.tb_Fins_Request WHERE RequestId=@key;
SET @key=NEWID();
SET @args=CONCAT(@common,',"sourceId":',@po,',"targetId":',@freeze,',"amount":8}');
EXEC dbo.usp_Fins_Command @uid,@key,'Pay',@args;
EXEC dbo.usp_Fins_Command @uid,@key,'Pay',@args;

IF NOT EXISTS(SELECT 1 FROM dbo.tb_Base_AccountFund WHERE Id=@a AND CalcAmount=94 AND FrozenAmount=18) THROW 52997,'customer refund failed',1;
SELECT 'OK refunds' AS verified;
ROLLBACK;
END TRY
BEGIN CATCH
    IF XACT_STATE()<>0 ROLLBACK;
    THROW;
END CATCH;
GO
IF DB_NAME()<>'LinkWinFmis' OR @@TRANCOUNT<>0 THROW 52990,N'请单独连接开发库 LinkWinFmis',1;
BEGIN TRY
SET XACT_ABORT ON;
BEGIN TRAN;
DECLARE @uid int=(SELECT TOP(1) Id FROM LinkWinBase.dbo.tb_Auth_User WHERE IsAdmin=1 AND IsActived=1 AND IsDeleted=0 ORDER BY Id),
    @co int,@a int,@b int,@c int,@key uniqueidentifier=NEWID(),@d date='20260101',
    @code varchar(16)=LEFT(CONVERT(varchar(36),NEWID()),12);
INSERT LinkWinBase.dbo.tb_Basc_Company(Code,NameLc,NameEn,CrNumber,LegalName,CountryId,ExpDate,IsActived,IsDeleted,CreatorId,CreatorNic,CreateTime)
VALUES(@code,@code,@code,@code,@code,1,'20301231',1,0,@uid,'verify',SYSUTCDATETIME());
SET @co=SCOPE_IDENTITY();
INSERT dbo.tb_Fins_Company(CompanyId,BaseCurrency,OpenDate,IsActived,CreatorId,CreatorNic,CreateTime)
VALUES(@co,'SAR',@d,1,@uid,'verify',SYSUTCDATETIME());
INSERT dbo.tb_Base_AccountFund(ShortName,AccountType,AccountName,AccountNum,AccountBank,CountryId,Currency,AllowMinus,
    MakerId,NeedApprove,ApproveType,ApproverId,ReconcilerId,OpenAmount,CalcAmount,TranAmount,IsDeleted,CreatorId,CreatorNic,
    CreateTime,CompanyId,OpenDate,Statusi)
SELECT @code+v.k,3,@code,@code+v.k,@code,1,v.cur,0,@uid,0,1,@uid,@uid,100,100,100,0,@uid,'verify',SYSUTCDATETIME(),@co,@d,1
FROM (VALUES('A','SAR'),('B','SAR'),('C','USD')) v(k,cur);
SELECT @a=MAX(IIF(ShortName=@code+'A',Id,NULL)),@b=MAX(IIF(ShortName=@code+'B',Id,NULL)),@c=MAX(IIF(ShortName=@code+'C',Id,NULL)) FROM dbo.tb_Base_AccountFund WHERE CompanyId=@co;
DECLARE @p int=(SELECT TOP 1 Id FROM dbo.tb_Base_PartyInfo WHERE PartyType=1),@s int=(SELECT TOP 1 Id FROM dbo.tb_Base_PartyInfo WHERE PartyType=2),
 @args nvarchar(max),@ar int,@ap int,@receipt int,@supplierAccount int,@po int,@freeze int;

DECLARE @order int=-ABS(CHECKSUM(NEWID())),@cost int,@supplier int=(SELECT SourceId FROM dbo.tb_Base_PartyInfo WHERE Id=@s);
INSERT dbo.tb_Fins_OrderCompany(OrderId,CompanyId,CreatorId) VALUES(@order,@co,@uid);
INSERT LinkWinBzss.dbo.tb_Order_ServiceCost(OrderId,ObjType,ObjectId,ServItemCostId,ServStatusId,FeeItemId,CostStatusi,PayFeeType,IsRequired,SuppType,SupplierId,Currency,Amount,IsDeleted,CreatorId,CreatorNic,CreateTime)
VALUES(@order,1,@order,1,1,1,2,1,1,'test',@supplier,'SAR',30,0,@uid,'verify',SYSUTCDATETIME());
SET @cost=SCOPE_IDENTITY();
EXEC dbo.usp_Fins_ImportOrder @order,@uid,'cost';
EXEC dbo.usp_Fins_ImportOrder @order,@uid,'cost';
SELECT @po=PayOrderId FROM dbo.tb_Pays_OrderItem WHERE ServiceCostId=@cost;
IF @@ROWCOUNT<>1 THROW 52991,'pay request failed',1;
INSERT dbo.tb_Base_PartyAccount(CompanyId,PartyId,Currency,Bank,AccountName,AccountNum,IsDefault,IsActived,CreatorId,CreatorNic,CreateTime)
VALUES(@co,@s,'SAR','verify','verify',@code,1,1,@uid,'verify',SYSUTCDATETIME());
SET @supplierAccount=SCOPE_IDENTITY();
DECLARE @common nvarchar(500)=CONCAT('{"companyId":',@co,',"businessDate":"2026-01-01","evidence":"verify","accountId":',@a);
UPDATE dbo.tb_Pays_Order SET CreatorId=-1 WHERE Id=@po;
SET @key=NEWID();
SET @args=CONCAT(@common,',"sourceId":',@po,',"targetId":',@supplierAccount,',"amount":30}');
EXEC dbo.usp_Fins_Command @uid,@key,'Approve',@args;
SELECT @freeze=ResultId FROM dbo.tb_Fins_Request WHERE RequestId=@key;
SET @key=NEWID();
SET @args=CONCAT(@common,',"sourceId":',@po,',"targetId":',@freeze,',"amount":12}');
EXEC dbo.usp_Fins_Command @uid,@key,'Pay',@args;
EXEC dbo.usp_Fins_Command @uid,@key,'Pay',@args;
IF NOT EXISTS(SELECT 1 FROM LinkWinBzss.dbo.tb_Order_ServiceCost WHERE Id=@cost AND CostStatusi=2) THROW 52992,'partial failed',1;
SET @key=NEWID();
SET @args=CONCAT(@common,',"sourceId":',@po,',"targetId":',@freeze,',"amount":18}');
EXEC dbo.usp_Fins_Command @uid,@key,'Pay',@args;
IF NOT EXISTS(SELECT 1 FROM LinkWinBzss.dbo.tb_Order_ServiceCost WHERE Id=@cost AND CostStatusi=3) THROW 52993,'paid failed',1;
INSERT LinkWinBzss.dbo.tb_Finis_Confirmation(Side,OrderId,Statusi,Operation,Reason,InputJson,SnapshotJson,CreatorId,CreatorNic,CreateTime)
VALUES('AP',@order,3,'approve','','{}','{}',@uid,'verify',SYSUTCDATETIME());
DECLARE @rev int=SCOPE_IDENTITY();
INSERT LinkWinBzss.dbo.tb_Finis_ConfirmBill(ConfirmationId,PartyId,Currency,Amount,Paid,LinesJson,CreatorId,CreatorNic,CreateTime)
VALUES(@rev,@supplier,'SAR',30,30,CONCAT('[{"key":"c1","feeId":1,"costId":',@cost,',"partyId":',@supplier,',"currency":"SAR","amount":30,"paid":30}]'),@uid,'verify',SYSUTCDATETIME());
EXEC dbo.usp_Fins_ImportOrder @order,@uid,'confirm','AP';
EXEC dbo.usp_Fins_ImportOrder @order,@uid,'confirm','AP';
IF (SELECT COUNT(*) FROM dbo.tb_Fins_BillItem WHERE ServiceCostId=@cost AND Applied=30)<>1 OR
 NOT EXISTS(SELECT 1 FROM dbo.tb_Base_AccountFund WHERE Id=@a AND CalcAmount=70 AND FrozenAmount=0)
 THROW 52994,'apply failed',1;
SELECT 'OK cost + partial + paid + auto apply' result;
EXEC dbo.usp_Fins_ImportOrder @order,@uid,'feePaid';
THROW 52995,'direct payment should be blocked',1;
END TRY
BEGIN CATCH
    IF XACT_STATE()<>0 ROLLBACK;
    IF ERROR_NUMBER()<>52209 THROW;
    SELECT 'OK direct payment blocked' result;
END CATCH;
GO

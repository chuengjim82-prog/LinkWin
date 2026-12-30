SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME()<>'LinkWinDocs' THROW 51510,'Expected LinkWinDocs',1;
BEGIN TRY
BEGIN TRAN;
IF OBJECT_ID('dbo.tb_OcrAi_Profile') IS NULL
BEGIN
 CREATE TABLE dbo.tb_OcrAi_Profile(
 Id int IDENTITY PRIMARY KEY, OcrAction varchar(64) NOT NULL, ProfileCode varchar(64) NOT NULL,
 NameLtId int NOT NULL, ActionCode varchar(64) NULL, ModelCode varchar(64) NOT NULL REFERENCES dbo.tb_OcrAi_AiModel(Code),
 OcrPrompt nvarchar(max) NOT NULL, OcrCheckRule nvarchar(max) NOT NULL CHECK(ISJSON(OcrCheckRule)=1),
 MatchRule nvarchar(max) NOT NULL CHECK(ISJSON(MatchRule)=1), Priority int NOT NULL, IsDefault bit NOT NULL,
 Version int NOT NULL CHECK(Version>0), IsActive bit NOT NULL, Remark nvarchar(500) NULL,
 CreatorId int NOT NULL, CreatorNic nvarchar(64) NULL, CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
 UpdaterId int NULL, UpdateTime datetime2(3) NULL, RowVer rowversion,
 UNIQUE(ProfileCode,Version));
 CREATE UNIQUE INDEX UX_Profile_Code ON dbo.tb_OcrAi_Profile(ProfileCode) WHERE IsActive=1;
 CREATE UNIQUE INDEX UX_Profile_Default ON dbo.tb_OcrAi_Profile(OcrAction) WHERE IsActive=1 AND IsDefault=1;
END;
IF COL_LENGTH('dbo.tb_OcrAi_Recognition','ProfileId') IS NULL
 ALTER TABLE dbo.tb_OcrAi_Recognition ADD OcrAction varchar(64) NULL, ProfileId int NULL REFERENCES dbo.tb_OcrAi_Profile(Id),
 ProfileCode varchar(64) NULL,ProfileVersion int NULL,MatchType varchar(20) NULL,MatchResult nvarchar(256) NULL;
DECLARE @area int=(SELECT Id FROM LinkWinBase.dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaType=3 AND AreaCode='OcrAi.Profile' AND IsDeleted=0);
IF @area IS NULL
BEGIN
 INSERT LinkWinBase.dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
 VALUES(0,0,3,'OcrAi.Profile',N'识别方案',100,0,0,'Docs',SYSUTCDATETIME());
 SET @area=SCOPE_IDENTITY();
END;
DECLARE @seed TABLE(code varchar(64),zh nvarchar(100),en nvarchar(100),ar nvarchar(100),matchJson nvarchar(500),prompt nvarchar(500));
INSERT @seed VALUES
('BL',N'通用海运提单','Bill of lading',N'بوليصة شحن',N'{}',N'按海运提单的实际栏位提取，注意跨页货柜清单。'),
('Invoice',N'通用商业发票','Commercial invoice',N'فاتورة تجارية',N'{}',N'核对商业发票上的发票编号、币种及最终金额。'),
('BL_MSC',N'MSC 提单','MSC bill of lading',N'بوليصة شحن MSC',N'{"CarrierCode":["MSC"],"Keywords":["MEDITERRANEAN SHIPPING COMPANY","MSC MEDITERRANEAN"],"MatchMode":"Any"}',N'优先查找 MSC 提单 B/L No.，勿把订舱号作为提单号。'),
('BL_COSCO',N'中远海运提单','COSCO bill of lading',N'بوليصة شحن COSCO',N'{"CarrierCode":["COSCO"],"Keywords":["COSCO SHIPPING LINES","COSCO SHIPPING"],"MatchMode":"Any"}',N'注意 COSCO 提单中的 B/L NO. 和附页 Container No. / Seal No. 的对应关系。'),
('BL_MAERSK',N'马士基提单','Maersk bill of lading',N'بوليصة شحن ميرسك',N'{"CarrierCode":["MAERSK"],"Keywords":["MAERSK LINE","MAERSK A/S","A.P. MOLLER - MAERSK"],"MatchMode":"Any"}',N'优先查找 Maersk 的 Bill of Lading Number，区分 Shipment No. 和提单号。');
DELETE s FROM @seed s WHERE EXISTS(SELECT 1 FROM dbo.tb_OcrAi_Profile p WHERE p.ProfileCode=s.code);
INSERT LinkWinBase.dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT @area,'Profile.'+code,code,zh,0,0,0,'Docs',SYSUTCDATETIME() FROM @seed;
INSERT LinkWinBase.dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT t.Id,l.Id,IIF(l.LangCode='en',s.en,s.ar),0,0,'Docs',SYSUTCDATETIME()
FROM @seed s JOIN LinkWinBase.dbo.tb_Basc_LangText t ON t.AreaId=@area AND t.TextCode='Profile.'+s.code AND t.IsDeleted=0
CROSS JOIN LinkWinBase.dbo.tb_Basc_Language l WHERE l.LangCode IN ('en','ar') AND l.IsDeleted=0;
INSERT dbo.tb_OcrAi_Profile(OcrAction,ProfileCode,NameLtId,ActionCode,ModelCode,OcrPrompt,OcrCheckRule,MatchRule,Priority,IsDefault,Version,IsActive,CreatorId,CreatorNic)
SELECT IIF(s.code='Invoice','Invoice','BL'),s.code,t.Id,IIF(s.code='Invoice','Invoice','BL'),'BillVision',s.prompt,
 IIF(s.code='Invoice','{"Required":["InvoiceNo","Currency","TtlAmount"]}','{"Required":["WaybillNo"]}'),s.matchJson,
 IIF(s.matchJson='{}',0,100),IIF(s.matchJson='{}',1,0),1,1,0,'Docs'
FROM @seed s JOIN LinkWinBase.dbo.tb_Basc_LangText t ON t.AreaId=@area AND t.TextCode='Profile.'+s.code AND t.IsDeleted=0;
-- 仅升级拆分前的旧模板。拆分后由业务附件定义维护识别分类。
IF COL_LENGTH('LinkWinBzss.dbo.tb_Base_Serv4ItemAttn','AttnType') IS NOT NULL
 AND COL_LENGTH('LinkWinBzss.dbo.tb_Base_Serv4ItemAttn','OcrAction') IS NULL
BEGIN
 ALTER TABLE LinkWinBzss.dbo.tb_Base_Serv4ItemAttn ADD OcrAction varchar(64) NULL;
 EXEC('UPDATE LinkWinBzss.dbo.tb_Base_Serv4ItemAttn SET OcrAction=AttnType,NeExtract=1 WHERE AttnType IN (''BL'',''Invoice'') AND IsDeleted=0');
END;
COMMIT;
END TRY BEGIN CATCH
 IF @@TRANCOUNT>0 ROLLBACK;
 THROW;
END CATCH;

-- 在 doc/sql 目录用 sqlcmd -b -f 65001 -d LinkWinBase -i NameLtCn.sql 执行。
-- 表和视图均先于新服务部署。三库同实例，暂停业务写入。保留已删除行的中文快照。
:ON ERROR EXIT
SET XACT_ABORT ON;
SET NOCOUNT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
IF DB_NAME() <> 'LinkWinBase' THROW 51200, N'请连接 LinkWinBase。', 1;
BEGIN TRANSACTION;
DECLARE @lock int;
EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',@LockMode='Exclusive',
    @LockOwner='Transaction',@LockTimeout=10000;
IF @lock<0 THROW 51201, N'语言维护正在使用。', 1;

DECLARE @apply bit=1;
:r NameLtCnRows.sql
GO
USE LinkWinBzss;
GO
:r NameLtCnViews.sql
GO
USE LinkWinDocs;
GO
-- 该视图通过 m.* 投影模型，刷新列元数据。保留既有 Zh、En、Ar 接口。
EXEC sys.sp_refreshview N'dbo.vw_OcrAi_AiModel';
IF COL_LENGTH('dbo.vw_OcrAi_AiModel','NameLtCn') IS NULL THROW 51202,N'模型视图缺少中文副本。',1;
GO
:r MenuSeed.sql
GO
COMMIT TRANSACTION;

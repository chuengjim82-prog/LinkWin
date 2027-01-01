-- 只读检查。请在 doc/sql 目录运行 sqlcmd -b -f 65001 -d LinkWinBase -i NameLtCnCheck.sql。
:ON ERROR EXIT
SET NOCOUNT ON;
IF DB_NAME() <> 'LinkWinBase' THROW 51200, N'请连接 LinkWinBase。', 1;
DECLARE @apply bit=0;
:r NameLtCnRows.sql

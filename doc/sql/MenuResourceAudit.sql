-- LinkWinBase，只读核对 Common.Menu 回退文案，按应用和菜单编码匹配。
SET NOCOUNT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51000,'Expected LinkWinBase',1;
;WITH audit AS (
    SELECT a.AppsId,t.TextCode,t.DefaultVal AS ResourceZh,m.Id AS MenuId,n.DefaultVal AS MenuZh,
        CASE WHEN a.AppsId=0 AND t.TextCode='home' THEN 'shared'
             WHEN m.Id IS NULL THEN 'independent'
             WHEN n.Id IS NULL THEN 'missing-link'
             WHEN n.DefaultVal<>t.DefaultVal OR EXISTS (
                SELECT LanguageId,LangTextVal FROM dbo.tb_Basc_LangTextItem WHERE LangTextId=t.Id AND IsDeleted=0
                EXCEPT SELECT LanguageId,LangTextVal FROM dbo.tb_Basc_LangTextItem WHERE LangTextId=n.Id AND IsDeleted=0)
             OR EXISTS (
                SELECT LanguageId,LangTextVal FROM dbo.tb_Basc_LangTextItem WHERE LangTextId=n.Id AND IsDeleted=0
                EXCEPT SELECT LanguageId,LangTextVal FROM dbo.tb_Basc_LangTextItem WHERE LangTextId=t.Id AND IsDeleted=0)
             THEN 'different' ELSE 'matched' END AS Status
    FROM dbo.tb_Basc_LangArea a JOIN dbo.tb_Basc_LangText t ON t.AreaId=a.Id AND t.IsDeleted=0
    LEFT JOIN dbo.tb_Auth_AppsMenu m ON a.AppsId IN (0,m.AppsId) AND m.MenuCode=t.TextCode AND m.IsDeleted=0
    LEFT JOIN dbo.tb_Basc_LangText n ON n.Id=m.NameLtId AND n.IsDeleted=0
    WHERE a.AreaCode='Common.Menu' AND a.AreaType=1 AND a.IsDeleted=0
)
SELECT Status,COUNT(*) OVER(PARTITION BY Status) AS StatusCount,AppsId,TextCode,ResourceZh,MenuId,MenuZh
FROM audit ORDER BY Status,AppsId,TextCode;

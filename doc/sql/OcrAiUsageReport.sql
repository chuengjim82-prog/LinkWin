-- LinkWinDocs，每月按应用、单据、模型及币种分组。金额仅统计已知部分。
IF DB_NAME() <> N'LinkWinDocs' THROW 51000, 'Expected LinkWinDocs', 1;
DECLARE @start date = DATEFROMPARTS(YEAR(SYSUTCDATETIME()),MONTH(SYSUTCDATETIME()),1);
SELECT @start AS MonthUtc, AppId, AttnType, ModelId, Provider, ModelName, Currency,
    COUNT_BIG(*) AS Calls, COUNT_BIG(CASE WHEN IsSuccess=1 THEN 1 END) AS Successes,
    COUNT_BIG(CASE WHEN IsSuccess=0 THEN 1 END) AS Failures,
    COUNT_BIG(CASE WHEN IsSuccess IS NULL THEN 1 END) AS PendingOrUnknown,
    SUM(CONVERT(bigint,InputTokens)) AS InputTokens, SUM(CONVERT(bigint,OutputTokens)) AS OutputTokens,
    SUM(TotalAmount) AS KnownAmount, COUNT_BIG(*)-COUNT_BIG(TotalAmount) AS UnpricedCalls
FROM dbo.tb_OcrAi_AiUsage
WHERE CreateTime>=@start AND CreateTime<DATEADD(month,1,@start)
GROUP BY AppId, AttnType, ModelId, Provider, ModelName, Currency
ORDER BY AppId, AttnType, ModelId, Currency;

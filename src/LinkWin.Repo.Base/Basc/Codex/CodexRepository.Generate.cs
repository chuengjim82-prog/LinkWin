namespace LinkWin.Repo.Base.Basc;

public partial interface ICodexRepository
{
    Task<string?> GenerateAsync(string code, CancellationToken ct = default);
}

public partial class CodexRepository
{
    public async Task<string?> GenerateAsync(string code, CancellationToken ct = default)
    {
        // 存储过程只按 Code 查找，先排除停用或已删除的规则。流水号由存储过程维护。
        const string sql = """
            DECLARE @generated varchar(50);
            IF EXISTS (
                SELECT 1 FROM dbo.tb_Basc_Codex
                WHERE Code = @ruleCode AND IsActived = 1 AND IsDeleted = 0
            )
                EXEC dbo.sspBascCodexGenerate @Code = @ruleCode, @Codex = @generated OUTPUT;
            SELECT @generated;
            """;
        return await Fsql.Ado.ExecuteScalarAsync(sql, new { ruleCode = code }, ct) as string;
    }
}

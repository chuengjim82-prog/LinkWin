namespace LinkWin.Serv.Base.Basc;

public partial interface ICodexService
{
    /// <summary>按单据编码规则 Code 生成并占用一个新编号。仅在正式取号时调用。</summary>
    Task<string> GenerateAsync(string code, CancellationToken ct = default);
}

public partial class CodexService
{
    public async Task<string> GenerateAsync(string code, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(code))
            throw new BusinessException("请输入单据编码规则的编码");

        code = code.Trim();
        if (code.Length > 50)
            throw new BusinessException("单据编码规则的编码不能超过 50 个字符");

        var number = await _repo.GenerateAsync(code, ct);
        if (string.IsNullOrWhiteSpace(number))
            throw new BusinessException($"未能生成单据编号，请检查编码规则「{code}」是否存在、已启用且配置正确");
        return number;
    }
}

namespace LinkWin.Serv.Base.Basc;

public partial interface ICodexService
{
    /// <summary>按单据编码规则 Code 生成并占用一个新编号。仅在正式取号时调用。</summary>
    Task<string> GenerateAsync(string code, CancellationToken ct = default);
}

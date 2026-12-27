using LinkWin.Ent.Docs.OcrAi;

namespace LinkWin.Serv.Docs.Ai;

public interface IProviderAccess
{
    byte[] Protect(string code, string url, string key);
    Task<int> TestAsync(AiProvider provider, CancellationToken ct);
}

namespace LinkWin.Serv.Docs.Ai;

public interface IVisionProvider
{
    string Protocol { get; }
    Task<string> ExtractAsync(ModelRoute route, IReadOnlyList<string> pages, string prompt, VisionUsage usage, CancellationToken ct);
}

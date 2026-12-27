using LinkWin.Ent.Docs.Doc;

namespace LinkWin.Serv.Docs.Ai;

public interface IRecognitionPipeline
{
    Task PrepareAsync(Recognition row, byte[] input, string? carrier, string? manual, CancellationToken ct);
    Task ExecuteAsync(Recognition row, CancellationToken ct);
}

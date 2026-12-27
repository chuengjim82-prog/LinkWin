namespace LinkWin.Serv.Docs.Ai;

public sealed class RecognitionException(string code, bool retry = false) : Exception(code)
{
    public bool Retry { get; } = retry;
}

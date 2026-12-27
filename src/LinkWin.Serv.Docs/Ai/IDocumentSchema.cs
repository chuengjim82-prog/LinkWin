namespace LinkWin.Serv.Docs.Ai;

public interface IDocumentSchema
{
    string Type { get; }
    string Version { get; }
    string Prompt { get; }
    (string Result, string Validation) Normalize(string json);
}

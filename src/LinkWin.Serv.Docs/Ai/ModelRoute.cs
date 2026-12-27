using LinkWin.Ent.Docs.OcrAi;

namespace LinkWin.Serv.Docs.Ai;

public sealed record ModelRoute(AiProvider Connection, AiModel Settings);

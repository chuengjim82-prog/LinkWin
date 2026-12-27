namespace LinkWin.Serv.Docs.Ai;

// 独立传递消耗量，模型输出被截断时仍可记录已计费的 Token。
public sealed class VisionUsage
{
    public int? InputTokens { get; set; }
    public int? OutputTokens { get; set; }
}

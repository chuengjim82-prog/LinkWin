using LinkWin.Ent.Bzss.Base;

namespace LinkWin.Repo.Bzss.Base;

public sealed class ConsigneeNoRow
{
    public ConsigneeNo Entity { get; set; } = null!;
    public string? ConsigneeName { get; set; }
    public string? PortTextCn { get; set; }
    public int? PortTextId { get; set; }
    public string? CustPortName { get; set; }
}

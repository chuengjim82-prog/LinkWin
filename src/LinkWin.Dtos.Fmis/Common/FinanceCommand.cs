using System.ComponentModel.DataAnnotations;

namespace LinkWin.Dtos.Fmis.Common;

public sealed class FinanceCommand
{
    public Guid RequestId { get; set; }
    public int AccountId { get; set; }
    public int TargetId { get; set; }
    public int ItemId { get; set; }
    public decimal Amount { get; set; }
    public decimal Received { get; set; }
    public DateOnly BusinessDate { get; set; }
    [Required, MaxLength(250)]
    public string Evidence { get; set; } = "";
}

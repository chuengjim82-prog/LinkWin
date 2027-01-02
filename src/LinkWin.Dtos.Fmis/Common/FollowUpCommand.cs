using System.ComponentModel.DataAnnotations;

namespace LinkWin.Dtos.Fmis.Common;

public sealed class FollowUpCommand
{
    [Range(1, int.MaxValue)] public int OrderId { get; set; }
    [Required, MaxLength(500)] public string Note { get; set; } = "";
    [Required, RegularExpression("Unbound|Review")] public string Reason { get; set; } = "";
    public Guid RequestId { get; set; }
}

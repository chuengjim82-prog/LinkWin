using System.ComponentModel.DataAnnotations;

namespace LinkWin.Dtos.Fmis.Common;

public sealed class DeskCommand
{
    public string? Scope { get; set; }
    public Guid RequestId { get; set; }
    [Range(1,int.MaxValue)] public int CompanyId { get; set; }
    public int? AccountId { get; set; }
    public int? SourceId { get; set; }
    public int? TargetId { get; set; }
    public int? PartyId { get; set; }
    [MaxLength(3)] public string? Currency { get; set; }
    public DateOnly BusinessDate { get; set; }
    public decimal? Amount { get; set; }
    public decimal? Received { get; set; }
    [Required, MaxLength(250)] public string Evidence { get; set; } = "";
    [MaxLength(500)] public List<AllocationLine>? Lines { get; set; }
    [MaxLength(5000)] public List<BankLine>? BankRows { get; set; }

    public sealed record AllocationLine(int Id, int? TargetId, decimal Amount);
    public sealed class BankLine
    {
        [MaxLength(100)] public string? ExternalId { get; set; }
        public DateOnly BusinessDate { get; set; }
        public DateOnly PostingDate { get; set; }
        public decimal Amount { get; set; }
        public decimal? Balance { get; set; }
        [Required, MaxLength(250)] public string Evidence { get; set; } = "";
    }
}

using System.ComponentModel.DataAnnotations;

namespace LinkWin.Dtos.Docs.OcrAi;

public sealed class ProfileDto
{
    public int Id { get; set; }
    public int NameLtId { get; set; }
    [Required, RegularExpression("^[A-Za-z][A-Za-z0-9_]{0,63}$")] public string OcrAction { get; set; } = "";
    [Required, RegularExpression("^[A-Za-z][A-Za-z0-9_]{0,63}$")] public string ProfileCode { get; set; } = "";
    [MaxLength(64)] public string? ActionCode { get; set; }
    [Required, MaxLength(64)] public string ModelCode { get; set; } = "";
    [Required, MaxLength(8000)] public string OcrPrompt { get; set; } = "";
    [Required, MaxLength(4000)] public string OcrCheckRule { get; set; } = "{}";
    [Required, MaxLength(4000)] public string MatchRule { get; set; } = "{}";
    public int Priority { get; set; }
    public bool IsDefault { get; set; }
    public bool IsActive { get; set; }
    public bool PendingReview { get; set; }
    public int Version { get; set; }
    [Required, MaxLength(100)] public string Zh { get; set; } = "";
    [MaxLength(100)] public string? En { get; set; }
    [MaxLength(100)] public string? Ar { get; set; }
    [MaxLength(500)] public string? Remark { get; set; }
    public byte[]? RowVer { get; set; }
}

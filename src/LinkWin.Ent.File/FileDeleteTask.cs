using FreeSql.DataAnnotations;

namespace LinkWin.Ent.File;

[Table(Name = "tb_File_DeleteTask")]
public sealed class FileDeleteTask
{
    [Column(IsPrimary = true)]
    public long FileId { get; set; }
    [Column(StringLength = 100)]
    public string BucketName { get; set; } = "";
    [Column(StringLength = 500)]
    public string ObjectKey { get; set; } = "";
    [Column(StringLength = 64)]
    public string RouteHash { get; set; } = "";
    public DateTime CreateTime { get; set; }
    public DateTime NextAttemptUtc { get; set; }
    public int Attempts { get; set; }
    [Column(StringLength = 200)]
    public string? LastError { get; set; }
}

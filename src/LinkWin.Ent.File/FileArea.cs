using FreeSql.DataAnnotations;

namespace LinkWin.Ent.File;

[Table(Name = "tb_File_FileArea")]
public class FileArea
{
    [Column(IsPrimary = true, IsIdentity = true)]
    public int Id { get; set; }

    public int? BucketId { get; set; }

    [Column(StringLength = 50)]
    public string? AppName { get; set; }

    [Column(StringLength = 50)]
    public string? AreaName { get; set; }

    [Column(StringLength = 100)]
    public string? OwnerKey { get; set; }

    public int? SortIndex { get; set; }

    [Column(StringLength = 255)]
    public string? Remark { get; set; }

    public bool? IsDeleted { get; set; }

    public long? CreatorId { get; set; }

    [Column(StringLength = 50)]
    public string? CreatorNic { get; set; }

    public DateTime? CreateTime { get; set; }

    public long? UpdaterId { get; set; }

    [Column(StringLength = 50)]
    public string? UpdaterNic { get; set; }

    public DateTime? UpdateTime { get; set; }

    public long? DeleterId { get; set; }

    [Column(StringLength = 50)]
    public string? DeleterNic { get; set; }

    public DateTime? DeleteTime { get; set; }
}

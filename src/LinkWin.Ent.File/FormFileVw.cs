using FreeSql.DataAnnotations;

namespace LinkWin.Ent.File;

/// <summary>文件列表视图 vw_File_FormFile。</summary>
[Table(Name = "vw_File_FormFile", DisableSyncStructure = true)]
public class FormFileVw
{
    [Column(IsPrimary = true)]
    public long Id { get; set; }

    public int? FileAreaId { get; set; }

    public long? OwnerId { get; set; }

    [Column(StringLength = 100)]
    public string? FileNameO { get; set; }

    [Column(StringLength = 100)]
    public string? FileNameN { get; set; }

    [Column(StringLength = 200)]
    public string? FileType { get; set; }

    public long? FileSize { get; set; }

    public bool? IsDeleted { get; set; }

    public DateTime? CreateTime { get; set; }

    public long? DeleterId { get; set; }

    [Column(StringLength = 100)]
    public string? DeleterNic { get; set; }

    public DateTime? DeleteTime { get; set; }

    public int? BucketId { get; set; }

    [Column(StringLength = 50)]
    public string? BucketKind { get; set; }

    [Column(StringLength = 50)]
    public string? BucketName { get; set; }

    [Column(StringLength = 50)]
    public string? AppName { get; set; }

    [Column(StringLength = 50)]
    public string? AreaName { get; set; }

    [Column(StringLength = 100)]
    public string? OwnerKey { get; set; }
}

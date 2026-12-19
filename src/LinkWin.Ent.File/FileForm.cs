using LinkWin.Entity;
using FreeSql.DataAnnotations;

namespace LinkWin.Ent.File;

[Table(Name = "tb_File_FormFile")]
public class FileForm : EntityBase<long>
{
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

    public int? DeleterId { get; set; }

    [Column(StringLength = 100)]
    public string? DeleterNic { get; set; }

    public DateTime? DeleteTime { get; set; }
}

using LinkWin.Entity;
using FreeSql.DataAnnotations;

namespace LinkWin.Ent.File;

[Table(Name = "tb_File_Bucket")]
public class Bucket : EntityBase<int>
{
    /// <summary>存储类型：Local、Aliyun、Tencent。</summary>
    [Column(StringLength = 50)]
    public string? BucketKind { get; set; }

    [Column(StringLength = 50)]
    public string? BucketName { get; set; }

    [Column(StringLength = 100)]
    public string? BindDomain { get; set; }

    public int? SortIndex { get; set; }

    [Column(StringLength = 250)]
    public string? Remark { get; set; }

    public bool? IsActived { get; set; }

    public bool? IsDeleted { get; set; }

    public int? CreatorId { get; set; }

    [Column(StringLength = 64)]
    public string? CreatorNic { get; set; }

    public DateTime? CreateTime { get; set; }

    public int? UpdaterId { get; set; }

    [Column(StringLength = 64)]
    public string? UpdaterNic { get; set; }

    public DateTime? UpdateTime { get; set; }

    public int? DeleterId { get; set; }

    [Column(StringLength = 64)]
    public string? DeleterNic { get; set; }

    public DateTime? DeleteTime { get; set; }
}

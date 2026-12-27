namespace LinkWin.Dtos.File;

public class BucketDto
{
    public int Id { get; set; }
    public string? BucketKind { get; set; }
    public string? BucketName { get; set; }
    public string? BindDomain { get; set; }
    public int? SortIndex { get; set; }
    public string? Remark { get; set; }
    public bool? IsActived { get; set; }
    public bool? IsDeleted { get; set; }
    public int? CreatorId { get; set; }
    public string? CreatorNic { get; set; }
    public DateTime? CreateTime { get; set; }
    public int? UpdaterId { get; set; }
    public string? UpdaterNic { get; set; }
    public DateTime? UpdateTime { get; set; }
    public int? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
}

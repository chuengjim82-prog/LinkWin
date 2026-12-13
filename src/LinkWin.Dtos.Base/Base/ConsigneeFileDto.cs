namespace LinkWin.Dtos.Base.Base;

public class ConsigneeFileDto
{
    public long Id { get; set; }
    public long? ConsigneeId { get; set; }
    public string? AttnType { get; set; }
    public long? FormFileId { get; set; }
    public string? FileNameO { get; set; }
    public string? FileNameN { get; set; }
}

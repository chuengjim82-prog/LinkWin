namespace LinkWin.Dtos.Bzss.Base;

public class ConsigneeFileDto
{
    public int Id { get; set; }
    public int? ConsigneeId { get; set; }
    public string? AttnType { get; set; }
    public long? FormFileId { get; set; }
    public string? FileNameO { get; set; }
    public string? FileNameN { get; set; }
}

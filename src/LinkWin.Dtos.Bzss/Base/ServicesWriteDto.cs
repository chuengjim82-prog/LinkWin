using System.ComponentModel.DataAnnotations;

namespace LinkWin.Dtos.Bzss.Base;

public class ServicesWriteDto
{
    public long ServNameId { get; set; }
    public long ServItemId { get; set; }
    public int? SortIndex { get; set; }
    [MaxLength(255)]
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
}

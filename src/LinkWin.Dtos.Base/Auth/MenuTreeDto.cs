namespace LinkWin.Dtos.Base.Auth;

public class MenuTreeDto
{
    public int Id { get; set; }
    public int ParentId { get; set; }
    public string MenuCode { get; set; } = "";
    public string MenuName { get; set; } = "";
    public string MenuUrl { get; set; } = "";
    public string MenuIcon { get; set; } = "";
    public List<MenuTreeDto> Children { get; set; } = new();
}

namespace LinkWin.Repo.Bzss.Order;

public sealed class Row : Dictionary<string, object?>
{
    public int Number(string key) => Convert.ToInt32(this.GetValueOrDefault(key));
    public string Text(string key) => this.GetValueOrDefault(key)?.ToString() ?? "";
}

namespace LinkWin.Repo.Bzss.Order;

public sealed class Row : Dictionary<string, object?>
{
    public long Number(string key) => Convert.ToInt64(this.GetValueOrDefault(key));
    public string Text(string key) => this.GetValueOrDefault(key)?.ToString() ?? "";
}

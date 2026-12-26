namespace LinkWin.CodeGen;

/// <summary>先在内存中收集同一张表的所有输出。已有任一目标时整组跳过。</summary>
public sealed class ScaffoldPlan
{
    private readonly Dictionary<string, string> files = new(StringComparer.OrdinalIgnoreCase);

    public void Add(string path, string source) => files.Add(Path.GetFullPath(path), source);

    public bool Apply(string tableName, bool preview)
    {
        var existing = files.Keys.FirstOrDefault(File.Exists);
        if (existing != null)
        {
            Console.WriteLine($"跳过 {tableName}，已有文件 {existing}");
            return false;
        }

        foreach (var path in files.Keys) Console.WriteLine($"新增 {path}");
        if (preview) return false;
        foreach (var (path, source) in files)
        {
            Directory.CreateDirectory(Path.GetDirectoryName(path)!);
            using var stream = new FileStream(path, FileMode.CreateNew, FileAccess.Write);
            using var writer = new StreamWriter(stream);
            writer.Write(source.ReplaceLineEndings("\n"));
        }
        return true;
    }
}

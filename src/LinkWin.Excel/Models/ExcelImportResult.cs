namespace LinkWin.Excel;

/// <summary>Excel 导入结果</summary>
public class ExcelImportResult
{
    public int SuccessCount { get; set; }
    public int FailCount { get; set; }
    public List<string> Errors { get; set; } = new();
}

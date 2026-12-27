namespace LinkWin.Excel;

/// <summary>Excel 列定义</summary>
public class ExcelColumn<T>
{
    /// <summary>列头文字</summary>
    public string Header { get; set; } = "";

    /// <summary>从数据行获取单元格值</summary>
    public Func<T, object?> ValueGetter { get; set; } = _ => null;

    /// <summary>显式标记数据库返回的无 Kind 的 UTC 时间点，业务日期保持 false。</summary>
    public bool IsUtcInstant { get; set; }

    /// <summary>可选列宽（字符数），不设置则自动适应</summary>
    public double? Width { get; set; }
}

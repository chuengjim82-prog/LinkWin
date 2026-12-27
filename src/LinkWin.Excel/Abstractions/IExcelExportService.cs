namespace LinkWin.Excel;

/// <summary>通用 Excel 导出服务</summary>
public interface IExcelExportService
{
    /// <summary>生成 .xlsx 文件的字节数组</summary>
    byte[] GenerateXlsx<T>(string sheetName, IList<ExcelColumn<T>> columns, IList<T> data, TimeZoneInfo? timeZone = null);
}

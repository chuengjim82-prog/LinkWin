using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace LinkWin.Excel;

public static class ExcelServiceCollectionExtensions
{
    public static IServiceCollection AddLinkWinExcel(this IServiceCollection services)
    {
        services.TryAddScoped<IExcelImportService, ExcelImportService>();
        services.TryAddScoped<IExcelExportService, ExcelExportService>();
        return services;
    }
}

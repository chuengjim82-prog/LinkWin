using LinkWin.Api.Docs.Ai;
using LinkWin.Repo.Docs.OcrAi;
using LinkWin.Dtos.Docs.OcrAi;
using Microsoft.Data.SqlClient;
using System.Data;

namespace LinkWin.Api.Docs.Infrastructure;

internal static class ProviderMigration
{
    public static async Task RunAsync(IServiceProvider services, IConfiguration config, bool migrate)
    {
        var access = services.GetRequiredService<ProviderAccess>();
        if (migrate)
        {
            var url = config["Ai:Providers:Bailian:BaseUrl"] ?? throw new InvalidOperationException("Missing migration URL");
            var key = config["Ai:Providers:Bailian:ApiKey"];
            if (string.IsNullOrWhiteSpace(key) || !url.StartsWith("https://") || !url.EndsWith('/'))
                throw new InvalidOperationException("Check migration settings");
            await using var db = new SqlConnection(config["Db:Docs"]);
            await db.OpenAsync();
            await using var cmd = db.CreateCommand();
            cmd.CommandText = await File.ReadAllTextAsync("../../doc/sql/OcrAiProvider.sql");
            cmd.Parameters.Add("@url",SqlDbType.VarChar,500).Value = url;
            cmd.Parameters.Add("@cipher",SqlDbType.VarBinary,-1).Value = access.Protect("Bailian",url,key);
            await cmd.ExecuteNonQueryAsync();
        }
        var repo = services.GetRequiredService<IOcrAiAdminRepository>();
        var usage = services.GetRequiredService<IAiUsageRepository>();
        var model = await usage.ResolveAsync("BillVision",default) ?? throw new InvalidOperationException("Missing model");
        var provider = await repo.Provider(model.ProviderId,default) ?? throw new InvalidOperationException("Missing provider");
        using var client = access.Client(provider);
        if (migrate && client.DefaultRequestHeaders.Authorization?.Parameter != config["Ai:Providers:Bailian:ApiKey"])
            throw new InvalidOperationException("Key mismatch");
        var rows = await repo.Providers(new AdminQuery(),default);
        var models = await repo.Models(new AdminQuery(),default);
        var prices = await repo.Prices(new AdminQuery(),default);
        var options = await repo.ProviderOptions(default);
        if (await usage.FindAsync(provider.Code,model.ModelName,default) == null) throw new InvalidOperationException("Routing failed");
        Console.WriteLine($"Verified providers={rows.Total} options={options.Count} models={models.Total} prices={prices.Total} credentials=readable");
    }
}

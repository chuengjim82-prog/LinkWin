using LinkWin.Api.Jobs;
using LinkWin.Repo.Base.Basc;
using LinkWin.Repo.Base.Jobs;
using LinkWin.Repo.Bzss.Order;
using LinkWin.Repository;
using LinkWin.Serv.Bzss.Order;

var builder = Host.CreateApplicationBuilder(args);
if (builder.Environment.IsDevelopment())
    builder.Configuration.AddJsonFile("appsettings.Development.Local.json", true).AddEnvironmentVariables().AddCommandLine(args);
if (builder.Configuration.GetValue<bool>("Jobs:Enabled"))
{
    builder.Configuration["Jobs:EnvCode"] ??= builder.Environment.EnvironmentName;
    builder.Services.AddLinkWinDatabase(builder.Configuration, DbKeys.Base);
    builder.Services.AddSingleton<JobRepository>();
    builder.Services.AddSingleton<ICurrentUser, JobUser>();
    builder.Services.AddScoped<ICodexRepository, CodexRepository>();
    builder.Services.AddScoped<ISeaRepository, SeaRepository>();
    builder.Services.AddScoped<ISeaOrderService, SeaOrderService>();
    builder.Services.AddSingleton<IJob, MasarJob>();
    builder.Services.AddHostedService<JobWorker>();
    builder.Services.AddHostedService<LogDelivery>();
}
await builder.Build().RunAsync();

sealed class JobUser : ICurrentUser
{
    public int UserId => 0;
    public string UserNic => "Jobs.Masar";
    public IReadOnlyList<string> Permissions => [];
    public bool IsAuthenticated => true;
}

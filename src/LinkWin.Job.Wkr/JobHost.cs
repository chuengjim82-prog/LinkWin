using LinkWin.Repo.Base.Basc;
using LinkWin.Repo.Base.Jobs;
using LinkWin.Repo.Bzss.Order;
using LinkWin.Repository;
using LinkWin.Serv.Bzss.Order;

namespace LinkWin.Job.Wkr;

internal static class JobHost
{
    internal static async Task RunAsync(string[] args)
    {
        var builder = Host.CreateApplicationBuilder(args);
        if (builder.Environment.IsDevelopment())
            builder.Configuration.AddJsonFile("appsettings.Development.Local.json", true)
                .AddEnvironmentVariables().AddCommandLine(args);

        var config = builder.Configuration;
        config["Jobs:EnvCode"] ??= builder.Environment.EnvironmentName;
        config["Jobs:ServiceName"] = builder.Environment.ApplicationName;
        var enabled = config.GetValue<bool>("Jobs:Enabled");
        if (enabled)
        {
            builder.Services.AddLinkWinDatabase(config, DbKeys.Base);
            builder.Services.AddSingleton<JobRepository>();
            builder.Services.AddSingleton<ICurrentUser, JobUser>();
            builder.Services.AddScoped<ICodexRepository, CodexRepository>();
            builder.Services.AddScoped<ISeaRepository, SeaRepository>();
            builder.Services.AddScoped<ISeaOrderService, SeaOrderService>();
            builder.Services.AddSingleton<IJob, MasarJob>();
            builder.Services.AddHostedService<JobWorker>();
            builder.Services.AddHostedService<LogDelivery>();
        }

        var host = builder.Build();
        host.Services.GetRequiredService<ILoggerFactory>().CreateLogger("Jobs").LogInformation(
            "{Service} | {Environment} | Jobs:Enabled={Enabled}", config["Jobs:ServiceName"], config["Jobs:EnvCode"], enabled);
        await host.RunAsync();
    }

    sealed class JobUser : ICurrentUser
    {
        public int UserId => 0;
        public string UserNic => "Jobs.Masar";
        public IReadOnlyList<string> Permissions => [];
        public bool IsAuthenticated => true;
    }
}

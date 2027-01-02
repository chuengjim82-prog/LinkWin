using LinkWin.Job.Wkr;

namespace LinkWin.Job.Con;

internal static class Program
{
    public static Task Main(string[] args) => JobHost.RunAsync(args);
}

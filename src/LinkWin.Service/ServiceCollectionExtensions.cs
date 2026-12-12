using System.Reflection;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.Service;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection AddLinkWinServices(this IServiceCollection services, Assembly assembly)
    {
        var impls = assembly.GetTypes()
            .Where(t => t.IsClass && !t.IsAbstract && typeof(IService).IsAssignableFrom(t));
        foreach (var impl in impls)
        {
            var iface = impl.GetInterfaces().FirstOrDefault(i => i.Name == "I" + impl.Name);
            if (iface != null) services.AddScoped(iface, impl);
        }
        return services;
    }
}

using System.Reflection;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Service;

namespace LinkWin.Serv.Base.Abstractions;

public static class ServiceServiceCollectionExtensions
{
    public static IServiceCollection AddLinkWinServices(this IServiceCollection services, Assembly? assembly = null)
    {
        // IService 在 LinkWin.Service。未指定程序集时仍扫描本扩展所在的服务程序集。
        var asm = assembly ?? typeof(ServiceServiceCollectionExtensions).Assembly;
        var impls = asm.GetTypes()
            .Where(t => t.IsClass && !t.IsAbstract && typeof(IService).IsAssignableFrom(t));
        foreach (var impl in impls)
        {
            var iface = impl.GetInterfaces().FirstOrDefault(i => i.Name == "I" + impl.Name);
            if (iface != null) services.AddScoped(iface, impl);
        }
        return services;
    }
}

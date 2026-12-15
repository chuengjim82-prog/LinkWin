using System.Reflection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.Repository;

public static class RepositoryServiceCollectionExtensions
{
    public static IServiceCollection AddLinkWinRepositories(this IServiceCollection services, Assembly assembly)
    {
        ArgumentNullException.ThrowIfNull(assembly);
        var impls = assembly.GetTypes()
            .Where(t => t.IsClass && !t.IsAbstract && typeof(IRepository).IsAssignableFrom(t));
        foreach (var impl in impls)
        {
            // 找名字以 I 开头、与 impl 同名的接口（IUserRepository ← UserRepository）
            var iface = impl.GetInterfaces().FirstOrDefault(i => i.Name == "I" + impl.Name);
            if (iface != null) services.TryAddScoped(iface, impl);
        }
        return services;
    }
}

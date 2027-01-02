using LinkWin.Core.Localization;

namespace LinkWin.Service.Localization;

public static class DataNames
{
    public static async Task<List<T>> ResolveAsync<T>(ILanguageResourceService texts, List<T> items,
        CancellationToken ct, Func<T, string>? fallback = null) where T : class, IDataNameDto
    {
        var names = await texts.GetListAsync(items.Select(x => x.NameLtId), ct);
        foreach (var item in items)
        {
            if (names.TryGetValue(item.NameLtId, out var name))
            {
                item.Names = name.Values;
                item.DisplayName = name.DisplayName;
            }
            else if (fallback != null) item.DisplayName = fallback(item);
        }
        return items;
    }
}

using System.Text.RegularExpressions;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Basc;
using LinkWin.Ent.Base.Basc;
using Mapster;

namespace LinkWin.Serv.Base.Basc;

public partial class LangTextService
{
    public Task<int> SaveMissingAsync(List<MissingTranslationInput> rows, CancellationToken ct)
    {
        if (rows is not { Count: > 0 and <= 50 } ||
            rows.Any(r => r == null || r.ItemId <= 0 || r.LanguageId <= 0 ||
                string.IsNullOrWhiteSpace(r.LangCode) || string.IsNullOrWhiteSpace(r.Original) ||
                string.IsNullOrWhiteSpace(r.Translation) || r.Translation.Length > 250))
            throw new BusinessException("每批请提交 1 至 50 条有效译文，每条最多 250 个字符");
        if (rows.DistinctBy(r => (r.ItemId, r.LanguageId)).Count() != rows.Count)
            throw new BusinessException("同一资源和语言不能重复提交");

        var ids = rows.Select(r => r.ItemId).Distinct().ToArray();
        return repo.WriteMissingAsync(ids, async session =>
        {
            var items = (await repo.ActiveItemsAsync(ids, session.Transaction, ct)).ToDictionary(x => x.Id);
            var languages = (await repo.ActiveLanguagesAsync(session.Transaction, ct)).ToDictionary(x => x.Id);
            var existing = session.Items.ToLookup(x => (x.LangItemId, x.LanguageId));
            foreach (var row in rows)
            {
                if (!items.TryGetValue(row.ItemId, out var item) || item.DefaultVal != row.Original ||
                    !languages.TryGetValue(row.LanguageId, out var lang) || lang.LangCode != row.LangCode ||
                    string.Equals(lang.LangCode, "zh", StringComparison.OrdinalIgnoreCase))
                    throw new BusinessException("原文或语言已变更，请重新检查");
                if (!Placeholders(item.DefaultVal).SequenceEqual(Placeholders(row.Translation)))
                    throw new BusinessException("译文占位符与原文不一致");
                var values = existing[(row.ItemId, row.LanguageId)];
                if (values.Count() > 1 || values.Any(x => !string.IsNullOrWhiteSpace(x.LangTextVal)))
                    throw new BusinessException("译文已存在，请重新检查");
                var before = values.SingleOrDefault();
                var next = before?.Adapt<LangText>() ?? new LangText { LangItemId = row.ItemId, LanguageId = row.LanguageId };
                next.LangTextVal = row.Translation.Trim();
                await session.SaveAsync(next, before);
            }
            return rows.Count;
        }, ct);
    }

    private static IEnumerable<string> Placeholders(string value) =>
        Regex.Matches(value, @"\{[a-zA-Z0-9_.-]+\}").Select(m => m.Value).Order(StringComparer.Ordinal);
}

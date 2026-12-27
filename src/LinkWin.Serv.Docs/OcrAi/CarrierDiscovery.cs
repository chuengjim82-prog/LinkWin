using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using LinkWin.Dtos.Docs.OcrAi;
using LinkWin.Repo.Docs.OcrAi;
using LinkWin.Serv.Docs.Ai;

namespace LinkWin.Serv.Docs.OcrAi;

public sealed class CarrierDiscovery(IProfileRepository repo)
{
    public async Task<int> DiscoverAsync(int recognitionId, CancellationToken ct)
    {
        var result = await repo.CompletedBill(recognitionId, ct);
        if (result == null) return 0;
        var draft = Draft(recognitionId, result, await repo.CarrierProfiles(ct));
        if (draft == null) return 0;
        ProfileRules.Validate(draft);
        // 与人工发布共用事务锁和编码唯一约束。并发发现相同船司时只有一次插入。
        return await repo.Publish(null, draft, 0, "CarrierDiscovery", ct);
    }

    private static string Words(string value) =>
        Regex.Replace(value.Normalize(NormalizationForm.FormKC).ToUpperInvariant(), @"[^\p{L}\p{N}]+", " ").Trim();

    private static string Identity(string value) =>
        Regex.Replace(Words(value), @"( (CO|LTD|LIMITED|INC|CORP|LLC|PTE|PLC|COMPANY|S A|A S|AG))+$", "");

    private static bool Known(string name, ProfileDto profile)
    {
        using var document = JsonDocument.Parse(profile.MatchRule);
        foreach (var field in new[] { "CarrierCode", "Keywords" })
        {
            if (!document.RootElement.TryGetProperty(field, out var list) || list.ValueKind != JsonValueKind.Array) continue;
            foreach (var item in list.EnumerateArray())
            {
                var alias = Identity(item.GetString() ?? "");
                if (alias.Length >= 2 && (" " + name + " ").Contains(" " + alias + " ", StringComparison.Ordinal))
                    return true;
            }
        }
        return false;
    }

    public static ProfileDto? Draft(int recognitionId, string result, IEnumerable<ProfileDto> profiles)
    {
        using var doc = JsonDocument.Parse(result);
        if (!doc.RootElement.TryGetProperty("Bill", out var bill) || bill.ValueKind != JsonValueKind.Object ||
            !bill.TryGetProperty("WaybillNo", out var number) || number.ValueKind != JsonValueKind.String ||
            string.IsNullOrWhiteSpace(number.GetString()) ||
            !bill.TryGetProperty("CarrierName", out var value) || value.ValueKind != JsonValueKind.String) return null;
        var raw = value.GetString()!.Trim();
        if (raw.Length is < 2 or > 80 || raw.Any(char.IsControl) ||
            !Regex.IsMatch(raw, @"^[\p{L}\p{M}\p{N} .,'’&()（）/，、\-]+$") ||
            raw.Count(char.IsLetter) < 2) return null;
        var name = Regex.Replace(raw, @"\s+", " ");
        var key = Identity(name);
        if (key.Length < 2 || key is "N A" or "NA" or "NONE" or "UNKNOWN" or "NOT AVAILABLE" or "NOT SPECIFIED"
            or "NULL" or "CARRIER" or "SHIPPING LINE" or "未知" or "不详" or "未识别" or "无法识别") return null;
        var list = profiles.Where(p => p.OcrAction == "BL" && p.ActionCode == "BL").ToArray();
        var template = list.SingleOrDefault(p => p.IsDefault && p.IsActive);
        if (template == null || list.Any(p => !p.IsDefault && Known(key, p))) return null;

        var slug = key.Replace(' ', '_');
        if (!Regex.IsMatch(slug, "^[A-Z0-9_]{2,61}$"))
            slug = "AUTO_" + Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(key)))[..20];
        var code = "BL_" + slug;
        if (list.Any(p => string.Equals(p.ProfileCode,code,StringComparison.OrdinalIgnoreCase))) return null;
        return new ProfileDto
        {
            ProfileCode = code, OcrAction = "BL", ActionCode = "BL",
            Zh = name + " 提单", En = name + " bill of lading", Ar = "بوليصة شحن " + name,
            ModelCode = template.ModelCode, OcrCheckRule = template.OcrCheckRule, OcrPrompt = template.OcrPrompt,
            MatchRule = JsonSerializer.Serialize(new { Keywords = new[] { name }, MatchMode = "Any" }),
            Priority = 100, IsDefault = false, IsActive = false,
            Remark = $"自动发现船司，来源识别记录 #{recognitionId}。核对名称、匹配规则和提示词后启用。"
        };
    }
}

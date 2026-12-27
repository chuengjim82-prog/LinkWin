using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Docs.OcrAi;

namespace LinkWin.Serv.Docs.Ai;

public static class ProfileRules
{
    private sealed record Match(string[]? CarrierCode, string[]? Keywords, string? MatchMode);
    private sealed record Checks(string[]? Required, Dictionary<string,int>? MaxLength, Dictionary<string,int>? DecimalPlaces);
    private static readonly JsonSerializerOptions Options = new() { UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow };
    private static T Parse<T>(string value) where T:class
    {
        try { return JsonSerializer.Deserialize<T>(value, Options) ?? throw new JsonException(); }
        catch (JsonException) { throw new BusinessException("方案规则 JSON 格式或字段错误"); }
    }
    private static string Clean(string value) => Regex.Replace(value.Trim(), @"\s+", " ").ToUpperInvariant();
    public static void Validate(ProfileDto p)
    {
        if (p.ActionCode is not (null or "BL" or "Invoice") ||
            (p.OcrAction is "BL" or "Invoice" && p.ActionCode != p.OcrAction))
            throw new BusinessException("处理程序与单据不匹配");
        var m = Parse<Match>(p.MatchRule);
        var values = (m.CarrierCode ?? []).Concat(m.Keywords ?? []).ToArray();
        if (m.MatchMode is not (null or "Any" or "All") || values.Any(v=>string.IsNullOrWhiteSpace(v) || v.Length>120)
            || p.IsDefault != (values.Length==0) || p.IsDefault && !p.IsActive)
            throw new BusinessException("默认方案需启用且无匹配条件，专项方案需配置船公司编码或关键词");
        var c = Parse<Checks>(p.OcrCheckRule);
        if ((c.Required??[]).Any(string.IsNullOrWhiteSpace) || c.MaxLength?.Values.Any(n=>n<1)==true ||
            c.DecimalPlaces?.Values.Any(n=>n is <0 or >8)==true)
            throw new BusinessException("校验规则参数无效");
    }

    public static (ProfileDto Profile,string Mode,string Reason) Choose(IEnumerable<ProfileDto> profiles,
        string action,string? manual,string? carrier,string text)
    {
        var list = profiles.Where(p=>p.IsActive && p.OcrAction==action).ToList();
        if (!string.IsNullOrEmpty(manual))
        {
            var selected = list.SingleOrDefault(p=>p.ProfileCode==manual) ?? throw new BusinessException("所选方案已停用或分类不符");
            return (selected,"Manual",manual);
        }
        var fallback = list.SingleOrDefault(p=>p.IsDefault) ?? throw new BusinessException("未配置默认识别方案");
        var rules = list.Where(p=>!p.IsDefault).Select(p=>(p,m:Parse<Match>(p.MatchRule))).ToList();
        var code = Clean(carrier??"");
        var hits = rules.Where(x=>x.m.CarrierCode?.Any(c=>Clean(c)==code)==true).ToList();
        var mode="Carrier";
        if (hits.Count==0)
        {
            mode="Keyword";
            var content=Clean(text);
            hits=rules.Where(x=>x.m.Keywords is {Length:>0} words &&
                (x.m.MatchMode=="All" ? words.All(w=>content.Contains(Clean(w))) : words.Any(w=>content.Contains(Clean(w))))).ToList();
            if(hits.Count==0) return (fallback,"Default","NoMatch");
        }
        var best=hits.Where(x=>x.p.Priority==hits.Max(h=>h.p.Priority)).ToList();
        if(best.Count!=1) return (fallback,"Default","Conflict:"+mode);
        return (best[0].p,mode,mode=="Carrier"?code:best[0].m.Keywords!.First(w=>Clean(text).Contains(Clean(w))));
    }

    public static string Check(ProfileDto profile,string result,string validation)
    {
        var settings=Parse<Checks>(profile.OcrCheckRule);
        var root=JsonNode.Parse(result) as JsonObject ?? throw new RecognitionException("InvalidResult");
        var row=profile.ActionCode is null ? root : root[profile.ActionCode=="BL"?"Bill":"Invoice"]!.AsObject();
        var output=JsonNode.Parse(validation)!.AsObject();
        var warnings=output["Warnings"]?.AsArray() ?? new JsonArray();
        if(output["Warnings"]==null) output["Warnings"]=warnings;
        void Warn(string key)
        {
            var warning=profile.ActionCode=="BL"?"Unverified."+key:key;
            if(!warnings.Any(w=>w?.ToString()==warning)) warnings.Add(warning);
        }
        foreach(var k in settings.Required??[]) if(string.IsNullOrWhiteSpace(row[k]?.ToString())) Warn(k);
        foreach(var (k,n) in settings.MaxLength??[]) if(row[k]?.ToString().Length>n) Warn(k);
        foreach(var (k,n) in settings.DecimalPlaces??[]) if(row[k] is { } value &&
            !Regex.IsMatch(value.ToString(),n==0?@"^-?\d+$":@"^-?\d+(\.\d{1,"+n+"})?$")) Warn(k);
        return output.ToJsonString();
    }
}

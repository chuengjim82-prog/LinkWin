using LinkWin.Core.Dtos;
using LinkWin.Dtos.Docs.OcrAi;
using LinkWin.Repo.Docs.OcrAi;
using LinkWin.Serv.Docs.Ai;
using LinkWin.Serv.Docs.Doc;

namespace LinkWin.Serv.Docs.OcrAi;

public sealed class ProfileService(IProfileRepository repo, IRecognitionSource source)
{
    public Task<AdminPage<ProfileDto>> List(AdminQuery query,CancellationToken ct) => repo.List(query,ct);
    public async Task<int> Publish(int? id, ProfileDto input,CancellationToken ct)
    {
        if(string.IsNullOrWhiteSpace(input.ActionCode)) input.ActionCode=null;
        ProfileRules.Validate(input);
        var result=await repo.Publish(id,input,source.UserId,source.NickName,ct);
        if(result==0) throw new BusinessException("请检查模型、默认方案或刷新后编辑最新版本",ApiCodes.Conflict);
        return result;
    }
    public async Task<object> Options(int businessId,int attachmentId,int formFileId,CancellationToken ct)
    {
        var order=await source.OrderAsync("Order",businessId,attachmentId,formFileId,ct);
        if (string.IsNullOrWhiteSpace(order.Action)) return Array.Empty<object>();
        var profiles=await repo.Available(order.Action,ct);
        return profiles.Where(p=>p.ActionCode==order.Type).Select(p=>new {p.ProfileCode,p.Zh,p.En,p.Ar,p.Version}).ToArray();
    }
}

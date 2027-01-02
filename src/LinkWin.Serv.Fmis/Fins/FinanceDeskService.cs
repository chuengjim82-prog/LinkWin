using LinkWin.Core.Dtos;
using LinkWin.Dtos.Fmis.Common;
using LinkWin.Repo.Fmis.Fins;

namespace LinkWin.Serv.Fmis.Fins;

public sealed class FinanceDeskService(IFinanceDeskRepository repo) : IFinanceDeskService
{
    public async Task<int> FollowUpAsync(FollowUpCommand command)
    {
        command.Note = command.Note.Trim();
        if (command.RequestId == Guid.Empty || command.Note.Length == 0)
            throw new BusinessException(new BackendMessage("Base.FinanceData", "Invalid", "请核对填写内容"));
        var id = await repo.FollowUpAsync(command);
        if (id <= 0)
            throw new BusinessException(new BackendMessage("Base.FinanceData", "IssueChanged", "异常状态或权限已变化，请刷新列表"), ApiCodes.Conflict);
        return id;
    }

    public Task<object> PageAsync(string page, DeskQuery query, CancellationToken ct) =>
        repo.PageAsync(page,query,ct);

    public Task<object> ChoicesAsync(string page, CancellationToken ct) => repo.ChoicesAsync(page,ct);

    public Task<int> ExecuteAsync(string action, DeskCommand command)
    {
        static bool Invalid(decimal? money) => money is decimal x &&
            (x is <= -1000000000000000000m or >= 1000000000000000000m || decimal.Round(x,2)!=x);
        if (command.RequestId==Guid.Empty || command.BusinessDate==default || Invalid(command.Amount) || Invalid(command.Received)
            || command.Lines?.Any(x=>x==null || x.Id<=0 || Invalid(x.Amount))==true
            || command.BankRows?.Any(x=>x==null || x.BusinessDate==default || x.PostingDate==default ||
                Invalid(x.Amount) || Invalid(x.Balance) || x.Amount==0)==true)
            throw new BusinessException(new BackendMessage("Base.FinanceData","Invalid","请核对财务资料必填项、日期及金额"));
        return repo.ExecuteAsync(action,command);
    }
}

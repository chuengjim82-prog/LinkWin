using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Fmis.Bzss;

public class AccountFundQueryDto : PagedQuery
{
    public byte? AccountType { get; set; }
}

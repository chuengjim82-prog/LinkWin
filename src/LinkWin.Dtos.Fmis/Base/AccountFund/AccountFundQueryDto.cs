using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Fmis.Base;

public class AccountFundQueryDto : PagedQuery
{
    public byte? AccountType { get; set; }
}

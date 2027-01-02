namespace LinkWin.Dtos.Fmis.Base;

public class AccountFundUpdateDto : AccountFundFieldsDto
{
    public byte[] RowVer { get; set; } = [];
}

using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Auth;

[Table(Name = "tb_Auth_DataRoleUser")]
public class DataRoleUser : CreateDeleteEntity<int>
{
    public int DataRoleId { get; set; }

    public int AuthUserId { get; set; }
    public DateTime? BegDate { get; set; }
    public DateTime? EndDate { get; set; }
}

using System.Data.Common;
using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Repository.Localization;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class CustPortRepository : DataNameRepository<CustPort>, ICustPortRepository
{
    public CustPortRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser, DataNameStore.Bzss, "Base.CustPort", "清关口岸") { }

    public Task<CustPort?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);

    protected override async Task ValidateDeleteAsync(CustPort row, DbTransaction tx)
    {
        using var cmd = tx.Connection!.CreateCommand();
        cmd.Transaction = tx;
        cmd.CommandText = """
            SELECT 1 WHERE EXISTS (
                SELECT 1 FROM dbo.tb_Base_ConsigneeNo WHERE CustPortId=@id AND IsDeleted=0
            ) OR EXISTS (
                SELECT 1 FROM dbo.tb_Order_Waybill WHERE CustomsPortId=@id AND IsDeleted=0
            )
            """;
        var id = cmd.CreateParameter();
        id.ParameterName = "@id";
        id.Value = row.Id;
        cmd.Parameters.Add(id);
        if (await cmd.ExecuteScalarAsync() != null)
            throw new BusinessException("该清关口岸已被授权码或提单引用，无法删除");
    }

    public Task<List<int>> FindByNameAsync(string keyword, CancellationToken ct) =>
        Repo.Select.Where(x => !x.IsDeleted)
            .Where(DataNameStore.Bzss.Matches(), new { kw = keyword })
            .ToListAsync(x => x.Id, ct);

    public async Task ValidateReferencesAsync(CustPort row, DbTransaction tx)
    {
        // 与选项查询一致，优先取业务系统的类别，不存在时回退到公共类别。
        using var cmd = tx.Connection!.CreateCommand();
        cmd.Transaction = tx;
        cmd.CommandText = """
            SELECT CASE WHEN EXISTS (
                SELECT 1 FROM dbo.tb_Base_CustPort WITH(UPDLOCK,HOLDLOCK)
                WHERE IsDeleted=0 AND Id<>@id AND UPPER(LTRIM(RTRIM(Code)))=UPPER(@code)
            ) THEN 3 WHEN NOT EXISTS (
                SELECT 1 FROM LinkWinBase.dbo.tb_Basc_Country WHERE Id=@country AND IsDeleted=0
            ) THEN 1 WHEN NOT EXISTS (
                SELECT 1 FROM LinkWinBase.dbo.tb_Basc_OptionItem i
                WHERE i.IsDeleted=0 AND i.ItemCode COLLATE Latin1_General_100_BIN2=@type
                  AND i.KindId=(
                    SELECT TOP (1) k.Id FROM LinkWinBase.dbo.tb_Basc_OptionKind k
                    JOIN LinkWinBase.dbo.tb_Auth_AppsInfo a ON a.AppsCode='BZSS' AND a.IsDeleted=0
                    WHERE k.IsDeleted=0 AND k.KindCode='PortType' AND k.AppsId IN (0,a.Id)
                    ORDER BY k.AppsId DESC
                  )
            ) THEN 2 ELSE 0 END
            """;
        var code = cmd.CreateParameter();
        code.ParameterName = "@code";
        code.Value = row.Code;
        cmd.Parameters.Add(code);
        var id = cmd.CreateParameter();
        id.ParameterName = "@id";
        id.Value = row.Id;
        cmd.Parameters.Add(id);
        var country = cmd.CreateParameter();
        country.ParameterName = "@country";
        country.Value = row.CountryId;
        cmd.Parameters.Add(country);
        var type = cmd.CreateParameter();
        type.ParameterName = "@type";
        type.Value = row.PortType;
        cmd.Parameters.Add(type);
        switch (await cmd.ExecuteScalarAsync())
        {
            case 3: throw new BusinessException("口岸编码已存在，请刷新后选择已有口岸");
            case 1: throw new BusinessException("请选择有效的国家");
            case 2: throw new BusinessException("请选择有效的口岸类型");
        }
    }

    public async Task<(long total, List<CustPort> items)> PageAsync(int page, int size, string? keyword,
        string? portType, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (!string.IsNullOrWhiteSpace(portType))
            select = select.Where(x => x.PortType == portType);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where("(CHARINDEX(@kw,Code)>0 OR CHARINDEX(@kw,CONVERT(varchar(12),Num))>0 OR "
                + "CHARINDEX(@kw,PortType)>0 OR CHARINDEX(@kw,Contact)>0 OR CHARINDEX(@kw,Phone)>0 OR "
                + "CHARINDEX(@kw,Address)>0 OR CHARINDEX(@kw,Remark)>0 OR "
                + DataNameStore.Bzss.Matches() + ")", new { kw });
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}

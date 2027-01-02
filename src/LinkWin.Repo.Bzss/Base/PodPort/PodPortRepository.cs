using System.Data.Common;
using System.Text.Json;
using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Repository.Localization;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class PodPortRepository : DataNameRepository<PodPort>, IPodPortRepository
{
    public PodPortRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser, DataNameStore.Bzss, "Base.PodPort", "卸货港口") { }

    public Task<PodPort?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);

    protected override Task ValidateDeleteAsync(PodPort row, DbTransaction tx) =>
        CheckRoutesAsync(row.Id, null, tx);

    private async Task CheckRoutesAsync(int id, int? countryId, DbTransaction tx)
    {
        var used = await Fsql.Ado.ExecuteScalarAsync(tx, """
            IF OBJECT_ID(N'dbo.tb_Base_DlvRoute', N'U') IS NOT NULL
                SELECT TOP (1) 1 FROM dbo.tb_Base_DlvRoute WITH (HOLDLOCK)
                WHERE PodPortId=@id AND IsDeleted=0 AND (@blockAll=1 OR CountryId<>@country)
            """, new { id, blockAll = !countryId.HasValue, country = countryId.GetValueOrDefault() });
        if (used is 1) throw new BusinessException("该卸货港口已被派送路线引用，不能删除、停用或更换国家");
    }

    private sealed class CityName
    {
        public int Id { get; set; }
        public int NameLtId { get; set; }
    }

    public async Task<Dictionary<int, int>> CityNameIdsAsync(int[] cityIds, CancellationToken ct)
    {
        var cities = await Fsql.Ado.QueryAsync<CityName>("""
            SELECT Id,NameLtId FROM LinkWinBase.dbo.tb_Basc_City
            WHERE IsDeleted=0 AND Id IN (SELECT Id FROM OPENJSON(@ids) WITH (Id int '$'))
            """, new { ids = JsonSerializer.Serialize(cityIds) }, ct);
        return cities.ToDictionary(x => x.Id, x => x.NameLtId);
    }

    public async Task ValidateReferencesAsync(PodPort row, DbTransaction tx)
    {
        if (row.Id > 0) await CheckRoutesAsync(row.Id, row.IsActived ? row.CountryId : null, tx);
        var result = await Fsql.Ado.ExecuteScalarAsync(tx, """
            SELECT CASE WHEN EXISTS (
                SELECT 1 FROM dbo.tb_Base_PodPort WITH(UPDLOCK,HOLDLOCK)
                WHERE IsDeleted=0 AND Id<>@Id AND UPPER(LTRIM(RTRIM(Code)))=UPPER(@Code)
            ) THEN 3 WHEN NOT EXISTS (
                SELECT 1 FROM LinkWinBase.dbo.tb_Basc_Country WITH(HOLDLOCK) WHERE Id=@CountryId AND IsDeleted=0
            ) THEN 1 WHEN NOT EXISTS (
                SELECT 1 FROM LinkWinBase.dbo.tb_Basc_City WITH(HOLDLOCK)
                WHERE Id=@CityId AND CountryId=@CountryId AND IsDeleted=0
            ) THEN 2 ELSE 0 END
            """, new { row.Id, row.Code, row.CountryId, row.CityId });
        switch (result)
        {
            case 3: throw new BusinessException("港口编码已存在，请刷新后选择已有港口");
            case 1: throw new BusinessException("请选择有效的国家");
            case 2: throw new BusinessException("请选择该国家下的有效城市");
        }
    }

    public async Task<(long total, List<PodPort> items)> PageAsync(int page, int size, string? keyword,
        int? countryId, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (countryId is int id)
            select = select.Where(x => x.CountryId == id);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where("(CHARINDEX(@kw,Code)>0 OR "
                + "CHARINDEX(@kw,Contact)>0 OR CHARINDEX(@kw,Phone)>0 OR "
                + "CHARINDEX(@kw,Address)>0 OR CHARINDEX(@kw,Remark)>0 OR "
                + DataNameStore.Bzss.Matches() + ")", new { kw });
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}

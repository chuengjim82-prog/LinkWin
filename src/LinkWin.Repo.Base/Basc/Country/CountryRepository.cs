using LinkWin.Repository.Localization;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Basc;

public partial class CountryRepository : DataNameRepository<Country>, ICountryRepository
{
    public CountryRepository(
        [FromKeyedServices(DbKeys.Base)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser, DataNameStore.Public, "Basc.Country", "国家") { }

    public Task<Country?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);

    protected override async Task ValidateDeleteAsync(Country row, System.Data.Common.DbTransaction tx)
    {
        var used = await Fsql.Ado.ExecuteScalarAsync(tx, """
            IF OBJECT_ID(N'LinkWinBzss.dbo.tb_Base_DlvRoute', N'U') IS NOT NULL
                SELECT TOP (1) 1 FROM LinkWinBzss.dbo.tb_Base_DlvRoute WITH (HOLDLOCK)
                WHERE CountryId=@id AND IsDeleted=0
            """, new { id = row.Id });
        if (used is 1) throw new LinkWin.Core.Dtos.BusinessException("该国家已被派送路线引用，不能删除");
    }

    public async Task<(long total, List<Country> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where($"""
                ({DataNameStore.Public.Matches()} OR CHARINDEX(@kw,Code2)=1 OR CHARINDEX(@kw,Code3)=1 OR CHARINDEX(@kw,Remark)>0)
                """, new { kw });
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}

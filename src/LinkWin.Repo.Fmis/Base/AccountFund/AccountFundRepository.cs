using System.Data.Common;
using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Fmis.Base;
using LinkWin.Ent.Fmis.Base;
using LinkWin.Repository;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.Repo.Fmis.Base;

public class AccountFundRepository([FromKeyedServices(DbKeys.Fmis)] IFreeSql db, ICurrentUser user)
    : RepositoryBase<AccountFund, int>(db, user), IAccountFundRepository
{
    public Task<AccountFund?> GetAsync(int id, CancellationToken ct) => GetByIdAsync(id, ct);
    private static BusinessException Stale() => new(new BackendMessage(
        "Base.AccountFund", "VersionConflict", "资金账户已变更，请刷新后重试"), ApiCodes.Conflict);

    public async Task<int> DeleteAsync(int id, string rowVer)
    {
        using var unit = Fsql.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        var row = await Fsql.Select<AccountFund>().WithTransaction(tx)
            .Where(x => x.Id == id && !x.IsDeleted).ForUpdate().FirstAsync();
        if (row == null) return 0;
        if (Convert.ToBase64String(row.RowVer) != rowVer) throw Stale();
        if (await IsUsedAsync(row, tx)) throw Used();
        var before = AuditChanges.CaptureBefore(row);
        row.IsDeleted = true;
        row.DeleterId = Current.UserId;
        row.DeleterNic = Current.UserNic;
        row.DeleteTime = DateTime.UtcNow;
        var count = await Fsql.Update<AccountFund>().WithTransaction(tx)
            .SetSource(row).UpdateColumns(x => new { x.IsDeleted, x.DeleterId, x.DeleterNic, x.DeleteTime })
            .Where(x => !x.IsDeleted).ExecuteAffrowsAsync();
        unit.Commit();
        if (count > 0) AuditChanges.Record(before, row);
        return count;
    }

    public async Task<(long Total, List<AccountFund> Items)> PageAsync(AccountFundQueryDto query, CancellationToken ct)
    {
        var rows = Repo.Select.Where(x => !x.IsDeleted);
        if (query.AccountType is byte type) rows = rows.Where(x => x.AccountType == type);
        if (KeywordQueryExtensions.Normalize(query.Keyword) is string kw)
            rows = rows.Where("(CHARINDEX(@kw,ShortName)>0 OR CHARINDEX(@kw,AccountName)>0 OR CHARINDEX(@kw,AccountNum)>0 OR CHARINDEX(@kw,AccountBank)>0)", new { kw });
        var total = await rows.CountAsync(ct);
        return (total, await rows.OrderByDescending(x => x.Id).Page(query.Page, query.Size).ToListAsync(ct));
    }

    private const string Options = """
        SELECT k.KindCode Kind, i.ItemCode Code, i.NameLtId, i.NameLtCn Label, i.SortIndex
        FROM LinkWinBase.dbo.tb_Basc_OptionKind k
        JOIN LinkWinBase.dbo.tb_Auth_AppsInfo a ON a.Id=k.AppsId AND a.AppsCode='FMIS' AND a.IsDeleted=0
        JOIN LinkWinBase.dbo.tb_Basc_OptionItem i ON i.KindId=k.Id AND i.IsDeleted=0
        WHERE k.IsDeleted=0 AND k.KindCode IN ('FundAcctType','FundAprvType')
          AND TRY_CONVERT(tinyint,i.ItemCode) IS NOT NULL
        """;

    public Task<List<AccountFundChoiceDto>> ChoicesAsync(CancellationToken ct) =>
        Fsql.Ado.QueryAsync<AccountFundChoiceDto>($"""
            SELECT Kind,Code,NameLtId,Label FROM (
                {Options}
                UNION ALL SELECT 'company',CONVERT(varchar(12),Id),0,CONCAT(Code,N' · ',NameLc),Id
                    FROM LinkWinBase.dbo.tb_Basc_Company WHERE IsDeleted=0 AND IsActived=1
                UNION ALL SELECT 'country',CONVERT(varchar(12),Id),NameLtId,NameLtCn,SortIndex
                    FROM LinkWinBase.dbo.tb_Basc_Country WHERE IsDeleted=0
                UNION ALL SELECT 'currency',Code,NameLtId,NameLtCn,0
                    FROM LinkWinBase.dbo.tb_Basc_Currency WHERE IsDeleted=0
                UNION ALL SELECT 'user',CONVERT(varchar(12),Id),0,NickName,Id
                    FROM LinkWinBase.dbo.tb_Auth_User WHERE IsDeleted=0 AND IsActived=1
            ) choices ORDER BY Kind,SortIndex,Code
            """, null, ct);

    private async Task ValidateAsync(AccountFund row, DbTransaction tx)
    {
        if (row.CompanyId is int companyId && await Fsql.Ado.ExecuteScalarAsync(tx, """
                SELECT 1 FROM LinkWinBase.dbo.tb_Basc_Company WITH(HOLDLOCK)
                WHERE Id=@companyId AND IsDeleted=0 AND IsActived=1
                """, new { companyId }) is not 1)
            throw new BusinessException(new BackendMessage(
                "Base.AccountFund", "InvalidCompany", "请选择有效的结算主体"));
        var valid = await Fsql.Ado.ExecuteScalarAsync(tx, $"""
            WITH opts AS ({Options})
            SELECT CASE WHEN
                EXISTS(SELECT 1 FROM opts WITH(HOLDLOCK) WHERE Kind='FundAcctType' AND TRY_CONVERT(tinyint,Code)=@AccountType)
                AND EXISTS(SELECT 1 FROM opts WITH(HOLDLOCK) WHERE Kind='FundAprvType' AND TRY_CONVERT(tinyint,Code)=@ApproveType)
                AND EXISTS(SELECT 1 FROM LinkWinBase.dbo.tb_Basc_Country WITH(HOLDLOCK) WHERE Id=@CountryId AND IsDeleted=0)
                AND EXISTS(SELECT 1 FROM LinkWinBase.dbo.tb_Basc_Currency WITH(HOLDLOCK) WHERE Code=@Currency AND IsDeleted=0)
                AND NOT EXISTS(SELECT 1 FROM (VALUES(@MakerId),(@ApproverId),(@ReconcilerId)) p(Id)
                    WHERE NOT EXISTS(SELECT 1 FROM LinkWinBase.dbo.tb_Auth_User u WITH(HOLDLOCK)
                        WHERE u.Id=p.Id AND u.IsDeleted=0 AND u.IsActived=1))
            THEN 1 ELSE 0 END
            """, new { row.AccountType, row.ApproveType, row.CountryId, row.Currency, row.MakerId, row.ApproverId, row.ReconcilerId });
        if (valid is not 1) throw new BusinessException(new BackendMessage(
            "Base.AccountFund", "InvalidReference", "账户类型、审核模式、国家、币种或人员无效，请重新选择"));
    }

    private static BusinessException Used() => new(new BackendMessage(
        "Base.FinanceData", "AccountUsed", "账户已有资金记录或冻结，请保留原账户资料"));

    private async Task<bool> IsUsedAsync(AccountFund row, DbTransaction tx) =>
        row.LastPostingTime != null || row.LastBankDate != null || row.FrozenAmount != 0 ||
        await Fsql.Ado.ExecuteScalarAsync(tx, """
            SELECT 1 WHERE EXISTS(SELECT 1 FROM dbo.tb_Fund_Inventory WHERE AccountFundId=@Id)
                OR EXISTS(SELECT 1 FROM dbo.tb_Fund_Freeze WHERE AccountFundId=@Id)
            """, new { row.Id }) is 1;

    public async Task<int> InsertAsync(AccountFund row)
    {
        using var unit = Fsql.CreateUnitOfWork();
        await ValidateAsync(row, unit.GetOrBeginTransaction());
        var id = await InsertEntityAsync(row, unit);
        unit.Commit();
        return id;
    }

    public async Task UpdateAsync(int id, byte[] rowVer, Action<AccountFund> apply)
    {
        using var unit = Fsql.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        var row = await Fsql.Select<AccountFund>().WithTransaction(tx)
            .Where(x => x.Id == id && !x.IsDeleted).ForUpdate().FirstAsync()
            ?? throw new BusinessException(MessageKeys.RecordDeleted, ApiCodes.NotFound);
        if (!row.RowVer.AsSpan().SequenceEqual(rowVer)) throw Stale();
        var before = AuditChanges.CaptureBefore(row);
        var identity = (row.CompanyId, row.Currency, row.AccountNum, row.AccountType, row.OpenDate);
        var status = row.Statusi;
        var used = await IsUsedAsync(row, tx);
        apply(row);
        if (used && (identity != (row.CompanyId, row.Currency, row.AccountNum, row.AccountType, row.OpenDate)
            || row.Statusi == 0 || (row.FrozenAmount > 0 && row.Statusi != status))) throw Used();
        await ValidateAsync(row, tx);
        await UpdateEntityAsync(row, before, unit);
        unit.Commit();
    }
}

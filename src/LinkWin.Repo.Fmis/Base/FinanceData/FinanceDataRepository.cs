using FreeSql;
using LinkWin.Repository.Localization;
using System.Data.Common;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Fmis.Common;
using LinkWin.Repository;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.Repo.Fmis.Base;

public sealed class FinanceDataRepository([FromKeyedServices(DbKeys.Fmis)] IFreeSql db, ICurrentUser user) : IFinanceDataRepository
{
    // 表名、列和唯一键只取自服务端枚举。
    private sealed record Spec(string Table, string Columns, string Keys);
    private static Spec Get(FinanceDataKind kind) => kind switch
    {
        FinanceDataKind.Company => new("tb_Fins_Company", "CompanyId,BaseCurrency,OpenDate,IsActived", "CompanyId"),
        FinanceDataKind.PartyInfo => new("tb_Base_PartyInfo", "PartyType,SourceId,Code,Name,IsActived", "PartyType,SourceId"),
        FinanceDataKind.PartySetting => new("tb_Base_PartySetting", "CompanyId,PartyId,Currency,Terms,CreditDays,NeedStatement,AllowPrepay,IsActived", "CompanyId,PartyId"),
        FinanceDataKind.PartyAccount => new("tb_Base_PartyAccount", "CompanyId,PartyId,Currency,Bank,AccountName,AccountNum,IsDefault,IsActived", "CompanyId,PartyId,Currency,AccountNum"),
        FinanceDataKind.PartyRelation => new("tb_Base_PartyRelation", "CompanyId,CustomerPartyId,SupplierPartyId,IsActived", "CompanyId,CustomerPartyId,SupplierPartyId"),
        FinanceDataKind.FundItem => new("tb_Base_FundItem", "Code,NameLtId,NameLtCn,Direction,IsActived", "Code"),
        FinanceDataKind.ExchangeRate => new("tb_Base_ExchangeRate", "CompanyId,Currency,TargetCurrency,RateDate,Rate,IsActived", "CompanyId,Currency,TargetCurrency,RateDate"),
        _ => throw new ArgumentOutOfRangeException(nameof(kind))
    };

    private const string Scope = """
        (EXISTS(SELECT 1 FROM LinkWinBase.dbo.tb_Auth_User WHERE Id=@uid AND IsAdmin=1 AND IsActived=1 AND IsDeleted=0)
        OR EXISTS(SELECT 1 FROM LinkWinBase.dbo.tb_Auth_Employee e WHERE e.CompanyId=c.Id
            AND e.AuthUserId=@uid AND e.EmpStatus=1 AND e.IsDeleted=0))
        """;

    public async Task<PagedResult<FinanceDataRow>> PageAsync(FinanceDataKind kind, int page, int size, string? keyword, CancellationToken ct)
    {
        var s = Get(kind);
        var scope = s.Columns.Contains("CompanyId")
            ? $"EXISTS(SELECT 1 FROM LinkWinBase.dbo.tb_Basc_Company c WHERE c.Id=r.CompanyId AND {Scope})" : "1=1";
        var search = string.Join(",", s.Columns.Split(',').Select(f => $"r.{f}"));
        if (s.Columns.Contains("CompanyId"))
            search += ",(SELECT NameLc FROM LinkWinBase.dbo.tb_Basc_Company WHERE Id=r.CompanyId)";
        foreach (var field in s.Columns.Split(',').Where(x => x.EndsWith("PartyId")))
            search += $",(SELECT CONCAT(Code,' ',Name) FROM dbo.tb_Base_PartyInfo WHERE Id=r.{field})";
        var matchName = kind == FinanceDataKind.FundItem ? " OR " + DataNameStore.Fmis.Matches() : "";
        var from = $"FROM dbo.{s.Table} r WHERE {scope} AND (@kw='' OR CHARINDEX(@kw,CONCAT_WS(' ',{search}))>0{matchName})";
        var args = new { uid = user.UserId, kw = keyword ?? "", skip = (page-1)*size, size };
        var total = Convert.ToInt64(await db.Ado.ExecuteScalarAsync("SELECT COUNT_BIG(*) " + from, args, ct));
        var items = await db.Ado.QueryAsync<FinanceDataRow>(
            $"SELECT Id,RowVer,{s.Columns} {from} ORDER BY Id DESC OFFSET @skip ROWS FETCH NEXT @size ROWS ONLY", args, ct);
        return new() { Total = total, Items = items };
    }

    public Task<List<FinanceDataRow>> ChoicesAsync(FinanceDataKind kind, CancellationToken ct)
    {
        var company = kind == FinanceDataKind.Company ? "" :
            " AND EXISTS(SELECT 1 FROM dbo.tb_Fins_Company f WHERE f.CompanyId=c.Id AND f.IsActived=1)";
        var parties = kind is FinanceDataKind.PartyAccount or FinanceDataKind.PartyRelation or FinanceDataKind.PartySetting
            ? " UNION ALL SELECT Id,PartyType,Code,Name FROM dbo.tb_Base_PartyInfo WHERE IsActived=1" : "";
        return db.Ado.QueryAsync<FinanceDataRow>($"""
            SELECT c.Id, 10 PartyType, c.Code, c.NameLc Name FROM LinkWinBase.dbo.tb_Basc_Company c
            WHERE c.IsDeleted=0 AND c.IsActived=1 AND {Scope} {company}
            UNION ALL SELECT Id,11,Code,NameLtCn FROM LinkWinBase.dbo.tb_Basc_Currency WHERE IsDeleted=0
            {parties}
            """, new { uid=user.UserId }, ct);
    }

    public async Task SyncAsync() =>
        await db.Ado.ExecuteNonQueryAsync("EXEC dbo.usp_Fins_SyncParty @uid", new { uid=user.UserId });

    public async Task<int> LockNameAsync(FinanceDataRow row, DbTransaction tx)
    {
        var name = row.Id == 0 ? null : await db.Ado.ExecuteScalarAsync(tx,
            "SELECT NameLtId FROM dbo.tb_Base_FundItem WITH(UPDLOCK,HOLDLOCK) WHERE Id=@Id AND RowVer=@RowVer AND Code=@Code",
            new { row.Id, row.RowVer, row.Code });
        if ((row.Id != 0 && name is not int) || await db.Ado.ExecuteScalarAsync(tx,
            "SELECT 1 FROM dbo.tb_Base_FundItem WITH(UPDLOCK,HOLDLOCK) WHERE Code=@Code AND Id<>@Id",
            new { row.Id,row.Code }) is 1)
            throw new BusinessException(new BackendMessage("Base.FinanceData","Conflict","资料重复、引用已失效或无公司权限"));
        row.NameLtId = name is int value ? value : 0;
        return await DataNameStore.Fmis.RequireAreaAsync(tx, "Base.FundItem", name as int?);
    }

    public async Task<int> SaveItemAsync(FinanceDataRow row, string chinese, DbTransaction tx)
    {
        var args = new { row.Id,row.Code,row.Direction,row.IsActived,row.NameLtId,chinese,uid=user.UserId,nic=user.UserNic };
        if (row.Id==0)
            return Convert.ToInt32(await db.Ado.ExecuteScalarAsync(tx, """
                INSERT dbo.tb_Base_FundItem(Code,Direction,IsActived,NameLtId,NameLtCn,CreatorId,CreatorNic,CreateTime)
                OUTPUT inserted.Id VALUES(@Code,@Direction,@IsActived,@NameLtId,@chinese,@uid,@nic,SYSUTCDATETIME())
                """,args));
        await db.Ado.ExecuteNonQueryAsync(tx, """
            UPDATE dbo.tb_Base_FundItem SET Direction=@Direction,IsActived=@IsActived,NameLtCn=@chinese,
                UpdaterId=@uid,UpdaterNic=@nic,UpdateTime=SYSUTCDATETIME() WHERE Id=@Id AND NameLtId=@NameLtId
            """,args);
        return row.Id;
    }

    public async Task<int> SaveAsync(FinanceDataKind kind, FinanceDataRow row)
    {
        var s = Get(kind);
        var cols = s.Columns.Split(',');
        var keys = s.Keys.Split(',');
        var checks = new List<string>();
        if (cols.Contains("CompanyId"))
        {
            checks.Add($"EXISTS(SELECT 1 FROM LinkWinBase.dbo.tb_Basc_Company c WITH(HOLDLOCK) WHERE c.Id=@CompanyId AND c.IsDeleted=0 AND c.IsActived=1 AND {Scope})");
            if (kind != FinanceDataKind.Company)
                checks.Add("EXISTS(SELECT 1 FROM dbo.tb_Fins_Company WITH(HOLDLOCK) WHERE CompanyId=@CompanyId AND IsActived=1)");
        }
        foreach (var f in cols.Where(x => x.EndsWith("Currency")))
            checks.Add($"EXISTS(SELECT 1 FROM LinkWinBase.dbo.tb_Basc_Currency WITH(HOLDLOCK) WHERE Code=@{f} AND IsDeleted=0)");
        foreach (var f in cols.Where(x => x.EndsWith("PartyId")))
        {
            var role = f switch { "CustomerPartyId" => " AND PartyType=1", "SupplierPartyId" => " AND PartyType=2", _ => "" };
            checks.Add($"EXISTS(SELECT 1 FROM dbo.tb_Base_PartyInfo WITH(HOLDLOCK) WHERE Id=@{f} AND (IsActived=1 OR @IsActived=0){role})");
        }
        if (kind == FinanceDataKind.PartyAccount && row.IsDefault && row.IsActived)
            checks.Add("NOT EXISTS(SELECT 1 FROM dbo.tb_Base_PartyAccount WITH(UPDLOCK,HOLDLOCK) WHERE CompanyId=@CompanyId AND PartyId=@PartyId AND Currency=@Currency AND IsActived=1 AND IsDefault=1 AND Id<>@Id)");
        var match = string.Join(" AND ", keys.Select(f => f+"=@"+f));
        checks.Add($"NOT EXISTS(SELECT 1 FROM dbo.{s.Table} WITH(UPDLOCK,HOLDLOCK) WHERE {match} AND Id<>@Id)");
        var args = cols.ToDictionary(f => f, f => typeof(FinanceDataRow).GetProperty(f)!.GetValue(row));
        args.Add("uid",user.UserId);
        args.Add("nic",user.UserNic);
        args.Add("Id",row.Id);
        using var unit = db.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        if (await db.Ado.ExecuteScalarAsync(tx, "SELECT CASE WHEN "+string.Join(" AND ", checks)+" THEN 1 ELSE 0 END", args) is not 1)
            throw new BusinessException(new BackendMessage("Base.FinanceData","Conflict","资料重复、引用已失效或无公司权限"));
        int id = row.Id;
        if (id == 0)
        {
            var values = string.Join(",", cols.Select(f => "@"+f));
            id = Convert.ToInt32(await db.Ado.ExecuteScalarAsync(tx,
                $"INSERT dbo.{s.Table} ({s.Columns},CreatorId,CreatorNic,CreateTime) OUTPUT inserted.Id VALUES({values},@uid,@nic,SYSUTCDATETIME())",args));
        }
        else
        {
            args.Add("version",row.RowVer);
            var updates = string.Join(",",cols.Except(keys).Select(f => f+"=@"+f));
            if (await db.Ado.ExecuteNonQueryAsync(tx,
                $"UPDATE dbo.{s.Table} SET {updates},UpdaterId=@uid,UpdaterNic=@nic,UpdateTime=SYSUTCDATETIME() WHERE Id=@Id AND RowVer=@version AND {match}",args) != 1)
                throw new BusinessException(new BackendMessage("Base.FinanceData","Stale","资料已更新，请刷新后重试"),ApiCodes.Conflict);
        }
        unit.Commit();
        return id;
    }
}

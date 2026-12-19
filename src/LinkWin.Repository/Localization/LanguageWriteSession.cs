using System.Data.Common;
using System.Text;
using System.Text.RegularExpressions;
using FreeSql.DataAnnotations;
using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;

namespace LinkWin.Repository.Localization;

internal sealed class LanguageWriteSession(DbTransaction tx, ICurrentUser user, CancellationToken ct) : ILanguageWriteSession
{
    public DbTransaction Transaction => tx;

    [Table(Name = "tb_Basc_LangText")]
    private record Header(long Id, long AreaId, string TextCode, string TextName, string DefaultVal, int SortIndex, bool IsDeleted);

    [Table(Name = "tb_Basc_LangTextItem")]
    private record Item(long Id, long LangTextId, long LanguageId, string LangTextVal, bool IsDeleted);

    private readonly List<(object? Before, object After)> changes = new();
    internal void FlushAudit()
    {
        foreach (var (before, after) in changes) AuditChanges.Record(before, after);
    }

    private DbCommand Command(string sql, params (string Name, object? Value)[] parameters) =>
        LanguageStore.Command(tx.Connection!, tx, sql, [.. parameters, ("@uid", user.UserId), ("@nic", user.UserNic)]);

    public Task<long> CreateAsync(TextChange input) => SaveAsync(0, input);

    public Task UpdateAsync(long id, TextChange input) =>
        id > 0 ? SaveAsync(id, input) : throw new BusinessException("无效的文本编号");

    public Task DeleteAsync(long id) =>
        id > 0 ? SaveAsync(id, null) : throw new BusinessException("无效的文本编号");

    private static void Validate(TextChange input)
    {
        var dbEncoding = CodePagesEncodingProvider.Instance.GetEncoding(936)!;
        bool Fits(string s, int max) => dbEncoding.GetByteCount(s) <= max && dbEncoding.GetString(dbEncoding.GetBytes(s)) == s;
        if (input.AreaId <= 0 || string.IsNullOrWhiteSpace(input.DefaultVal) || input.DefaultVal.Length > 250 ||
            string.IsNullOrWhiteSpace(input.TextName) || !Fits(input.TextName, 200) ||
            input.Remark != null && !Fits(input.Remark, 255) ||
            string.IsNullOrWhiteSpace(input.TextCode) || !Regex.IsMatch(input.TextCode, @"\A[A-Za-z0-9_.-]{1,200}\z") ||
            input.Translations.Any(x => x.Value?.Length > 250))
            throw new BusinessException("请检查模块、文本编码、名称和译文长度");
    }

    private async Task<long> SaveAsync(long id, TextChange? input)
    {
        if (input != null) Validate(input);
        Header? before = null;
        var items = new Dictionary<long, Item>();
        if (id != 0)
        {
            using var query = Command("""
                SELECT AreaId,TextCode,TextName,DefaultVal,SortIndex FROM LinkWinBase.dbo.tb_Basc_LangText
                    WHERE Id=@id AND IsDeleted=0;
                SELECT Id,LanguageId,LangTextVal FROM LinkWinBase.dbo.tb_Basc_LangTextItem
                    WHERE LangTextId=@id AND IsDeleted=0;
                """, ("@id", id));
            await using var r = await query.ExecuteReaderAsync(ct);
            if (!await r.ReadAsync(ct)) throw new BusinessException("语言文本不存在", 404);
            before = new(id, r.GetInt64(0), r.GetString(1), r.GetString(2), r.GetString(3), r.GetInt32(4), false);
            await r.NextResultAsync(ct);
            while (await r.ReadAsync(ct))
                items.Add(r.GetInt64(1), new(r.GetInt64(0), id, r.GetInt64(1), r.GetString(2), false));
        }

        if (input == null)
        {
            using var delete = Command("""
                UPDATE LinkWinBase.dbo.tb_Basc_LangTextItem SET IsDeleted=1,DeleterId=@uid,DeleterNic=@nic,DeleteTime=SYSUTCDATETIME()
                    WHERE LangTextId=@id AND IsDeleted=0;
                UPDATE LinkWinBase.dbo.tb_Basc_LangText SET IsDeleted=1,DeleterId=@uid,DeleterNic=@nic,DeleteTime=SYSUTCDATETIME()
                    WHERE Id=@id AND IsDeleted=0;
                """, ("@id", id));
            await delete.ExecuteNonQueryAsync(ct);
            foreach (var item in items.Values) changes.Add((item, item with { IsDeleted = true }));
            changes.Add((before, before! with { IsDeleted = true }));
            return id;
        }

        using (var check = Command("""
            SELECT CASE WHEN NOT EXISTS (SELECT 1 FROM LinkWinBase.dbo.tb_Basc_LangArea WHERE Id=@area AND IsDeleted=0)
                THEN 1 WHEN EXISTS (SELECT 1 FROM LinkWinBase.dbo.tb_Basc_LangText
                    WHERE AreaId=@area AND TextCode=@code AND IsDeleted=0 AND Id<>@id) THEN 2 ELSE 0 END;
            SELECT Id FROM LinkWinBase.dbo.tb_Basc_Language WHERE IsDeleted=0 AND IsActived=1 AND LangCode<>'zh';
            """, ("@area", input.AreaId), ("@code", input.TextCode), ("@id", id)))
        {
            await using var r = await check.ExecuteReaderAsync(ct);
            await r.ReadAsync(ct);
            if (r.GetInt32(0) == 1) throw new BusinessException("模块不存在");
            if (r.GetInt32(0) == 2) throw new BusinessException("该模块下文本编码已存在");
            await r.NextResultAsync(ct);
            var allowed = new HashSet<long>();
            while (await r.ReadAsync(ct)) allowed.Add(r.GetInt64(0));
            if (!allowed.IsSupersetOf(input.Translations.Keys)) throw new BusinessException("语言配置已变化，请刷新后重试");
        }
        using var save = Command(id == 0 ? """
            INSERT LinkWinBase.dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,Remark,IsDeleted,CreatorId,CreatorNic,CreateTime)
            OUTPUT inserted.Id VALUES(@area,@code,@name,@val,@sort,@remark,0,@uid,@nic,SYSUTCDATETIME())
            """ : """
            UPDATE LinkWinBase.dbo.tb_Basc_LangText SET AreaId=@area,TextCode=@code,TextName=@name,DefaultVal=@val,
                SortIndex=@sort,Remark=@remark,UpdaterId=@uid,UpdaterNic=@nic,UpdateTime=SYSUTCDATETIME()
            OUTPUT inserted.Id WHERE Id=@id AND IsDeleted=0
            """, ("@id", id), ("@area", input.AreaId), ("@code", input.TextCode), ("@name", input.TextName),
            ("@val", input.DefaultVal), ("@sort", input.SortIndex), ("@remark", input.Remark));
        id = Convert.ToInt64(await save.ExecuteScalarAsync(ct));
        if (id <= 0) throw new BusinessException("语言文本已变更");
        changes.Add((before, new Header(id, input.AreaId, input.TextCode, input.TextName, input.DefaultVal, input.SortIndex, false)));

        // 未提交的语言保持原样，显式空值表示清除。
        foreach (var (language, value) in input.Translations)
        {
            var old = items.GetValueOrDefault(language);
            var clear = string.IsNullOrWhiteSpace(value);
            if (clear && old == null || old?.LangTextVal == value) continue;
            using var item = Command(clear ? """
                UPDATE LinkWinBase.dbo.tb_Basc_LangTextItem SET IsDeleted=1,DeleterId=@uid,DeleterNic=@nic,DeleteTime=SYSUTCDATETIME()
                OUTPUT inserted.Id WHERE Id=@item AND IsDeleted=0
                """ : old == null ? """
                INSERT LinkWinBase.dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
                OUTPUT inserted.Id VALUES(@id,@lang,@val,0,@uid,@nic,SYSUTCDATETIME())
                """ : """
                UPDATE LinkWinBase.dbo.tb_Basc_LangTextItem SET LangTextVal=@val,UpdaterId=@uid,UpdaterNic=@nic,UpdateTime=SYSUTCDATETIME()
                OUTPUT inserted.Id WHERE Id=@item AND IsDeleted=0
                """, ("@item", old?.Id), ("@lang", language), ("@id", id), ("@val", value));
            var key = Convert.ToInt64(await item.ExecuteScalarAsync(ct));
            if (key <= 0) throw new BusinessException("译文已变更");
            changes.Add((old, new Item(key, id, language, clear ? old!.LangTextVal : value!, clear)));
        }
        return id;
    }
}

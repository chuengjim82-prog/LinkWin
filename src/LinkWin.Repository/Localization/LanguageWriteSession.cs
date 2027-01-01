using System.Data.Common;
using System.Text;
using System.Text.RegularExpressions;
using FreeSql.DataAnnotations;
using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;

namespace LinkWin.Repository.Localization;

internal sealed class LanguageWriteSession(DbTransaction tx, ICurrentUser user, CancellationToken ct, bool business) : ILanguageWriteSession
{
    public DbTransaction Transaction => tx;

    [Table(Name = "tb_Basc_LangText")]
    private record Header(int Id, int AreaId, string TextCode, string TextName, string DefaultVal, int SortIndex, bool IsDeleted);

    [Table(Name = "tb_Basc_LangTextItem")]
    private record Item(int Id, int LangTextId, int LanguageId, string LangTextVal, bool IsDeleted);

    private readonly List<(object? Before, object After)> changes = new();
    internal void FlushAudit()
    {
        foreach (var (before, after) in changes) AuditChanges.Record(before, after);
    }

    private DbCommand Command(string sql, params (string Name, object? Value)[] parameters) =>
        LanguageStore.Command(tx.Connection!, tx, sql, [.. parameters, ("@uid", user.UserId), ("@nic", user.UserNic)]);

    public Task<int> CreateAsync(TextChange input) => SaveAsync(0, input);

    public Task UpdateAsync(int id, TextChange input) =>
        id > 0 ? SaveAsync(id, input) : throw new BusinessException("无效的文本编号");

    public Task DeleteAsync(int id) =>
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

    private async Task<int> SaveAsync(int id, TextChange? input)
    {
        if (input != null) Validate(input);
        Header? before = null;
        var items = new Dictionary<int, Item>();
        if (id != 0)
        {
            using var query = Command("""
                SELECT t.AreaId,t.TextCode,t.TextName,t.DefaultVal,t.SortIndex,a.AreaType
                    FROM LinkWinBase.dbo.tb_Basc_LangText t
                    JOIN LinkWinBase.dbo.tb_Basc_LangArea a ON a.Id=t.AreaId AND a.IsDeleted=0
                    WHERE t.Id=@id AND t.IsDeleted=0;
                SELECT Id,LanguageId,LangTextVal FROM LinkWinBase.dbo.tb_Basc_LangTextItem
                    WHERE LangTextId=@id AND IsDeleted=0;
                """, ("@id", id));
            await using var r = await query.ExecuteReaderAsync(ct);
            if (!await r.ReadAsync(ct)) throw new BusinessException("语言文本不存在", 404);
            before = new(id, Convert.ToInt32(r[0]), r.GetString(1), r.GetString(2), r.GetString(3), r.GetInt32(4), false);
            if (input != null && input.AreaId != before.AreaId)
                throw new BusinessException("不能变更文本所属模块");
            var type = r.IsDBNull(5) ? 0 : (LangAreaType)r.GetByte(5);
            if (!Enum.IsDefined(type)) throw new BusinessException("模块类型无效，请先维护模块");
            if (business && type != LangAreaType.Data)
                throw new BusinessException("业务写入仅允许数据类型模块");
            if (!business && type == LangAreaType.Data && input == null)
                throw new BusinessException("数据文本请通过所属业务删除");
            if (!business && type == LangAreaType.Data && input != null &&
                !string.Equals(input.DefaultVal, before.DefaultVal, StringComparison.Ordinal))
                throw new BusinessException("数据模块的中文原文请通过所属业务修改");
            await r.NextResultAsync(ct);
            while (await r.ReadAsync(ct))
                items.Add(Convert.ToInt32(r[1]), new(Convert.ToInt32(r[0]), id, Convert.ToInt32(r[1]), r.GetString(2), false));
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
                THEN 1 WHEN NOT EXISTS (SELECT 1 FROM LinkWinBase.dbo.tb_Basc_LangArea WHERE Id=@area
                    AND ((@business=1 AND AreaType=@data) OR (@business=0 AND (AreaType IN (@front,@back) OR (@id>0 AND AreaType=@data)))))
                THEN 3 WHEN EXISTS (SELECT 1 FROM LinkWinBase.dbo.tb_Basc_LangText
                    WHERE AreaId=@area AND TextCode=@code AND IsDeleted=0 AND Id<>@id) THEN 2 ELSE 0 END;
            SELECT Id FROM LinkWinBase.dbo.tb_Basc_Language WHERE IsDeleted=0 AND IsActived=1 AND LangCode<>'zh';
            """, ("@area", input.AreaId), ("@code", input.TextCode), ("@id", id), ("@business", business),
            ("@data", (byte)LangAreaType.Data), ("@front", (byte)LangAreaType.Frontend), ("@back", (byte)LangAreaType.Backend)))
        {
            await using var r = await check.ExecuteReaderAsync(ct);
            await r.ReadAsync(ct);
            if (r.GetInt32(0) == 1) throw new BusinessException("模块不存在");
            if (r.GetInt32(0) == 3) throw new BusinessException(business
                ? "业务写入仅允许数据类型模块" : "请在前端或后台模块新增文本，数据文本由所属业务创建");
            if (r.GetInt32(0) == 2) throw new BusinessException("该模块下文本编码已存在");
            await r.NextResultAsync(ct);
            var allowed = new HashSet<int>();
            while (await r.ReadAsync(ct)) allowed.Add(Convert.ToInt32(r[0]));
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
        id = Convert.ToInt32(await save.ExecuteScalarAsync(ct));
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
            var key = Convert.ToInt32(await item.ExecuteScalarAsync(ct));
            if (key <= 0) throw new BusinessException("译文已变更");
            changes.Add((old, new Item(key, id, language, clear ? old!.LangTextVal : value!, clear)));
        }
        return id;
    }
}

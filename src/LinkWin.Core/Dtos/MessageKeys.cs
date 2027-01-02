using System.Globalization;

namespace LinkWin.Core.Dtos;

public sealed record BackendMessage(string Area, string Key, string Chinese, int? Limit = null, string? Argument = null)
{
    public string Format(string? translation = null)
    {
        var template = string.IsNullOrWhiteSpace(translation) ? Chinese : translation;
        var value = Argument ?? Limit?.ToString(CultureInfo.InvariantCulture);
        if (value == null) return template;
        // 只替换约定的单个参数，避免错误的译文模板在异常处理中再次抛错。
        if (!template.Contains("{0}", StringComparison.Ordinal) ||
            template.Replace("{0}", "").IndexOfAny(['{', '}']) >= 0)
            template = Chinese;
        return template.Replace("{0}", value);
    }
}

public static partial class MessageKeys
{
    public static BackendMessage RequiredPayments(string names) =>
        new("Common.Error", nameof(RequiredPayments), "请先在订单详情的费用页完成必缴费用：{0}", Argument: names);
    public static BackendMessage FeeSort(int id) =>
        new("Common.Error", nameof(FeeSort), "收支项目 #{0} 的排序超出范围，请先调整为 0 至 255 的整数", id);
    public static BackendMessage DocumentNumber(string code) =>
        new("Common.Error", nameof(DocumentNumber), "未能生成单据编号，请检查编码规则「{0}」是否存在、已启用且配置正确", Argument: code);

    public static readonly BackendMessage ServerError = new("Common.Error", nameof(ServerError), "服务器内部错误");
    public static readonly BackendMessage RecordNotFound = new("Common.Error", nameof(RecordNotFound), "记录不存在");
    public static readonly BackendMessage RecordDeleted = new("Common.Error", nameof(RecordDeleted), "记录不存在或已删除");
    public static readonly BackendMessage InvalidApp = new("Common.Error", nameof(InvalidApp), "所属应用无效");
    public static readonly BackendMessage AppAdminDenied = new("Common.Permission", nameof(AppAdminDenied), "无此应用管理权限");
    public static readonly BackendMessage NoManagedApps = new("Common.Permission", nameof(NoManagedApps), "无应用管理权限");
    public static readonly BackendMessage AppDenied = new("Common.Permission", nameof(AppDenied), "当前账号未获该系统授权");
    public static readonly BackendMessage InvalidUser = new("Common.Permission", nameof(InvalidUser), "用户无效");
    public static readonly BackendMessage Required = new("Common.Validation", nameof(Required), "此项不能为空");
    public static BackendMessage MaxLength(int limit) => new("Common.Validation", nameof(MaxLength), "长度不能超过 {0} 个字符", limit);
    public static BackendMessage MinLength(int limit) => new("Common.Validation", nameof(MinLength), "长度不能少于 {0} 个字符", limit);
    public static readonly BackendMessage Email = new("Common.Validation", nameof(Email), "邮箱格式不正确");
    public static readonly BackendMessage ChineseName = new("Common.Validation", nameof(ChineseName), "请填写中文名称");
    public static readonly BackendMessage InvalidDate = new("Common.Validation", nameof(InvalidDate), "日期格式无效");
    public static readonly BackendMessage InvalidFormat = new("Common.Validation", nameof(InvalidFormat), "格式不正确");
    public static readonly BackendMessage InvalidOption = new("Common.Validation", nameof(InvalidOption), "请选择有效的选项");
}

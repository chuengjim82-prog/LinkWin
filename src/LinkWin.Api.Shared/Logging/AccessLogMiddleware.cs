using LinkWin.Core.Dtos;
using System.Diagnostics;
using System.Net;
using System.Text.Json;
using System.Text.RegularExpressions;
using LinkWin.Ent.Logs;
using LinkWin.Repository;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace LinkWin.Api.Shared.Logging;

public sealed class AccessLogMiddleware(RequestDelegate next, AuditQueue queue, IHostEnvironment env,
    IConfiguration config, ILogger<AccessLogMiddleware> logger)
{
    private static string? Clip(string? s,int n) => s?.Length>n ? s[..n] : s;
    private static readonly string[] SafeKeys = ["page","size","id","parentId","appsCode","sortIndex","isDeleted","statusI"];
    private static bool Safe(string key,string value) => SafeKeys.Contains(key,StringComparer.OrdinalIgnoreCase)
        && Regex.IsMatch(value,@"^(?:-?[0-9]{1,19}|BASE|BZSS|FMIS|FINS|true|false)$",RegexOptions.IgnoreCase);

    private async Task<string?> Body(HttpRequest request)
    {
        if (!request.HasJsonContentType() || request.ContentLength is not (>0 and <=16384) ||
            request.Path.StartsWithSegments("/api/auth") ||
            request.Path.StartsWithSegments("/api/ocrai/ai-provider") ||
            !(config.GetSection("Logs:BodyPaths").Get<string[]>() ?? []).Contains(request.Path.Value,StringComparer.OrdinalIgnoreCase))
            return null;
        request.EnableBuffering();
        try
        {
            using var json = await JsonDocument.ParseAsync(request.Body);
            return JsonSerializer.Serialize(json.RootElement.EnumerateObject()
                .Where(p=>Safe(p.Name,p.Value.ToString())).ToDictionary(p=>p.Name,p=>p.Value));
        }
        catch (Exception) { return null; }
        finally { request.Body.Position=0; }
    }

    public async Task InvokeAsync(HttpContext ctx)
    {
        var req=ctx.Request;
        var path=req.Path.Value?.TrimEnd('/').ToLowerInvariant() ?? "";
        if (!req.Path.StartsWithSegments("/api") || req.Path.StartsWithSegments("/api/logs") ||
            path=="/api/auth/me" || HttpMethods.IsOptions(req.Method))
        {
            await next(ctx);
            return;
        }
        var start=DateTime.UtcNow;
        var clock=Stopwatch.StartNew();
        var remote=ctx.Connection.RemoteIpAddress;
        var proxy=remote!=null && IPAddress.IsLoopback(remote);
        if (proxy && Guid.TryParse(req.Headers["X-LinkWin-Trace"],out var trace))
            ctx.TraceIdentifier=trace.ToString("N");
        if (proxy && IPAddress.TryParse(req.Headers["X-LinkWin-Client"],out var forwarded)) remote=forwarded;
        var body=await Body(req);
        var changes = new List<AuditChanges.Change>();
        AuditChanges.Sink = change => {lock(changes) changes.Add(change);};
        try { await next(ctx); }
        finally
        {
            AuditChanges.Sink=null;
            try { await WriteAsync(ctx,start,clock.ElapsedMilliseconds,remote?.ToString(),path,body,changes); }
            catch(Exception ex) { logger.LogWarning("Audit capture failed: {Type}",ex.GetType().Name); }
        }
    }

    private async Task WriteAsync(HttpContext ctx,DateTime start,long elapsed,string? ip,string path,string? body,List<AuditChanges.Change> changes)
    {
        var req=ctx.Request;
        var res=ctx.Response;
        var items=ctx.Items;
        var login=path is "/api/auth/login" or "/api/auth/refresh" or "/api/auth/logout" or "/api/auth/change-password";
        var app=ctx.User.FindFirst("app")?.Value ?? (login ? req.Headers["X-LinkWin-App"].ToString() : null);
        if (app is not ("BASE" or "BZSS" or "FMIS" or "FINS")) app=null;
        var code=items["log.code"] as int? ?? res.StatusCode;
        var ok=res.StatusCode<400 && (code==ApiCodes.Success || code is >=200 and <400);
        var message = ok ? "成功" : code switch
        {
            ApiCodes.Unauthorized or ApiCodes.SessionInvalidated => "未登录或会话失效",
            ApiCodes.Forbidden => "无访问权限",
            ApiCodes.NotFound => "记录不存在",
            ApiCodes.Conflict => "数据冲突",
            ApiCodes.TooManyRequests => "请求频率过高",
            ApiCodes.ClientClosedRequest => "客户端取消请求",
            >= ApiCodes.ServerError => "服务内部错误",
            _ => "业务校验未通过"
        };
        var controller=Clip(req.RouteValues["controller"]?.ToString(),100);
        var action=Clip(req.RouteValues["action"]?.ToString(),100);
        var agent=Clip(req.Headers.UserAgent.ToString(),1000) ?? "";
        var browser=Regex.Match(agent,@"(Edg|Firefox|Chrome|Version)/([0-9.]+)");
        var os=new[]{"Android","iPhone","iPad","Windows","Macintosh","Linux"}.FirstOrDefault(agent.Contains);
        var device=os=="iPad"?"Tablet":agent.Contains("Mobile")?"Mobile":"PC";
        // Avoid storing arbitrary route values, session keys, URLs, query strings and exception messages.
        var route=(ctx.GetEndpoint() as Microsoft.AspNetCore.Routing.RouteEndpoint)?.RoutePattern.RawText;
        var requestPath=Clip(route==null ? "/api/unknown" : "/"+route.TrimStart('/'),1000)!;
        async Task EmitAsync(LogEntry row)
        {
            row.TraceId=Clip(ctx.TraceIdentifier,64)!;
            row.ServiceName=env.ApplicationName;
            row.ClientIp=ip;
            row.AppsCode=app;
            row.AppsName=Clip(items["log.appName"] as string ?? ctx.User.FindFirst("app_name")?.Value,100);
            row.AppsId=items["log.appId"] as int? ?? (int.TryParse(ctx.User.FindFirst("app_id")?.Value,out var aid)?aid:null);
            row.UserName=Clip(items["log.account"] as string ?? ctx.User.FindFirst("account")?.Value,128);
            row.UserId=items["log.uid"] as int? ?? (int.TryParse(ctx.User.FindFirst("sub")?.Value,out var uid)?uid:null);
            row.NickName=Clip(items["log.nick"] as string ?? ctx.User.FindFirst("nic")?.Value,100);
            row.SessionId=items["log.sid"] as Guid? ?? (Guid.TryParse(ctx.User.FindFirst("sid")?.Value,out var sid)?sid:null);
            await queue.WriteAsync(row);
        }

        var query=req.Query.Where(p=>Safe(p.Key,p.Value.ToString())).ToDictionary(p=>p.Key,p=>p.Value.ToString());
        await EmitAsync(new AccessLog { RequestTime=start,ResponseTime=DateTime.UtcNow,ElapsedMs=elapsed,RequestMethod=Clip(req.Method,10)!,
            RequestPath=requestPath,RequestHost=Clip(req.Host.Value,255),RequestBody=body,
            RequestQuery=query.Count>0?JsonSerializer.Serialize(query):null,ControllerName=controller,ActionName=action,
            ContentType=Clip(req.ContentType?.Split(';')[0],150),ContentLength=req.ContentLength,ResponseLength=res.ContentLength,
            StatusCode=res.StatusCode,ResultCode=code,ResultMessage=message,IsSuccess=ok,IsAuthenticated=ctx.User.Identity?.IsAuthenticated==true,
            UserAgent=agent,BrowserName=browser.Groups[1].Value,BrowserVersion=Clip(browser.Groups[2].Value,50),OsName=os,DeviceType=device });
        if (items["log.exception"] is Exception error)
            await EmitAsync(new ExceptionLog { ExceptionType=Clip(error.GetType().FullName,255)!,ExceptionMessage=message,
                StackTrace=error.StackTrace,InnerException=error.InnerException?.GetType().FullName,
                RequestPath=requestPath,ControllerName=controller,ActionName=action });
        if (login)
        {
            var type=path switch {
                "/api/auth/login"=>ok?"LoginSuccess":code==403?"AccessDenied":"LoginFail",
                "/api/auth/logout"=>"Logout",
                "/api/auth/change-password"=>"ChangePassword",
                _=>ok?"SsoLogin":code==403?"AccessDenied":"SessionExpired" };
            if (path!="/api/auth/refresh" || (req.Cookies.ContainsKey("lw-refresh") && (!ok || req.Headers["X-LinkWin-Restore"]=="1")))
                await EmitAsync(new LoginLog {LoginTime=start,LoginType=type,FailReason=ok?null:message,IsSuccess=ok,
                    BrowserName=browser.Groups[1].Value,OsName=os,DeviceType=device,UserAgent=agent});
        }
        var op=ctx.GetEndpoint()?.Metadata.GetMetadata<OperationLogAttribute>();
        var kind=op?.Type ?? action?.ToLowerInvariant() switch {
            "export"=>"Export","import"=>"Import","upload"=>"Upload","download" or "content"=>"Download",
            "approve"=>"Approve","unapprove"=>"Unapprove",
            _=>req.Method switch {"POST"=>"Create","PATCH" or "PUT"=>"Update","DELETE"=>"Delete",_=>null}
        };
        if (!login && controller!=null && (kind!=null || op!=null))
            await EmitAsync(new OperationLog {ModuleName=op?.Module??controller,OperationType=kind??"Custom",OperationName=op?.Name??$"{controller}.{action}",
                BusinessId=Clip((req.RouteValues["id"]??items["log.id"])?.ToString(),100),
                OperationContent=requestPath,IsSuccess=ok,ResultMessage=message});
        foreach(var change in changes)
            await EmitAsync(new DataChangeLog { DatabaseName=env.ApplicationName switch {"LinkWin.Api.Docs"=>"LinkWinDocs","LinkWin.Api.File"=>"LinkWinFile","LinkWin.Api.Fmis"=>"LinkWinFmis","LinkWin.Api.Bzss"=>"LinkWinBzss",_=>"LinkWinBase"},
                TableName=change.Table,TableDesc=controller,RecordId=change.Id,ChangeType=change.Kind,
                BeforeData=change.Before,AfterData=change.After,ChangedFields=change.Fields});
    }
}

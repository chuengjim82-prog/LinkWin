using System.Diagnostics;
using LinkWin.Serv.Docs.Ai;

namespace LinkWin.Api.Docs.Ai;

public sealed class DocumentRenderer(IConfiguration config, ILogger<DocumentRenderer> logger)
{
    public const int MaxBytes = 16 * 1024 * 1024;
    private const int MaxPages = 8;

    // IIS 应用池不一定能访问系统 TEMP。显式指定目录时不把单据写到其他位置。
    private DirectoryInfo CreateWorkspace()
    {
        var root = config["Ai:PdfTempDirectory"]?.Trim();
        if (string.IsNullOrEmpty(root))
        {
            try { return Directory.CreateTempSubdirectory("lw-docs-"); }
            catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
            {
                root = Path.Combine(AppContext.BaseDirectory, "App_Data", "PdfTemp");
            }
        }
        try
        {
            var path = Path.GetFullPath(root, AppContext.BaseDirectory);
            return Directory.CreateDirectory(Path.Combine(path, Guid.NewGuid().ToString("N")));
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or ArgumentException or NotSupportedException)
        {
            logger.LogError(ex, "无法创建 PDF 临时目录 {Root}，请检查 Ai__PdfTempDirectory 和应用池修改权限", root);
            throw new RecognitionException("PdfWorkspaceUnavailable");
        }
    }

    private async Task<T> WithPdfAsync<T>(byte[] input, Func<DirectoryInfo, string, Task<T>> run, CancellationToken ct)
    {
        var dir = CreateWorkspace();
        try
        {
            var file = Path.Combine(dir.FullName, "input.pdf");
            await File.WriteAllBytesAsync(file, input, ct);
            return await run(dir, file);
        }
        catch (Exception ex) when (ex is UnauthorizedAccessException or IOException)
        {
            logger.LogError(ex, "PDF 临时文件读写失败，请检查目录权限和剩余空间");
            throw new RecognitionException("PdfWorkspaceUnavailable");
        }
        finally
        {
            try { dir.Delete(true); }
            catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
            {
                logger.LogError(ex, "PDF 临时目录清理失败，请检查删除权限并清理 {Directory}", dir.FullName);
            }
        }
    }

    private static readonly string BundledRenderer = Path.Combine(AppContext.BaseDirectory,
        "tools", "poppler", "Library", "bin", "pdftoppm.exe");

    private string Renderer
    {
        get
        {
            var configured = config["Ai:PdfRenderer"]?.Trim();
            if (configured is not (null or "" or "pdftoppm" or "pdftoppm.exe")) return configured;
            if (OperatingSystem.IsWindows() && File.Exists(BundledRenderer)) return BundledRenderer;
            var local = Path.Combine(AppContext.BaseDirectory, "pdftoppm.exe");
            return OperatingSystem.IsWindows() && File.Exists(local) ? local : "pdftoppm";
        }
    }

    private void StartRenderer(Process proc)
    {
        var preferred = proc.StartInfo.FileName;
        // 只在进程未启动时尝试随包工具，已启动的进程不会重复处理同一份文件。
        var fallback = OperatingSystem.IsWindows() && File.Exists(BundledRenderer) &&
            !string.Equals(preferred.Replace('/', '\\'), BundledRenderer, StringComparison.OrdinalIgnoreCase);
        for (var attempt = 0; attempt < (fallback ? 2 : 1); attempt++)
        {
            if (attempt == 1) proc.StartInfo.FileName = BundledRenderer;
            try
            {
                if (proc.Start())
                {
                    if (attempt == 1) logger.LogInformation("已改用 Docs 随附的 PDF 转图工具");
                    return;
                }
                logger.LogWarning("PDF 转图工具未创建进程，路径 {Renderer}", proc.StartInfo.FileName);
            }
            catch (System.ComponentModel.Win32Exception ex)
            {
                logger.LogWarning("PDF 转图工具启动失败，路径 {Renderer}，系统错误码 {Code}",
                    proc.StartInfo.FileName, ex.NativeErrorCode);
            }
        }
        throw new RecognitionException("RendererUnavailable");
    }

    public async Task<string[]> RenderAsync(byte[] input, CancellationToken ct)
    {
        if (input.Length is 0 or > MaxBytes) throw new RecognitionException("FileSize");
        if (input.AsSpan().StartsWith("%PDF-"u8))
        {
            return await WithPdfAsync(input, async (dir, file) =>
            {
                using var proc = new Process
                {
                    StartInfo = new ProcessStartInfo(Renderer)
                    {
                        UseShellExecute = false, CreateNoWindow = true, RedirectStandardError = true,
                        WorkingDirectory = dir.FullName,
                        ArgumentList = { "-l", (MaxPages + 1).ToString(), "-scale-to", "2400", "-jpeg",
                            "-jpegopt", "quality=92", file, "page" }
                    }
                };
                StartRenderer(proc);
                proc.ErrorDataReceived += (_, _) => { };
                proc.BeginErrorReadLine();
                try { await proc.WaitForExitAsync(ct); }
                catch (OperationCanceledException)
                {
                    if (!proc.HasExited) proc.Kill(true);
                    await proc.WaitForExitAsync();
                    throw;
                }
                var files = dir.GetFiles("page-*.jpg").OrderBy(f => f.Name).ToArray();
                if (proc.ExitCode != 0 || files.Length == 0) throw new RecognitionException("InvalidPdf");
                if (files.Length > MaxPages || files.Sum(f => f.Length) > MaxBytes)
                    throw new RecognitionException("PdfLimit");
                return files.Select(f => Encode(File.ReadAllBytes(f.FullName))).ToArray();
            }, ct);
        }
        return [Encode(input)];
    }

    // 方案匹配只取两页。发票提取检查全部页面，混合扫描件不能只提交有文字的页。
    public Task<string> TextAsync(byte[] input, CancellationToken ct) => ReadTextAsync(input, false, ct);

    public async Task<string> InvoiceTextAsync(byte[] input, CancellationToken ct)
    {
        if (input.Length is 0 or > MaxBytes) throw new RecognitionException("FileSize");
        var text = await ReadTextAsync(input, true, ct);
        if (text.Length is 0 or > 32000 || text.Contains('\uFFFD')) return "";
        var content = text.TrimEnd('\r', '\n');
        var pages = (content.EndsWith('\f') ? content[..^1] : content).Split('\f');
        if (pages.Length > MaxPages) throw new RecognitionException("PdfLimit");
        if (pages.Any(page => page.Count(char.IsLetterOrDigit) < 60)) return "";
        if (!(text.Contains("invoice", StringComparison.OrdinalIgnoreCase) || text.Contains("发票")) ||
            !(text.Contains("total", StringComparison.OrdinalIgnoreCase) || text.Contains("合计")) ||
            !text.Any(char.IsDigit)) return "";
        return text;
    }

    private async Task<string> ReadTextAsync(byte[] input, bool invoice, CancellationToken ct)
    {
        if (!input.AsSpan().StartsWith("%PDF-"u8)) return "";
        var sibling = Path.Combine(Path.GetDirectoryName(Renderer) ?? "", "pdftotext.exe");
        var git = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),"Git","mingw64","bin","pdftotext.exe");
        var tool = config["Ai:PdfText"]?.Trim();
        if (tool is null or "" or "pdftotext" or "pdftotext.exe")
            tool = File.Exists(sibling) ? sibling : File.Exists(git) ? git : "pdftotext";
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(TimeSpan.FromSeconds(6));
        using var process = new Process { StartInfo = new ProcessStartInfo(tool)
        {
            UseShellExecute=false, CreateNoWindow=true, RedirectStandardOutput=true,
            RedirectStandardError=true, StandardOutputEncoding=System.Text.Encoding.UTF8,
            ArgumentList = { "-q", "-l", invoice ? (MaxPages + 1).ToString() : "2", "-enc", "UTF-8" }
        }};
        if (invoice) process.StartInfo.ArgumentList.Add("-layout");
        // Windows 上部分 pdftotext 版本无法从管道读取 PDF，使用独立临时文件。
        try
        {
            return await WithPdfAsync(input, Extract, timeout.Token);
        }
        catch (Exception ex) when (!ct.IsCancellationRequested &&
            ex is OperationCanceledException or System.ComponentModel.Win32Exception) { return ""; }

        async Task<string> Extract(DirectoryInfo dir, string file)
        {
            process.StartInfo.WorkingDirectory = dir.FullName;
            process.StartInfo.ArgumentList.Add(file);
            process.StartInfo.ArgumentList.Add("-");
            if (!process.Start()) return "";
            using var stop = timeout.Token.Register(() => { try { if(!process.HasExited) process.Kill(true); } catch (InvalidOperationException) { } });
            process.BeginErrorReadLine();
            var output = new char[131072];
            try
            {
                var count = await process.StandardOutput.ReadBlockAsync(output.AsMemory(),timeout.Token);
                if (count == output.Length) return "";
                await process.WaitForExitAsync(timeout.Token);
                return process.ExitCode == 0 ? new string(output,0,count) : "";
            }
            finally
            {
                if (!process.HasExited) process.Kill(true);
                await process.WaitForExitAsync();
            }
        }
    }

    private static string Encode(byte[] data)
    {
        var mime = data.AsSpan().StartsWith(new byte[] { 255, 216, 255 }) ? "jpeg" :
            data.AsSpan().StartsWith(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 }) ? "png" :
            throw new RecognitionException("UnsupportedFile");
        if (data.Length > 7 * 1024 * 1024) throw new RecognitionException("ImageLimit");
        return $"data:image/{mime};base64,{Convert.ToBase64String(data)}";
    }
}

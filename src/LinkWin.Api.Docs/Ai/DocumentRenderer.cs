using System.Diagnostics;
using LinkWin.Serv.Docs.Ai;

namespace LinkWin.Api.Docs.Ai;

public sealed class DocumentRenderer(IConfiguration config)
{
    public const int MaxBytes = 16 * 1024 * 1024;
    private const int MaxPages = 8;

    private string Renderer
    {
        get
        {
            var configured = config["Ai:PdfRenderer"]?.Trim();
            if (configured is not (null or "" or "pdftoppm" or "pdftoppm.exe")) return configured;
            var local = Path.Combine(AppContext.BaseDirectory, "pdftoppm.exe");
            return OperatingSystem.IsWindows() && File.Exists(local) ? local : "pdftoppm";
        }
    }

    public async Task<string[]> RenderAsync(byte[] input, CancellationToken ct)
    {
        if (input.Length is 0 or > MaxBytes) throw new RecognitionException("FileSize");
        if (input.AsSpan().StartsWith("%PDF-"u8))
        {
            var dir = Directory.CreateTempSubdirectory("lw-docs-");
            try
            {
                var file = Path.Combine(dir.FullName, "input.pdf");
                await File.WriteAllBytesAsync(file, input, ct);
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
                if (!proc.Start()) throw new RecognitionException("PdfRenderer");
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
            }
            finally { dir.Delete(true); }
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
        var tool = config["Ai:PdfText"] ?? (File.Exists(sibling) ? sibling : File.Exists(git) ? git : "pdftotext");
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
        var dir = Directory.CreateTempSubdirectory("lw-text-");
        try
        {
            var file = Path.Combine(dir.FullName, "input.pdf");
            await File.WriteAllBytesAsync(file, input, timeout.Token);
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
        catch (Exception ex) when (!ct.IsCancellationRequested &&
            ex is IOException or OperationCanceledException or System.ComponentModel.Win32Exception) { return ""; }
        finally { dir.Delete(true); }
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
